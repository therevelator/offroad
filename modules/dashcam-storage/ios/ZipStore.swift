import Foundation

/// Exporturile în curs, după id, ca să le putem anula.
final class ExportJobs: @unchecked Sendable {
  static let shared = ExportJobs()
  private let lock = NSLock()
  private var cancels: [String: () -> Void] = [:]

  func add(_ id: String, _ cancel: @escaping () -> Void) {
    lock.lock(); cancels[id] = cancel; lock.unlock()
  }

  func remove(_ id: String) {
    lock.lock(); cancels[id] = nil; lock.unlock()
  }

  func cancel(_ id: String) {
    lock.lock(); let c = cancels.removeValue(forKey: id); lock.unlock()
    c?()
  }
}

/// ZIP minimal, fără compresie (clipurile sunt deja comprimate). Suportă fișiere sub 4 GB.
enum ZipStore {
  private static let table: [UInt32] = (0..<256).map { i -> UInt32 in
    var c = UInt32(i)
    for _ in 0..<8 { c = (c & 1) != 0 ? 0xEDB8_8320 ^ (c >> 1) : c >> 1 }
    return c
  }

  private static func crc(_ data: Data, _ start: UInt32) -> UInt32 {
    var c = start
    data.withUnsafeBytes { (buf: UnsafeRawBufferPointer) in
      for b in buf { c = table[Int((c ^ UInt32(b)) & 0xFF)] ^ (c >> 8) }
    }
    return c
  }

  private static func le16(_ v: Int) -> Data { var x = UInt16(truncatingIfNeeded: v).littleEndian; return Data(bytes: &x, count: 2) }
  private static func le32(_ v: UInt32) -> Data { var x = v.littleEndian; return Data(bytes: &x, count: 4) }

  static func write(entries: [(path: String, name: String)], output: String, jobId: String,
                    onProgress: @escaping (Double) -> Void) throws {
    var cancelled = false
    let lock = NSLock()
    ExportJobs.shared.add(jobId) { lock.lock(); cancelled = true; lock.unlock() }
    defer { ExportJobs.shared.remove(jobId) }
    let isCancelled = { () -> Bool in lock.lock(); defer { lock.unlock() }; return cancelled }

    let fm = FileManager.default
    var sizes: [UInt64] = []
    for e in entries {
      let s = (try fm.attributesOfItem(atPath: e.path)[.size] as? NSNumber)?.uint64Value ?? 0
      if s >= 0xFFFF_FFFF { throw NSError(domain: "Zip", code: 1, userInfo: [NSLocalizedDescriptionKey: L.tr("Fișier prea mare pentru ZIP", "File too large for ZIP")]) }
      sizes.append(s)
    }
    let total = Double(max(1, sizes.reduce(0, +) * 2))
    var done: UInt64 = 0
    let chunk = 1 << 20

    try? fm.removeItem(atPath: output)
    fm.createFile(atPath: output, contents: nil)
    guard let out = FileHandle(forWritingAtPath: output) else {
      throw NSError(domain: "Zip", code: 2, userInfo: [NSLocalizedDescriptionKey: L.tr("Nu pot scrie arhiva", "Can't write the archive")])
    }
    var central = Data()
    var offset: UInt64 = 0
    do {
      for (i, e) in entries.enumerated() {
        // 1) CRC
        var c: UInt32 = 0xFFFF_FFFF
        guard let inp = FileHandle(forReadingAtPath: e.path) else {
          throw NSError(domain: "Zip", code: 3, userInfo: [NSLocalizedDescriptionKey: L.tr("Lipsește \(e.name)", "Missing \(e.name)")])
        }
        while true {
          if isCancelled() { throw CancellationError() }
          let d = inp.readData(ofLength: chunk)
          if d.isEmpty { break }
          c = crc(d, c)
          done += UInt64(d.count)
          onProgress(Double(done) / total)
        }
        inp.closeFile()
        c ^= 0xFFFF_FFFF
        let name = Data(e.name.utf8)
        let size = UInt32(sizes[i])
        if offset >= 0xFFFF_FFFF { throw NSError(domain: "Zip", code: 1, userInfo: [NSLocalizedDescriptionKey: L.tr("Arhivă prea mare", "Archive too large")]) }
        // 2) antetul local + datele
        var local = Data()
        local += le32(0x0403_4B50) + le16(20) + le16(0x0800) + le16(0) + le16(0) + le16(0x21)
        local += le32(c) + le32(size) + le32(size) + le16(name.count) + le16(0) + name
        out.write(local)
        guard let inp2 = FileHandle(forReadingAtPath: e.path) else {
          throw NSError(domain: "Zip", code: 3, userInfo: [NSLocalizedDescriptionKey: L.tr("Lipsește \(e.name)", "Missing \(e.name)")])
        }
        while true {
          if isCancelled() { throw CancellationError() }
          let d = inp2.readData(ofLength: chunk)
          if d.isEmpty { break }
          out.write(d)
          done += UInt64(d.count)
          onProgress(Double(done) / total)
        }
        inp2.closeFile()
        var cd = Data()
        cd += le32(0x0201_4B50) + le16(20) + le16(20) + le16(0x0800) + le16(0) + le16(0) + le16(0x21)
        cd += le32(c) + le32(size) + le32(size) + le16(name.count) + le16(0) + le16(0) + le16(0) + le16(0)
        cd += le32(0) + le32(UInt32(offset)) + name
        central += cd
        offset += UInt64(local.count) + UInt64(size)
      }
      let cdOffset = offset
      out.write(central)
      var end = Data()
      end += le32(0x0605_4B50) + le16(0) + le16(0) + le16(entries.count) + le16(entries.count)
      end += le32(UInt32(central.count)) + le32(UInt32(truncatingIfNeeded: cdOffset)) + le16(0)
      out.write(end)
      out.closeFile()
      onProgress(1)
    } catch {
      out.closeFile()
      try? fm.removeItem(atPath: output)
      throw error
    }
  }
}
