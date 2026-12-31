// @ts-nocheck (rulat doar cu Node, nu face parte din aplicație)
// node --experimental-strip-types tools/storage/check_codec.mts
import assert from 'node:assert/strict'
import { gbPerHour, loopHours, loopSizes, pickCodec, videoBitRate } from '../../src/lib/codec.ts'

const UHD = { width: 2160, height: 3840 }
const HEVC = 'video/hevc', AVC = 'video/avc', AV1 = 'video/av01'
const env = (x = {}) => ({ encoders: [AVC, HEVC], oldAndroid: false, hdr: false, bad: false, ...x })

assert.equal(pickCodec('auto', env()), 'hevc')
assert.equal(pickCodec('auto', env({ encoders: [AVC, HEVC, AV1] })), 'hevc', 'AV1 doar cerut de om')
assert.equal(pickCodec('av1', env({ encoders: [AVC, HEVC, AV1] })), 'av1')
assert.equal(pickCodec('av1', env()), 'hevc', 'fără encoder AV1 cade pe HEVC')
assert.equal(pickCodec('auto', env({ encoders: [AVC] })), null, 'fără HEVC hardware: ca înainte')
assert.equal(pickCodec('auto', env({ encoders: [] })), null)
assert.equal(pickCodec('auto', env({ oldAndroid: true })), null)
assert.equal(pickCodec('hevc', env({ oldAndroid: true })), 'hevc')
assert.equal(pickCodec('hevc', env({ bad: true })), null, 'codecul care a picat nu se mai cere')
assert.equal(pickCodec('h264', env({ hdr: true })), null)
assert.equal(pickCodec('auto', env({ hdr: true })), 'hevc')
assert.equal(pickCodec('av1', env({ encoders: null })), 'hevc', 'iPhone')

const mb = (l, c) => Math.round(videoBitRate(l, UHD, c) / 1e6)
assert.deepEqual(['low', 'medium', 'high', 'max'].map((l) => mb(l, 'h264')), [12, 22, 35, 55], 'H.264 rămâne cum era')
assert.deepEqual(['low', 'medium', 'high', 'max'].map((l) => mb(l, 'hevc')), [8, 15, 23, 36])
assert.equal(videoBitRate('medium', UHD, null), videoBitRate('medium', UHD, 'h264'))
assert.equal(videoBitRate('auto', UHD, 'hevc'), undefined)

assert.ok(Math.abs(gbPerHour(8_000_000) - 3.41) < 0.01)
assert.ok(Math.abs(loopHours(256, videoBitRate('low', UHD, 'hevc')) - 74.5) < 1.5)
assert.deepEqual(loopSizes(100, 16), [8, 16, 32, 64, 128])
assert.deepEqual(loopSizes(300, 48), [8, 16, 32, 48, 64, 128, 256])
console.log('codecul: OK')
for (const l of ['low', 'medium', 'high']) {
  const b = videoBitRate(l, UHD, 'hevc')
  console.log(l, (b / 1e6).toFixed(1), 'Mbps', gbPerHour(b).toFixed(1), 'GiB/h; 30 zile:', [1, 2, 24].map((h) => `${h} h/zi ${Math.round(gbPerHour(b) * 30 * h)} GiB`).join(', '))
}
