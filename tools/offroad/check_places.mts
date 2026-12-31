// @ts-nocheck (rulat doar cu Node, nu face parte din aplicație)
// Locurile salvate: nota, GPX-ul, miniaturile alese și ce rămâne pe disc, cu codul adevărat al aplicației pe un disc simulat.
// node --experimental-transform-types tools/offroad/check_places.mts
import assert from 'node:assert/strict'

globalThis.__disk = new Map()
await import('../trip/app_in_node.mts')
const { updateSettings } = await import('../../src/lib/settings.ts')
const core = await import('../../src/lib/placesCore.ts')
const { parseGpx, marksGpx, trailGpx } = await import('../../src/lib/offroadCore.ts')
const { onNotify } = await import('../../src/lib/events.ts')
const off = await import('../../src/lib/offroad.ts')
const places = await import('../../src/lib/places.ts')

// ---- nota
assert.equal(core.cleanNote('a'.repeat(400)).length, 256)
assert.equal(core.cleanNote('  un\nrând\t\u2028nou  '), 'un rând nou')
const cut = core.cleanNote('x'.repeat(255) + '😀')
assert.equal(cut.length, 255, 'emoji-ul tăiat în două dispare cu totul')
assert.equal(core.defaultNote(new Date(2026, 11, 3, 7, 5).getTime()), 'Spot 03-12 07:05')
assert.equal(core.mapLabel('Izvor 😀 bun'), 'Izvor bun')
assert.ok(core.mapLabel('y'.repeat(90)).length <= 28)

// ---- citirea de pe disc: rândurile stricate se sar
const good = { id: '1', note: 'x', latitude: 45, longitude: 25, createdAt: 1, photo: '1.jpg' }
assert.deepEqual(core.readStored([good, null, { ...good }, { ...good, id: '2', latitude: 91 }, { ...good, id: '3', photo: '../../x.jpg' }]).map((x) => [x.id, x.photo]), [['1', '1.jpg'], ['3', undefined]])
assert.deepEqual(core.readStored('stricat'), [])

// ---- GPX
const p = { id: '1', note: `Refugiu <bun> & ${'lung '.repeat(20)}`.trim(), latitude: 45.6, longitude: 24.7, altitude: 2030.5, createdAt: Date.UTC(2026, 11, 29) }
const xml = marksGpx([core.placeMark(p)])
assert.match(xml, /<wpt lat="45\.600000" lon="24\.700000"><ele>2030\.5<\/ele><time>2026-12-29T00:00:00\.000Z<\/time><name>Refugiu &lt;bun&gt; &amp;[^<]*…<\/name><desc>[^<]*<\/desc><sym>Waypoint<\/sym><\/wpt>/)
const trail = Array.from({ length: 50 }, (_, i) => ({ lat: 45.6 + i * 1e-4, lon: 24.7, t: i * 1000, alt: 800 }))
assert.deepEqual(core.placesOn(trail, [p, { ...p, id: '2', latitude: 45.62 }]).map((x) => x.id), ['1'])
assert.equal(parseGpx(trailGpx('t', trail, [core.placeMark(p)])).segs[0].length, 50, 'locul nu strică traseul la import')

// ---- miniaturile: cele mai apropiate de mijlocul hărții
const many = Array.from({ length: 500 }, (_, i) => ({ ...p, id: String(i), latitude: 45 + i * 0.001, thumbUri: 'x' }))
const picked = core.pickThumbs(many, { lat: 45.25, lon: 24.7 })
assert.equal(picked.length, core.MAX_THUMBS)
assert.ok(picked.every((x) => Math.abs(x.latitude - 45.25) < 0.021))
assert.equal(core.pickThumbs([{ ...p }], null).length, 0, 'fără poză, fără miniatură')

// ---- salvarea
const disk = globalThis.__disk
const said = []
onNotify((m) => said.push(m))
const saved = () => JSON.parse(disk.get('file:///doc/places/places.json'))
assert.equal(places.spotNow(), null, 'fără GPS nu există loc')
await places.addPhotoPlace('/tmp/p0.jpg', null)
assert.equal(places.savedPlaces().length, 0)
assert.ok(said.some((x) => /GPS/.test(x)))

off.offroadGps({ latitude: 45.6123456, longitude: 24.7, speed: 5, accuracy: 4.4, altitude: 812.34, heading: 91 }, null)
assert.deepEqual({ ...places.spotNow(270.4), createdAt: 0 }, { latitude: 45.612346, longitude: 24.7, altitude: 812.3, heading: 270, accuracy: 4, createdAt: 0 })
assert.equal(places.spotNow().heading, 91, 'fără busolă, direcția din mers')
assert.ok(places.addPlace(places.spotNow(), '  Vad adânc\n'))
assert.equal(saved()[0].note, 'Vad adânc')

disk.set('file:///tmp/p1.JPG', 'poza')
await places.addPhotoPlace('/tmp/p1.JPG', places.spotNow(10))
const pic = places.savedPlaces()[0]
assert.match(pic.note, /^Spot \d\d-\d\d \d\d:\d\d$/, 'salvat cu numele implicit înainte să scrii ceva')
assert.equal(pic.photoUri, `file:///doc/places/photos/${pic.id}.jpg`)
assert.equal(pic.thumbUri, `file:///doc/places/thumbs/${pic.id}.jpg`)
assert.equal(disk.get(pic.photoUri), 'poza')
assert.ok(!JSON.stringify(saved()).includes('file://'), 'pe disc doar nume: iPhone-ul mută folderul aplicației')
assert.ok(places.editPlace(pic.id, 'z'.repeat(300)) && places.findPlace(pic.id).note.length === 256)
assert.ok(places.editPlace(pic.id, '  ') && /^Spot/.test(places.findPlace(pic.id).note))

updateSettings((x) => ({ ...x, offroad: { ...x.offroad, photoPlaces: false } }))
await places.addPhotoPlace('/tmp/p1.JPG', places.spotNow())
assert.equal(places.savedPlaces().length, 2, 'oprit din setări')

disk.set(pic.thumbUri, 'mica')
disk.set('file:///doc/saved/p1.JPG', 'poza')
disk.set('file:///doc/saved/p1.json', '{}')
disk.set('file:///doc/saved/alta.jpg', 'poza')
assert.equal(saved()[0].clip, 'p1.JPG', 'ține minte numele din Clipuri')
assert.ok(!('clip' in pic))
assert.ok(places.deleteSavedPlace(pic.id))
assert.ok(!disk.has(pic.photoUri) && !disk.has(pic.thumbUri) , 'șterge copia și miniatura')
assert.ok(!disk.has('file:///doc/saved/p1.JPG') && !disk.has('file:///doc/saved/p1.json') && disk.has('file:///doc/saved/alta.jpg'), 'și poza din Clipuri, doar pe a lui')
assert.ok(!disk.get('file:///doc/places/places.bak.json').includes(pic.id))

// un loc din build 19 sau 20, fără numele din Clipuri: după mărime și oră, nu altă poză
const { savedPhotoName } = await import('../../src/lib/storage.ts')
const shot = new Date(2026, 11, 29, 22, 44, 5)
disk.set('file:///doc/saved/OffRoad_20261229_224407.jpg', 'x'.repeat(50))
disk.set('file:///doc/saved/OffRoad_20261229_224507.jpg', 'x'.repeat(50))
disk.set('file:///doc/saved/OffRoad_20261229_224408.jpg', 'x'.repeat(51))
assert.equal(savedPhotoName(50, shot.getTime()), 'OffRoad_20261229_224407.jpg')
assert.equal(savedPhotoName(52, shot.getTime()), null)
assert.equal(savedPhotoName(0, shot.getTime()), null)

console.log('locuri salvate: OK')
