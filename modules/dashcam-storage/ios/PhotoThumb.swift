import ImageIO
import UIKit

/// Miniatura pătrată a unei poze, pentru hartă. ImageIO citește poza direct micșorată și o îndreaptă după EXIF.
enum PhotoThumb {
  static func run(input: String, output: String, size: Int) throws -> String {
    let fail = NSError(domain: "PhotoThumb", code: 1, userInfo: [NSLocalizedDescriptionKey: L.tr("Nu pot citi poza", "Can't read the photo")])
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: input) as CFURL, nil),
      let props = CGImageSourceCopyPropertiesAtIndex(src, 0, nil) as? [CFString: Any],
      let w = (props[kCGImagePropertyPixelWidth] as? NSNumber)?.doubleValue,
      let h = (props[kCGImagePropertyPixelHeight] as? NSNumber)?.doubleValue,
      min(w, h) > 0
    else { throw fail }
    // latura scurtă trebuie să ajungă la `size`, iar ImageIO o cere pe cea lungă
    let long = (Double(size) * max(w, h) / min(w, h)).rounded(.up)
    let opts: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: Int(long),
    ]
    guard let img = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary) else { throw fail }
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    let side = CGFloat(size)
    let k = side / CGFloat(min(img.width, img.height))
    let iw = CGFloat(img.width) * k
    let ih = CGFloat(img.height) * k
    let out = UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).image { _ in
      UIImage(cgImage: img).draw(in: CGRect(x: (side - iw) / 2, y: (side - ih) / 2, width: iw, height: ih))
    }
    guard let data = out.jpegData(compressionQuality: 0.8) else { throw fail }
    let url = URL(fileURLWithPath: output)
    try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
    try data.write(to: url, options: .atomic)
    return output
  }
}
