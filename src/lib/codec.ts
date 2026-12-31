/**
 * Codecul video, bitrate-ul și cât ține bucla. Fără React Native: rulează și în Node
 * (tools/storage/check_codec.mts).
 */
export type VideoBitrate = 'auto' | 'low' | 'medium' | 'high' | 'max'
/** ce alege omul; „auto” = HEVC unde telefonul are encoder hardware pentru el */
export type VideoCodecChoice = 'auto' | 'hevc' | 'av1' | 'h264'
/** ce se cere camerei; null = ca înainte, alege telefonul */
export type RecordCodec = 'hevc' | 'av1' | 'h264' | null

export const CODEC_MIME: Record<Exclude<RecordCodec, null>, string> = {
  h264: 'video/avc',
  hevc: 'video/hevc',
  av1: 'video/av01',
}

/**
 * Cât din bitrate-ul H.264 cere codecul pentru cam aceeași imagine. Prudent: encoderele hardware din
 * telefoane câștigă mai puțin decât cele software, după care se dau de obicei procentele.
 */
const CODEC_SHARE: Record<Exclude<RecordCodec, null>, number> = { h264: 1, hevc: 0.65, av1: 0.55 }

/**
 * Bitrate-ul ales, pentru o rezoluție (la 30 fps), ca biți/pixel H.264 + un minim, ca la 1080p să nu iasă
 * prea puțin. 4K: H.264 12 / 22 / 35 / 55 Mbps, HEVC 8 / 15 / 23 / 36 Mbps.
 */
// etichetele (label) se traduc la afișare cu t()
export const BITRATE_LEVELS: Record<Exclude<VideoBitrate, 'auto'>, { bpp: number; minMbps: number; label: string }> = {
  low: { bpp: 0.05, minMbps: 2, label: 'Economic' }, // i18n-ignore: tradus la afișare
  medium: { bpp: 0.09, minMbps: 6, label: 'Standard' }, // i18n-ignore: tradus la afișare
  high: { bpp: 0.14, minMbps: 10, label: 'Ridicat' }, // i18n-ignore: tradus la afișare
  max: { bpp: 0.22, minMbps: 16, label: 'Maxim' }, // i18n-ignore: tradus la afișare
}

type Px = { width: number; height: number }

/** undefined = „auto” (profilul telefonului). Codec null = nu știm ce iese, deci socotim ca la H.264. */
export function videoBitRate(level: VideoBitrate, t: Px, codec: RecordCodec): number | undefined {
  const l = level === 'auto' ? undefined : BITRATE_LEVELS[level]
  if (!l) return undefined
  const h264 = Math.max(l.minMbps * 1_000_000, t.width * t.height * 30 * l.bpp)
  return Math.round(Math.min(100_000_000, h264 * CODEC_SHARE[codec ?? 'h264']))
}

/**
 * Codecul cu care se filmează.
 * `encoders` = MIME-urile cu encoder hardware la rezoluția asta (Android); null = nu se știe (iPhone).
 */
export function pickCodec(
  choice: VideoCodecChoice,
  env: { encoders: string[] | null; oldAndroid: boolean; hdr: boolean; bad: boolean },
): RecordCodec {
  if (env.bad) return null
  // Android sub 10: rămâne profilul de cameră, singurul cu care 4K nu sacada; HEVC doar cerut de om
  if (choice === 'auto' && env.oldAndroid) return null
  const want = choice === 'auto' ? 'hevc' : choice
  // HDR e pe 10 biți: H.264 și AV1 din telefoane nu-l duc sigur, alege telefonul (HEVC Main10)
  if (env.hdr && want !== 'hevc') return null
  // iPhone: HEVC pe toate; encoder AV1 nu are niciunul
  if (!env.encoders) return want === 'av1' ? 'hevc' : want
  if (env.encoders.includes(CODEC_MIME[want])) return want
  return want === 'av1' && env.encoders.includes(CODEC_MIME.hevc) ? 'hevc' : null
}

const AUDIO_BPS = 128_000
const GIB = 1024 ** 3

export const gbPerHour = (bitRate: number) => ((bitRate + AUDIO_BPS) * 3600) / 8 / GIB
/** câte ore de filmare intră în buclă */
export const loopHours = (loopGb: number, bitRate: number) => loopGb / gbPerHour(bitRate)

/** mărimile buclei; cele de la 256 GB în sus doar dacă încap în telefon (`roomGb` = liber + ocupat de buclă) */
export const loopSizes = (roomGb: number, current: number) =>
  Array.from(new Set([8, 16, 32, 64, 128, ...[256, 512].filter((g) => g <= roomGb), current])).sort((a, b) => a - b)
