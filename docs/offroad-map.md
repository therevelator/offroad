# Offline offroad map 🧪

> **Separated on 2026-12-29** from IronGate Drive (`therevelator/dashcam`, commit `ea17877`): this page is about IronGate Overland. [What went where](../README.md#separation-dashcam--overland).

Topographic map for [Offroad mode](offroad.md), drawn by MapLibre Native from one file on the phone. No server, no signal needed. Not confirmed on a phone yet.

## Where the map comes from

1. **Romania file**, once downloaded. The app asks for the **topo map** (`romania-topo.pmtiles`, release `topo-ro-v1` of this repository) first; while that release does not exist it takes the older `romania.pmtiles` from the DashCam's `offroad-map-ro-v1`, as before. A phone that has the old map is offered the topo one as an update, and never the other way round (`MapVersion.set` in `offline.ts`). The topo map adds contour lines every 10 m (the old one: 20 m), surface, smoothness, difficulty of mountain paths, walls, fences, ditches, cliffs, barriers across the road, and paths from zoom 11 (old: 12).
2. **OpenFreeMap** over the internet, when there is no file for that place. No track grades, no contour lines.
3. **Areas** of other countries saved from OpenFreeMap (`OfflineManager`), when there is no internet.

`src/lib/map/source.ts` chooses, by the position of the car, or by the middle of the map when it was moved by hand. Without any of the three, the compass draws only the track, as before.

## Code

- `src/lib/map/style.ts`: the style, in eight colour sets (`PALETTES`: day, night, black and one per theme) and for the two kinds of data. The step of a contour line is read from its altitude, so the same style works on both Romania files. No runtime imports, checked in Node.
- `src/lib/map/offline.ts`: Romania file: progress, pause, resume, update, delete. The old map stays until the new one is complete. The version is in the file name, because MapLibre remembers a file's directory by its address.
- `src/lib/map/zones.ts`: areas. OpenFreeMap allows at most 3,000 tiles and 50 MB per download, started by the user, so the limit is about 70 by 70 km.
- `src/lib/map/assets.ts`: copies the fonts and icons from the app to files (on Android an image from the APK must go through `new Asset` without its size, otherwise expo-asset returns only a resource name and no map loads, online or offline); MapLibre reads letters only from an address. Letters outside Latin and Cyrillic are not drawn.
- `src/components/offroad/OffroadMap.tsx`: the map itself, used by the compass and by the full screen (`MapScreen.tsx`). `MapDownloads.tsx` is the download list, also in *Settings → System → Downloads*, with Offroad mode on or off. The download needs the size of the map plus 500 MB free.

## Full screen

Opened from the button in the lower left corner of the compass while it shows the map, from *Full-screen map* further down the screen, or in Day and Night from *Quick access → 3D map*. Code: `MapScreen.tsx` and `HeadingTape.tsx`.

- **Bottom edge**: a compass drawn as a sliding tape, with the heading in the middle, and the way back: an arrow that turns relative to the car, the distance left on the track and *Stop*. When backtrack is off, the same place has *Show the way back*. The blue wedge on the tape is the direction of the way back; it sits at the edge, pointing left or right, when it is outside the tape. Orange = off the track, the arrow points to it.
- In landscape the two sit side by side and the round buttons stand in a row, to leave room for the map. The car is always drawn above this strip.
- Rollover and lost GPS warnings show on top of the map. Track, recording and *Stop* are not touched by opening or closing it.
- A saved track, or the summary of a finished one, opens without the bottom strip.

## 3D

The *3D / 2D* button on the full map (`settings.offroad.map3d`, on by default); the map shown with the camera off has the same button and follows the same setting.

- **Two fingers dragged up or down** change the angle, from 10° (seen almost from above, no sky) to 80°. The angle is kept in `offroad.mapView.tilt`; `null` = our own, below. On Android the library cuts this gesture at 60°, so `SteepCamera.byHand` in the patch continues it.
- `offroad.mapView` also keeps the zoom (separately for 2D and 3D) and north up. Only what is chosen while the map follows the car is kept, not a zoom on some other place.

- By default, 3D = seen from behind the car, close to the ground (zoom 17), tilted 66–77° so that the **horizon** sits at about a quarter of the screen, with a sky and haze above it. The angle depends on where the car stands on the screen (`pitchFor` in `src/lib/map/glide.ts`).
- MapLibre accepts more than 60° only through our patch (`patches/@maplibre+…`): `SteepCamera.java` on Android, `maximumPitch` on iOS. It draws no sky, so `OffroadMap.tsx` does, at the height given by the real tilt read back from the map. If the patch stops working after an upgrade, the map stays at 60° and the sky is not drawn.
- Above 60° only the tiles near the car are loaded in full detail (tile LOD radius 1, scale 1.5, in the same patch), otherwise the view to the horizon is too heavy.
- Hill shading (at most 35 % dark, under contour lines and roads), and buildings raised from zoom 15, at most 8 m so that they do not hide the road. MapLibre Native has **no terrain mesh**, so mountains are shaded and have contour lines, but do not rise from the ground.
- Heights: `romania-relief.pmtiles` from the phone, otherwise public Mapzen tiles over the internet (AWS Open Data). With neither, only the shading is missing. The compass and the small map in the corner are flat and unshaded, to stay light.
- `romania-relief.pmtiles` is a second download (*3D terrain, Romania*), handled by the same code as the map. Made by `tools/offroad-relief/relief.py` + `.github/workflows/offroad-relief.yml` from Copernicus GLO-30: terrarium PNG, 512 px, zoom 6–10, steps of 0.5 m (150 MB). Terrain does not change, so it is not rebuilt monthly.
- The way back is a wide see-through blue line, without arrows on it.
- On an old phone the tilted map can be slow; use 2D there.

## Small map over the camera

In Day and Night, the map button in the top bar (every theme) shows a small map over the camera picture, at the lower left, above the theme's panels: 250 m around the car, flat, direction of travel up, with the track of the trip and the way back. Tap it for the full map. **Touch and hold it, then drag it anywhere** (`MiniFloat.tsx`, `lib/miniPlace.ts`): the place is kept for portrait and landscape separately (`settings.miniMapPos`), and separately on the full-screen Offroad camera; *Settings → Screen and theme → Small map position → Reset* puts it back. Once moved, the theme no longer keeps room for it, and it hides while an alert shows underneath. Off by default, then remembered (`settings.miniMap`). It is missing in Parking and while the camera is off, when the map already fills the screen. Code: `MiniMap.tsx` (shared with the full-screen Offroad camera), `RoadMini` in `RoadWay.tsx`; each theme places it with `miniMapSize()` (`hud/types.ts`).

## The track on the road 🧪

A phone's GPS is a few metres off, and the map draws the middle of the road, not your lane, so the measured line runs beside the road. On the map, the recorded track, the coloured track of the summary, the way back and the car are therefore **drawn on the road** (`src/lib/map/roadSnap.ts`, `src/hooks/useRoadSnap.ts`).

- Only within 12 m of a road that goes the way the car goes (5 m for a footpath). Anywhere else, in a field or across a road, the line stays where the GPS measured it.
- Between two points the line follows the corners of the road. The road the car was on is preferred over one next to it; two roads a few metres apart can still be confused.
- **Drawing only.** The saved track, distances, GPX, trip reports and signed evidence keep the measured positions, and so does the map of a trip outside Offroad (`RouteMap.tsx`).
- Roads come from the downloaded Romania file or, without it, from the online map (zoom 14 tiles, up to 48 kept in memory). Downloaded zones abroad can't be read by the app, so there the line stays as measured.

## Saved places on the map 🧪

`PlacesLayer.tsx`, drawn by the map engine as symbol layers, not as React views, so they move with the map. The places themselves: [offroad.md](offroad.md#saved-places-).

- Without a photo: a pin in the colours of the map. With one: its real thumbnail in a frame with a foot that stands on the spot, from zoom 12; further out, only the pin.
- Closer than 54 points to each other they become a circle with a number. A tap zooms in until they separate; places on the same spot open together, one after another.
- At most 40 thumbnails are loaded, those nearest to the middle of the map; the others with a photo show the pin.
- In 3D they stay upright on the screen, with the foot on the ground. MapLibre Native has no terrain mesh, so they do not stand higher on a mountain, and buildings raised in 3D do not hide them.
- The compass and the small map show only the signs and are not touchable.
- Signs and frames for each map colour set are in the sprite (`tools/offroad/sprite.mjs`, colours in `placeInk.json`). Thumbnails are added from outside the style, so they are added again after every change of style (`loads`).

## Movement

GPS gives one position per second. `src/lib/map/glide.ts` continues with the speed between the last two positions, so the camera moves without stops between them; the car is drawn at most 2.5 s ahead of the last position, then the map waits for the signal. The orange track still ends at the last real position. Checked by simulation in `tools/offroad/check_map.mts`.

## Colours

| Line | Meaning |
|---|---|
| Orange, continuous | track grade 1 |
| Orange, long dashes | track grade 2 |
| Red, dashed, thinner, shorter and fainter from one grade to the next | track grade 3, 4, 5 |
| Dots along the middle of a track or unpaved road | mud, sand or barely passable (`surface`, `smoothness`) |
| Brown, long dashes | track without a grade in OpenStreetMap |
| White road with a brown dashed middle | ordinary road, unpaved |
| Purple, short dashes | path |
| Purple, sparse dots | mountain path of T3 or above (`sac_scale`) |
| Thin / medium / thick contour | 10 m from zoom 14 (on the old map 20 m, from zoom 12) / 50 m from zoom 11 / 100 m from zoom 9, with altitudes |
| Fainter track | closed or private in OpenStreetMap |

*Settings → Offroad → Map colours*: automatic follows the sun; at night the themes with a black background get the black map.

## The Romania file

`tools/topo-map` + `.github/workflows/topo-map.yml`: OpenStreetMap extract, contour lines from Copernicus GLO-30 (`contours.sh`, GDAL), Planetiler with `schema.yml` (its examples are in `schema.test.yml`). Built monthly and when these files change. On `main` it publishes the release `topo-ro-v1`; on a branch only a **draft** release, `topo-ro-proba`, which the app cannot see. First build, 2026-12-29: 541 MB. `check_map.py` must pass before publishing. If a source is down, last month's file stays.

To run it on a computer (Java 25, GDAL, Python): `tools/topo-map/build.sh`. `tools/topo-map/cut.py` cuts a small piece out of the result for the emulator tests (`tools/e2e/balea.pmtiles`).

The older map comes from `tools/offroad-map` in `therevelator/dashcam`, which still publishes it for the DashCam: 495 MB on 2026-12-22.

- GLO-30 measures the surface, so forest canopy shifts contour lines by some metres. It is smoothed to about 60 m.
- Track grades depend on OpenStreetMap volunteers and are often missing.
- Credits are shown on the full-screen map: © OpenStreetMap, Copernicus DEM © DLR, Airbus; online also OpenFreeMap © OpenMapTiles.

## Native build

`@maplibre/maplibre-react-native` is a native library with a config plugin in `app.json`, so a JavaScript-only update is not enough: the app must be rebuilt. CI does it on every push to `main`. Locally: `npx expo prebuild`, then `npx expo run:android` or `npx expo run:ios`. It does not run in Expo Go.

On the Android emulator, street names and icons are drawn only with `-gpu swangle_indirect` (suites `map` and `camoff`); with `swiftshader_indirect` names are missing and icons are white squares. The emulator does that, not the style.

Checks: `node --experimental-strip-types tools/offroad/check_map.mts`. A branch that changes `package.json` or `app.json` is compiled by `.github/workflows/native-check.yml`, without a release.
