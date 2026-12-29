import * as Haptics from 'expo-haptics'
import { Directory, File, Paths } from 'expo-file-system'
import { useSyncExternalStore } from 'react'
import { photoThumb } from '../../modules/dashcam-storage/src'
import { t as tr } from '../i18n'
import { notify } from './events'
import { offroadFix } from './offroad'
import { marksGpx } from './offroadCore'
import { cleanNote, defaultNote, placeMark, readStored, type SavedPlace, type StoredPlace, THUMB_PX } from './placesCore'
import { getSettings } from './settings'
import { errorText, shareFile } from './share'
import { deletePhotoEverywhere, savedPhotoName } from './storage'
import { toPath, toUri } from './storage-paths'
import { APP_NAME } from './variant'

/**
 * Locurile salvate: o notă, poziția și, dacă vrei, o poză. Totul pe telefon, în Documents/places, fără internet:
 * places.json, photos/ (copia întreagă a pozei) și thumbs/ (miniaturile de pe hartă).
 */
const dir = new Directory(Paths.document, 'places')
const photos = new Directory(dir, 'photos')
const thumbs = new Directory(dir, 'thumbs')
const mainFile = () => new File(dir, 'places.json')
/** lista de dinaintea ultimei schimbări, dacă telefonul se stinge în timp ce scrie */
const backFile = () => new File(dir, 'places.bak.json')

let stored: StoredPlace[] | null = null
let places: SavedPlace[] = []
/** locul abia salvat dintr-o poză, care așteaptă nota */
let asking: string | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const listen = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

const read = (f: File): StoredPlace[] | null => {
  try {
    return f.exists ? readStored(JSON.parse(f.textSync())) : null
  } catch (e) {
    console.warn('Lista de locuri nu a putut fi citită', f.name, e)
    return null
  }
}
const shown = ({ photo, thumb, clip: _, ...p }: StoredPlace): SavedPlace => ({
  ...p,
  ...(photo && { photoUri: new File(photos, photo).uri }),
  ...(thumb && { thumbUri: new File(thumbs, thumb).uri }),
})
function load(): StoredPlace[] {
  if (!stored) {
    stored = read(mainFile()) ?? read(backFile()) ?? []
    places = stored.map(shown)
  }
  return stored
}

function save(next: StoredPlace[]): boolean {
  try {
    for (const d of [dir, photos, thumbs]) if (!d.exists) d.create({ intermediates: true, idempotent: true })
    // doar o listă întreagă ajunge copie de rezervă
    if (read(mainFile())) backFile().writeSync(mainFile().textSync())
    mainFile().writeSync(JSON.stringify(next))
    stored = next
    places = next.map(shown)
    emit()
    return true
  } catch (e) {
    notify(tr('Locul nu a putut fi salvat: {0}', { 0: errorText(e) }), 'error')
    return false
  }
}
const patch = (id: string, p: Partial<StoredPlace>) => save(load().map((x) => (x.id === id ? { ...x, ...p } : x)))

export const savedPlaces = () => (load(), places)
export const useSavedPlaces = (): SavedPlace[] => useSyncExternalStore(listen, savedPlaces)
export const findPlace = (id: string) => savedPlaces().find((x) => x.id === id) ?? null

/** Poziția dintr-o clipă anume: cea de la apăsare, nu de când ai terminat de scris. */
export type Spot = Omit<StoredPlace, 'id' | 'note' | 'photo' | 'thumb'>
/** Unde ești acum; null = fără semnal GPS proaspăt. `heading` = busola, altfel direcția de mers. */
export function spotNow(heading: number | null = null): Spot | null {
  const f = offroadFix()
  if (!f || Date.now() - f.t > 10_000) return null
  const hdg = heading ?? ((f.speed ?? 0) > 1 ? f.heading : null)
  const accuracy = f.accuracy ?? null
  return {
    latitude: +f.latitude.toFixed(6),
    longitude: +f.longitude.toFixed(6),
    createdAt: Date.now(),
    ...(f.altitude != null && { altitude: Math.round(f.altitude * 10) / 10 }),
    ...(hdg != null && { heading: Math.round(hdg) % 360 }),
    ...(accuracy != null && { accuracy: Math.round(accuracy) }),
  }
}

/** ora de la apăsare, plus un număr dacă în aceeași clipă s-a mai salvat unul */
function newId(t: number): string {
  let n = t
  while (load().some((x) => x.id === String(n))) n++
  return String(n)
}

/** Salvează un loc fără poză. */
export function addPlace(spot: Spot, note: string): boolean {
  const ok = save([{ id: newId(spot.createdAt), note: cleanNote(note) || defaultNote(spot.createdAt), ...spot }, ...load()])
  if (!ok) return false
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
  notify(tr('Loc salvat'), 'save')
  return true
}

/**
 * O poză abia făcută devine loc: copia ei întreagă, miniatura (o singură dată), apoi întrebarea despre notă. Locul e
 * salvat înaintea întrebării, deci rămâne și dacă nu scrii nimic sau se închide aplicația.
 */
export async function addPhotoPlace(photoPath: string, spot: Spot | null): Promise<void> {
  if (!getSettings().offroad.photoPlaces) return
  if (!spot) return notify(tr('Poza e salvată, dar fără loc pe hartă: nu era semnal GPS'))
  const id = newId(spot.createdAt)
  const src = new File(toUri(photoPath))
  if (!save([{ id, note: defaultNote(spot.createdAt), ...spot, clip: src.name }, ...load()])) return
  asking = id
  emit()
  try {
    const name = `${id}${/\.\w+$/.exec(src.name)?.[0].toLowerCase() ?? '.jpg'}`
    const copy = new File(photos, name)
    await src.copy(copy)
    // șters între timp din prompt
    if (!findPlace(id)) return drop(copy)
    patch(id, { photo: name })
    await photoThumb(toPath(copy.uri), toPath(new File(thumbs, `${id}.jpg`).uri), THUMB_PX)
    if (!findPlace(id)) return drop(new File(thumbs, `${id}.jpg`))
    patch(id, { thumb: `${id}.jpg` })
  } catch (e) {
    console.warn('Poza locului', e)
    notify(tr('Locul e salvat, dar poza lui nu a putut fi pregătită: {0}', { 0: errorText(e) }), 'error')
  }
}

export const useAskedPlace = (): SavedPlace | null => {
  const id = useSyncExternalStore(listen, () => asking)
  const list = useSavedPlaces()
  return id ? (list.find((x) => x.id === id) ?? null) : null
}
export function closeAsked() {
  asking = null
  emit()
}

/** Nota goală = cea de la început, cu data. */
export function editPlace(id: string, note: string): boolean {
  const p = load().find((x) => x.id === id)
  return !!p && patch(id, { note: cleanNote(note) || defaultNote(p.createdAt) })
}

const drop = (f: File) => {
  try {
    if (f.exists) f.delete()
  } catch (e) {
    console.warn('Fișierul locului nu a putut fi șters', e)
  }
}
/** Șterge locul și poza lui de peste tot: copia, miniatura, cea din Clipuri și cea din galerie. */
export function deleteSavedPlace(id: string): boolean {
  const p = load().find((x) => x.id === id)
  if (!p || !save(load().filter((x) => x.id !== id))) return false
  // locurile din build 19 și 20 nu țineau minte numele din Clipuri: se găsește după mărime și oră
  const clip = p.clip ?? (p.photo ? savedPhotoName(new File(photos, p.photo).size ?? 0, p.createdAt) : null)
  if (p.photo) drop(new File(photos, p.photo))
  if (p.thumb) drop(new File(thumbs, p.thumb))
  // altfel ar rămâne în copia de rezervă
  try {
    backFile().writeSync(mainFile().textSync())
  } catch {}
  if (asking === id) closeAsked()
  if (clip) void deletePhotoEverywhere(clip).then((ok) => ok || notify(tr('Locul e șters, dar poza a rămas în galerie sau în Clipuri'), 'error'))
  return true
}

const stamp = (t: number) => new Date(t).toISOString().slice(0, 16).replace(/[:T]/g, '-')
/** Locurile ca GPX, prin foaia de partajare a telefonului. */
export async function sharePlaces(list: readonly SavedPlace[]): Promise<void> {
  if (!list.length) return
  try {
    const f = new File(Paths.cache, `places_${stamp(list.length === 1 ? list[0].createdAt : Date.now())}.gpx`)
    f.writeSync(marksGpx(list.map(placeMark), APP_NAME))
    await shareFile(f.uri, { mimeType: 'application/gpx+xml', UTI: 'com.topografix.gpx', dialogTitle: tr('Trimite locul') })
  } catch (e) {
    notify(tr('Exportul GPX a eșuat: {0}', { 0: errorText(e) }), 'error')
  }
}
export async function sharePlacePhoto(p: SavedPlace): Promise<void> {
  if (!p.photoUri) return
  try {
    await shareFile(p.photoUri, { mimeType: /\.png$/i.test(p.photoUri) ? 'image/png' : /\.heic$/i.test(p.photoUri) ? 'image/heic' : 'image/jpeg', dialogTitle: tr('Trimite poza') })
  } catch (e) {
    notify(errorText(e), 'error')
  }
}
