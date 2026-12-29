import { distM, type GpxMark, type LatLon, type TrailPoint } from './offroadCore'

/** Locurile salvate, partea fără telefon: se verifică în Node (tools/offroad/check_places.mts). */

/** cât încape într-o notă, caractere */
export const NOTE_MAX = 256
/** latura miniaturii de pe hartă, pixeli */
export const THUMB_PX = 128

export interface SavedPlace {
  id: string
  /** cel mult NOTE_MAX caractere, pe un singur rând */
  note: string
  latitude: number
  longitude: number
  /** m */
  altitude?: number
  /** încotro privea telefonul, grade */
  heading?: number
  /** m */
  accuracy?: number
  createdAt: number
  /** poza întreagă și miniatura ei, adrese file:// */
  photoUri?: string
  thumbUri?: string
  /** rezervat: încă nu se alege nicăieri în aplicație */
  category?: string
}
/** Cum stă pe disc: doar numele fișierelor, fiindcă iPhone-ul mută folderul aplicației la fiecare actualizare. */
export type StoredPlace = Omit<SavedPlace, 'photoUri' | 'thumbUri'> & { photo?: string; thumb?: string; /** numele aceleiași poze în Clipuri și în galerie */ clip?: string }

export const at = (p: { latitude: number; longitude: number }): LatLon => ({ lat: p.latitude, lon: p.longitude })

/** Nota așa cum se salvează: un rând, fără spații la capete, cel mult 256 de caractere, fără un emoji tăiat în două. */
export function cleanNote(s: string): string {
  // eslint-disable-next-line no-control-regex
  let out = s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim()
  if (out.length > NOTE_MAX) out = out.slice(0, NOTE_MAX)
  return out.replace(/[\ud800-\udbff]$/, '').trimEnd()
}

const two = (n: number) => String(n).padStart(2, '0')
/** „Spot 29-12 20:46” */
export function defaultNote(t: number): string {
  const d = new Date(t)
  return `Spot ${two(d.getDate())}-${two(d.getMonth() + 1)} ${two(d.getHours())}:${two(d.getMinutes())}`
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const fileName = (v: unknown): v is string => typeof v === 'string' && /^[\w-]+\.\w+$/.test(v)

/** Ce se citește de pe disc; un rând stricat e sărit, nu strică lista. */
export function readStored(raw: unknown): StoredPlace[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: StoredPlace[] = []
  for (const x of raw as Partial<StoredPlace>[]) {
    if (!x || typeof x.id !== 'string' || !x.id || seen.has(x.id)) continue
    if (!num(x.latitude) || !num(x.longitude) || Math.abs(x.latitude) > 90 || Math.abs(x.longitude) > 180 || !num(x.createdAt)) continue
    seen.add(x.id)
    out.push({
      id: x.id,
      note: cleanNote(typeof x.note === 'string' ? x.note : '') || defaultNote(x.createdAt),
      latitude: x.latitude,
      longitude: x.longitude,
      createdAt: x.createdAt,
      ...(num(x.altitude) && { altitude: x.altitude }),
      ...(num(x.heading) && { heading: x.heading }),
      ...(num(x.accuracy) && { accuracy: x.accuracy }),
      ...(fileName(x.photo) && { photo: x.photo }),
      ...(fileName(x.thumb) && { thumb: x.thumb }),
      ...(fileName(x.clip) && { clip: x.clip }),
      ...(typeof x.category === 'string' && { category: x.category }),
    })
  }
  return out
}

/** Locul ca punct GPX: numele scurt pentru lista din alte aplicații, nota întreagă în descriere. */
export function placeMark(p: SavedPlace): GpxMark {
  const chars = Array.from(p.note)
  return {
    ...at(p),
    t: p.createdAt,
    alt: p.altitude ?? null,
    name: chars.length > 40 ? `${chars.slice(0, 39).join('').trimEnd()}…` : p.note,
    ...(chars.length > 40 && { desc: p.note }),
    sym: p.photoUri ? 'Photo' : 'Waypoint',
  }
}

/** m de la traseu până la care un loc salvat pleacă odată cu el */
const NEAR_TRAIL_M = 200
/** Locurile de lângă un traseu, pentru GPX-ul lui. */
export const placesOn = (pts: readonly TrailPoint[], places: readonly SavedPlace[]) =>
  places.filter((x) => {
    const p = at(x)
    const wide = 0.002 / Math.max(0.1, Math.cos((p.lat * Math.PI) / 180))
    return pts.some((q) => Math.abs(q.lat - p.lat) < 0.002 && Math.abs(q.lon - p.lon) < wide && distM(q, p) < NEAR_TRAIL_M)
  })

/** Începutul notei, pentru hartă. Fonturile ei nu au emoji: unul singur ar lăsa toată zona fără nume. */
export function mapLabel(note: string): string {
  const s = note.replace(/[^\u0020-\u2fff]/g, '').replace(/\s+/g, ' ').trim()
  return s.length > 28 ? `${s.slice(0, 27).trimEnd()}…` : s
}

/** câte miniaturi ține harta odată; restul locurilor cu poză au semnul simplu */
export const MAX_THUMBS = 40
/** sub zoomul ăsta nicio miniatură, doar semne și grupuri */
export const THUMB_ZOOM = 12

/** Locurile cu miniatură cele mai apropiate de mijlocul hărții, cel mult `max`. */
export function pickThumbs(places: readonly SavedPlace[], center: LatLon | null, max = MAX_THUMBS): SavedPlace[] {
  const pics = places.filter((p) => p.thumbUri)
  if (pics.length <= max || !center) return pics.slice(0, max)
  return pics
    .map((p) => ({ p, d: distM(at(p), center) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map((x) => x.p)
}
