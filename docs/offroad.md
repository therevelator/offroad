# Tracks: compass, inclinometer, backtrack 🧪

> **Separated on 2026-12-29** from IronGate Drive (`therevelator/dashcam`, commit `ea17877`): this page is about IronGate Overland. [What went where](../README.md#separation-dashcam--overland).

The main screen of the app. Checked in the emulator and in Node while it was a mode of IronGate Drive; nothing in this separate app was tried on a phone yet.

- **Opening the app starts nothing.** *Track* starts the track, and the recording with it when the phone is in the mount. A track younger than 6 h that was left open continues.
- **Stopping the recording does not end the track.** Only *Stop* does (or the phone's back button), always with a question. Recording then stops and the full summary opens (`finishTrail` in `offroad.ts`).
- The track continues with another app open or the screen off; on iPhone without video, because iOS takes the camera from any app that is not on screen.

Code: `src/lib/offroadCore.ts` (calculations, runs in Node), `src/lib/offroad.ts` (state, files, warnings), `src/hooks/useOffroad.ts`, `src/screens/OffroadScreen.tsx`, `src/components/offroad/`. `src/screens/CameraScreen.tsx` has no controls of its own: it holds the camera, recording, sensors, OBD, Telegram and Live under every screen.

## Where the phone is

*Settings → Offroad → Where the phone is*, also the *Phone in mount* button on the Offroad screen, filled while it is on. At every start and after *Stop* it is set to *in the mount*. **In the mount** uses everything. **In a pocket or elsewhere** turns off roll, pitch, the rollover warning and the magnetometer, because they describe the phone and not the car; the heading then comes only from GPS above 1 m/s and keeps the last value when stopped. A phone without a magnetometer uses the same GPS heading. Track, backtrack and obstacles work in both.

**The screen never rotates by itself** (owner's request, 2026-12-29). The user picks *Portrait*, *Landscape* or *Landscape flipped* (for a mount that holds the phone the other way round) at first setup, in *Settings → Screen* or in *Settings* on the main screen; portrait is the default. The **L ⇄ P** switch, always visible in the top bar and again next to *Phone in mount*, goes between portrait and the landscape used last (`turnScreen` in `settings.ts`). The app is locked to that one position on Android and iPhone, on every screen and while a track is on, and clips are recorded the same way. Code: `src/lib/orientations.ts`, `src/components/ScreenSideChoice.tsx`. On Android 16 tablets, which otherwise ignore the lock, the manifest asks for it with `PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY`.

*Settings* in the bottom bar is the only settings entry on the Offroad screen: offline map, phone and warnings, what is on screen, and a link to all app settings. The same list (`OffroadOptions`) is in *Settings → Offroad*, with a link to *System → Downloads* instead of the map list. It shows each data source with its state (phone sensors, GPS, car) and lets you hide each value, show it as a number, or as a number with a chart. The first choice is ours (`src/lib/offroadTiles.ts`); values from OBD beyond the usual ones are in the same list. With OBD-II on, the screen shows car values, the connection state and engine problems; they come over Bluetooth, so they work wherever the phone is.

## Phone and tablet

All sizes come from `src/components/offroad/plan.ts` (`planUp`, `planSide`), checked over thousands of screen sizes by `tools/offroad/check_plan.mts`: nothing leaves the screen and the first two rows of buttons, with *Phone in mount* and the L ⇄ P switch, show without scrolling when there is no message above them. Portrait: gauges in the top corners when they fit beside the compass, otherwise in a row above it; then the camera controls and the buttons. Landscape: compass on the left, camera controls, then gauges and buttons on the right. The car, *Set to zero* and the alarm are in the third row. The bottom bar has *Obstacle, Navigation, Backtrack, Track / Stop, Settings*.

A tablet (short side at least 600 points) shows more car values (oil temperature, fuel level, battery). A phone shows coolant, RPM and engine load, plus the values picked on the OBD screen, until you choose others.

## Camera in the compass

- The middle of the compass is the live camera or the map with the track ([offroad-map.md](offroad-map.md)); the button in the corner switches (`settings.offroad.center`).
- There is one preview, not two. The Offroad screen leaves a round hole (`Mask`), and `CameraScreen` moves its own preview under it (`src/lib/lens.ts`). The preview view is never remounted, because that used to leave it black.
- Switch camera, photo, record, save clip, microphone and zoom call the same functions as the camera screen, so clips and photos land in the same place with the same settings. With front + back, the front camera is a small frame at the bottom of the circle; on Android the photo taken in that mode is a picture of the preview, so from here it is smaller.

## Roll and pitch gauges

`TiltGauges.tsx`, drawn by `Inclinometer.tsx` (owner's choice, 2026-12-29).

- **Always in view.** Around the round compass they are solid, in its top corners when there is room and in a row above it on narrow phones, outside the part that scrolls. Over the full-screen map and camera they are see-through.
- **Touch and hold, then drag** either gauge anywhere on the screen (`Floater` in `MiniFloat.tsx`, shared with the small map). The place is kept separately for compass, map and camera, and for portrait and landscape (`settings.offroad.tiltPos`). *Settings → Gauge position → Reset* puts them back.
- The app reopens on the view it was left on (compass, map or camera, `settings.offroad.view`), with the same compass radius (`compassM`).

- **Over the limit** (30° roll, 35° pitch unless changed) the whole screen pulses red, on the compass, the map and the camera. The sound is off until *Alarm off* is tapped. *Silence for now* on the message lasts only until the car is back under the limit.
- The warning is armed by *Set to zero*, by driving off, or by the phone resting for 3 s where it was zeroed, so it also works right after a restart.

## Values and charts

- The car values (only what the car answers) stay on the main screen. Terrain (altitude, climb, highest roll and pitch) and trip (speed, top speed, distance, duration) are in the *Terrain & trip* panel, with GPS accuracy and the OBD state. Tap a card for the larger chart. The range is 1, 5 or 20 minutes, kept in memory only.
- Highest roll and pitch, and top speed, count from the start of the track. An angle has to last 0.4 s, so one bump does not count.
- Transmission temperature and 2WD/4WD state are not shown: standard OBD-II has no PID for them.
- The extra OBD values are read often only while this screen is open (`useObdKeys`).

## Compass

- The top is always where the car points. Heading comes from GPS above 4 m/s, otherwise from the magnetometer with the correction learned from GPS. Until the car has driven faster than that once, metal nearby can throw it off.
- In the middle, when it does not show the camera: the map (or, without one, only the drawing), with the track (orange), the way back (blue), the start (green) and obstacles (triangles). A tap changes the radius: 100 m to 2.5 km. When there is no map to show, a message says why and offers the download or another try.

## Track

- One point every 5 m or more, accuracy 30 m or better. Written to `Documents/offroad/current.csv` about every 10 s, so closing the app loses only the last seconds. The trip values (speed, g-force) have their own safety copy, `offroad-open*`; after a forced close, tilt and OBD values from before it are not recovered.
- **Standing still:** after 2 minutes within 25 m no more points are added until the car really leaves (40 m away, three positions in a row), so a night of GPS drift does not add kilometres (`RestWatch`).
- **Filming stops after 10 minutes of standing** and starts again when the car drives off (`useOffroadCare.ts`). The track goes on. After 30 minutes the screen suggests *Stop*.
- **Gaps:** a stretch that was not recorded (more than 2 minutes and 200 m) is kept as a gap. On the way back a message says that the arrow shows only the direction there.
- **Battery** without a charger: a message at 30% and at 15%.
- **Imported GPX:** *Import a GPX track* in the history. It can be followed or driven back like your own, and does not count in the totals.
- **History:** *Tracks* on the Offroad screen and *Menu → Tracks and clips* list the last 30, 60 or 90 days, or all, with totals, summary, GPX and delete; map and backtrack are on the Offroad screen (`src/components/offroad/History.tsx`). Tracks are kept until deleted by hand; deleting one keeps its clips.

## Stop, and go back later

For a night at the tent nothing has to stay on (owner's choice, 2026-12-28: no pause, only *Stop*). *Stop* saves the track; the app can be closed and the phone switched off.

- Any recorded track can be driven back later, from any place on it or near it, see *Backtrack*.
- App closed by itself on the track (battery, phone restart): under 6 h the track continues, after that it is saved as it is, with a message.

## Saved places 🧪

A place is a note of at most 256 characters, the position and, if you want, a photo. Everything stays on the phone.

- **Save place**, on the main screen, on the full map and in *Places*: takes the position from the moment of the tap, opens the note with the keyboard ready and *Spot DD-MM HH:mm* already written and selected. Without a fresh GPS position it says so and saves nothing.
- **A photo becomes a place** (*Settings → Offroad → Photos become places on the map*, on by default): position, altitude, accuracy and heading are taken when the button is pressed. The place, a copy of the photo and a 128 × 128 thumbnail are saved **before** the note is asked, so skipping it, or closing the app, loses nothing. Without GPS the photo is kept in *Clips* and a message says it has no place.
- **Tap** a place on the map or in *Places*: with a photo, the photo opens over the whole screen (pinch, drag, double tap), with the note and the date under it. *Details* opens the card: coordinates, altitude, accuracy, heading, and *Go*, *On map*, *Edit note*, *GPX*, *Share photo*, *Delete*. A place without a photo opens the card directly. *Go* works as for the tent and the car, below. *Delete* also deletes its photo everywhere: the copy, the thumbnail, the one in *Clips* and the one in the phone gallery (there Android or iOS asks once more). Places from builds 19 and 20 did not keep the name of the photo in *Clips*; it is found by size and time, before anything is deleted.
- **GPX**: one place, all of them, or, together with a track, those within 200 m of it, as `<wpt>` with the note in `<name>` / `<desc>`. Importing places from a GPX is not done.
- Files: `Documents/places/places.json` (and `places.bak.json`, the list before the last change), `photos/`, `thumbs/`. The list keeps only file names, because the iPhone moves the app's folder at every update. `category` exists in the data but nothing sets it yet.
- Code: `src/lib/placesCore.ts` (no phone needed), `src/lib/places.ts`, `PlaceSheets.tsx`, `PlacesLayer.tsx`; the thumbnail is native (`PhotoThumb.kt`, `PhotoThumb.swift`). Checks: `tools/offroad/check_places.mts`, emulator suite `places`.

## Tent and car

*Places* on the Offroad screen: *The tent is here* / *The car is here* saves the place where the phone is now, and it is drawn on the map. *Take me* leads there along your own tracks; if none goes there, it offers the offline navigation or a straight line. Places stay until deleted by hand.

## Trip summary

Opens at *Stop* and from the history, with everything *Trip details* has (speed, acceleration, g-force, car data from OBD, timeline, clips, PDF and other exports). Without a journal covering the whole track (journal off, track under a minute, app closed on the way) it shows the terrain, the figures and GPX. In place of the street map it has:

- **Contour map** with the track coloured by grade, altitude, speed or side tilt; tap for the full map. The contours come from the downloaded Romania file; without it the online map has none and the screen says so.
- **Elevation profile** over distance, coloured by grade. A finger on it moves a marker on the map and shows distance, altitude, grade, speed, tilt and time.
- **Figures:** lowest and highest point, finish vs. start, distance per grade step, distance steeper than 15%, the five biggest climbs, steepest climb and descent, largest roll left / right and pitch up / down with time and place, time per roll step, marked obstacles.
- Grades are computed over about 60 m from GPS altitude, so a short ramp can be steeper than shown. Tilt needs the phone in the mount and the inclinometer set to zero, and only exists while recording.
- The trip PDF has the same section. Its contour image is drawn on the phone (`src/lib/map/snapshot.ts`) and is left out when the Romania file is missing or drawing takes over 8 s.

Code: `src/lib/offroadSummary.ts` (calculations, runs in Node), `src/lib/offroadReport.ts` (texts, PDF), `src/components/offroad/TripSummary.tsx`, `TrailReport.tsx`.

## Clips

Clips and photos are named `OffRoad_…` and are in *Menu → Tracks and clips → Clips*: saved ones with a green border, impact ones with a red border.

## Backtrack

Follows the recorded track in reverse, for the current track or a saved one, **also after *Stop***:

- *Go back along this track* in the summary, both right after *Stop* and later from the history or *Tracks and clips*.
- *Backtrack* on the Offroad screen: when the current track is shorter than 500 m and there are saved ones, it asks which track, nearest first.
- **From anywhere:** it starts where you are, not at the end of the track (`wayHome` in `offroadCore.ts`). On a loop or side road you leave it the way you came. Away from the track, the arrow points to its nearest part. Without a GPS signal yet, the way is chosen at the first position.
- A track that ends where it began: from any place on it, back the way you came; at its start, the whole track in reverse.
- It continues after the app is closed and reopened, for 24 h. *Follow it* leads along the track in the direction it was driven.

 Loops and dead ends you already came back from are skipped, but the way back is always a road you drove. More than 30 m off the track, the arrow points to the nearest part of it and there is one beep. It ends within 20 m of the start.

It does not know one-way streets; a message at the start reminds of them.

### Blue arrow

Drawn over the camera picture (`src/components/offroad/WayArrows.tsx`, shapes in `src/lib/wayShape.ts`): in the compass, and on the full-screen camera.

- **One kind of arrow at a time** (owner's request, 2026-12-26): no small arrows beside the curved one, no second arrow above the straight one, and no arrows lying on the line on the map. Do not bring them back.
- Straight on: the wide blue steps that lie along the road and bend with it (the owner chose this one from a photo), the same in portrait and landscape. If the road is slightly to the side or leaves the picture: one straight arrow that turns towards it like a compass needle.
- It is a 3D body (thickness, bevelled edges, light from the top left) that hovers slowly over its shadow. The road shows through it: the body is drawn at 50% (`GLASS` in `WayArrows.tsx`), only the edges stay sharp. The opacity belongs to the whole picture, not to each face, otherwise the back faces show through. The maths is in `src/lib/wayShape.ts`, drawn as SVG, so nothing depends on 3D support of the phone.
- Before a turn (about 9 s ahead, 40 to 250 m): an upright curved arrow to the left or right, and the distance. A turn is a change of direction of 40° or more over 50 m.
- The way back is to the side or behind: the curved arrow, or a U-turn arrow above 130°. Orange = off the track.
- It floats: it is not attached to the asphalt and the camera is not calibrated. It needs a heading, so nothing is drawn before the first one.
- No road names: a track holds only positions.

**Full-screen camera** (`WayCamera.tsx`): the button in the lower left corner of the compass while the camera is in it, or the camera button on the full map. It has recording, photo, save clip, obstacle, zoom, a small map (tap for the full map) and the same bottom strip as the map. The preview is the one of `CameraScreen`, see *Camera in the compass*.

## Obstacles

Boulder, ditch, water, mud, fallen tree, steep slope, other. Saved at the car's position. One warning per approach (50 to 300 m), only for obstacles ahead when the speed is above 1.5 m/s, from any direction when slower.

## 4x4 recommended 🧪

A message, vibration and soft beep when the road is steeper than a car with one driven axle can climb: *4x4 recommended: 18% climb (10°), earth road*. On a descent it says *for the way back*, because the same slope has to be climbed if the road is a dead end. The message under the compass stays while the slope lasts. *Settings → Offroad → Tell me when 4x4 is recommended*, on by default. Code: `src/lib/offroad4x4.ts`.

**The slope is the road's, not the phone's.** It is the best straight line through the barometer height over the last 40 m driven (at least 30 m), and it must hold for 10 m more. Bumps and braking do not add up to 40 m of climb. If the inclinometer is set to zero and trusted, the car's mean pitch must agree within 8 points, otherwise the app says nothing. A phone without a barometer uses the mean pitch alone, with 3 points of margin; with neither, there is no message. Not judged above 43 km/h or below 3 km/h, with GPS worse than 20 m, or across a stop longer than 15 s (a door or window changes the cabin pressure).

**The limit depends on the surface** under the car, read without signal from the downloaded map of Romania (`src/lib/map/roadAt.ts`: nearest road within 20 m that runs the way the car goes; if two are equally close, the better one):

| Surface (OSM) | Grip | Rolling resistance | Front-wheel drive | Rear-wheel drive |
|---|---|---|---|---|
| Hard: paved, `tracktype` 1 | 0.50 | 0.015 | 26% | 23% |
| Gravel, `tracktype` 2 | 0.40 | 0.02 | 20% | 17% |
| Mixed, `tracktype` 3, track or path without a grade | 0.36 | 0.04 | 16% | 13% |
| Earth, `tracktype` 4 | 0.40 | 0.08 | 15% | 11% |
| Soft earth, `tracktype` 5 | 0.40 | 0.10 | 13% | 9% |
| No map, or no road here | as gravel | | 20% | 17% |

Limit = (share · grip − rolling) / (1 ± 0.2 · grip), with 60% of the weight on the driven axle for front-wheel drive and 45% for rear-wheel drive. The shares and the 0.2 weight shift are ordinary car values chosen by us. Grip is taken from the low, wet end of [FAO, table 16](https://www.fao.org/4/T0099E/T0099e03.htm); rolling resistance from [this table](https://hpwizard.com/tire-friction-coefficient.html) and the FAO one. These are calculations, not a test of the car: mud, snow, tyres and load change them. The drive comes from the car profile (`offroad.vehicle.drive`); unknown counts as front-wheel drive, and a 4x4 gets no message.

Checks: `check_offroad.mts` (simulated drives with noise) and the `slope` emulator suite (simulated barometer, a real piece of the map in `tools/e2e/drum.pmtiles`).

## Themes 🧪

Chosen in *Settings → Screen* or from *Settings* on the main screen; each tile is drawn by the same code as the screen. They change the compass, inclinometers, cards, background, and the panels over the full-screen map and camera. Sheets and menus keep the neutral colours.

| Theme | What it is |
|---|---|
| Overland | the default: slate and coral |
| Avionics | flight deck: green on black, segmented ring, wireframe car |
| Rough & Rugged | painted metal, bolted bezel, hazard stripes |
| Sunlight | light, high contrast, for strong sun |
| Night Vision | dim red only, to keep night sight; the camera picture itself is not tinted |

Drawn after the owner's mock-ups (2026-12-29); they replaced the eleven earlier themes. A saved theme that no longer exists falls back to Overland. With map colours on *Automatic* the map takes the colours of the theme (`PALETTES` in `src/lib/map/style.ts`); day, night and black stay as explicit choices.

- Data in `src/lib/offroadTheme.ts`; `tools/offroad/check_theme.mts` checks the contrast of every pair in CI. A new theme = an entry there and a dial in `Rose.tsx`.
- Only fonts already on the phone, so nothing loads at start.
- Backgrounds never cross the camera hole in the compass.

## Your car 🧪

*Settings → Offroad → Your car*, or the car button or a tap on the gauges: pick the make, then the model (183 models of 35 makes, plus 8 general shapes), or search both. A model that isn't listed can be typed by hand and gets the closest shape (`offroad.vehicle.name`). Then colour and drive (front, rear, 4x4). The chosen car is drawn on both gauges, from the rear and from the side. It is a drawing, not a photo, with no brand logos. The outline comes from the model's dimensions (`src/lib/offroadCar.ts`); 55 models, mostly the ones seen off-road and the Dacias, also have their own traits in `LOOKS` (`src/lib/carArt.ts`): windscreen angle, hood, window line, lamps, wheel arches, roof rails. The other 128 use the general shape of their body type at their own dimensions, so two hatchbacks look much alike. To make a model look like itself, add its row to `LOOKS`. The chooser is `src/components/offroad/CarChoice.tsx`; `tools/offroad/check_car.mts` checks that every drawing fits.

## Inclinometer and rollover warning

- Angles of the **car**: pitch and roll measured from the position saved with *Set to zero*, on level ground with the phone in its mount. The level screen (the camera's `HorizonLevel`) opens by itself when the app opens with the car stopped, and closes when you drive off; the orange message and the *Set to zero* button open it again. The forward axis is the one learned from GPS (see [telemetry.md](telemetry.md)); without it, forward is where the rear camera points. No warning before the zero is set.
- Alerts work only with the phone in the mount. Both start at the same angle, chosen in the Offroad settings from 15° to 45° for roll (default 30°) and for pitch (default 35°), after it was held for 0.4 s: the **red screen** (`TiltFlash.tsx`, on by default, one slow pulse per second over any screen, no blinking with the phone's *reduce motion*) and the **alarm sound** (`offroad.tiltSound`, off by default, repeated every 4 s, at most 5 times). From 70% of the angle only the colours change, with no sound. The app does not know the car's real rollover angle.
- Zeros are kept per phone position, so portrait and landscape are each set once. A saved zero is used only when the phone sits within 12° of it, and dropped beyond 65°. Without a matching zero there are no angles and no warning, only the orange message.
- After the start, or after the phone was taken out or turned, the warning waits until the phone rests for 3 s where it was zeroed, you set the zero again, or the car drives above 9 km/h for 3 s. A phone held in the hand is not a tilted car (`TiltGuard`).
- A phone moved in its mount is not a tilted car either: a turn of more than 25° in 0.4 s drops the zero (put back in the same place within 5 s, it continues), and so does a mean roll above 12° or pitch above 20° over 20 s of driving above 14 km/h. The screen then asks for a new zero instead of sounding the alarm. A mount shifted slowly by hand while standing is not detected until the car drives.
- The button under the gauges turns the sound on and off. The one on the warning silences the sound and the red screen until the car is back under the limit; for good they are turned off in the settings.
- *Alerts off* silences the sounds; messages and vibration stay.

Checks: `node --experimental-strip-types tools/offroad/check_offroad.mts` and `node --experimental-transform-types tools/offroad/check_state.mts` (stop, restart, next morning), and the `camp` emulator suite.
