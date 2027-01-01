# Handoff

Read this first, whichever AI you are. Feature details live in [docs/](docs/README.md).

**Last updated:** 2027-01-01. Prepared for Google Play, on top of the version without plate blur.

## Separation: DashCam / Overland

**On 2026-12-29 one app became two.** Until then everything was IronGate Drive, in `therevelator/dashcam`.

| | IronGate Drive (DashCam) | IronGate Overland |
|---|---|---|
| Repository | [therevelator/dashcam](https://github.com/therevelator/dashcam) | [therevelator/offroad](https://github.com/therevelator/offroad) |
| Moment of the split | [`ea17877`](https://github.com/therevelator/dashcam/commit/ea17877), the last version with both, 07:49 UTC | [`70fab52`](https://github.com/therevelator/offroad/commit/70fab52), the first commit, 12:38 UTC, made from `ea17877` |
| After it | Offroad removed in [`fa39e68`](https://github.com/therevelator/dashcam/commit/fa39e68), first build without it: 159 | builds and versions counted from 1 |
| What it has | camera, impact and saved clips, Parking, speed limits and signs, trips with reports, driver score, themes, 2D / 3D map in the theme, navigation, OBD-II, Telegram, Live | tracks with GPX, way back, large compass, inclinometer, obstacles, peaks, your car, contour map, navigation, camera that records the track, OBD-II, Telegram, Live |
| What it does not have | tracks, way back, inclinometer, obstacles, peaks, your car | Parking, signs, speed limits, trips by road, driver score |

- **Before the split the history is shared**, and it is kept only in `therevelator/dashcam`: Overland starts with a single commit. For why something in Overland is the way it is, look there, up to `ea17877`.
- **Copy of everything at that moment:** [`backup/dashcam-2026-12-29-ea17877.zip`](https://github.com/therevelator/dashcam/tree/main/backup), committed at 12:19 UTC. Do not delete it.
- **From here on the code goes separate ways.** A fix in a shared part (map, navigation, storage, native modules) has to be carried to the other repository by hand.
- **Still shared:** the map and navigation files are published as releases of `therevelator/dashcam` and both apps download them from there.
- **Offroad tracks recorded in builds up to 158** stay on the phone, but the DashCam no longer shows them from build 159 on. Export them as GPX before updating, then import them in Overland.

## Keep this file current

Every push to `main` includes an update of this file, in the same push: the date, [Recent pushes](#recent-pushes) (newest first, last 10), *Current state*, *Not tested on a phone* and *Open items*.

The repository is **public**. Never write keys, tokens, passwords, Live links, e-mail addresses, device identifiers, or signing or account details here.

## Working rules

- **Work on a branch**; push to `main` only when the owner says so. The first version went to `main` at the owner's request.
- **A push to `main` builds the APK and IPA** and publishes a public `build-N` release. `[skip ci]` in the last commit message avoids it.
- **The owner does the phone testing.** Never report a feature as working on a phone unless the owner confirmed it.
- **Reply in Romanian.** Comments and commit messages are Romanian, `docs/` is in English.
- When a feature changes, update its page in `docs/`, and the public page on irongate.ie (another repository).

## What the app is

**IronGate Overland**, split from IronGate Drive (`therevelator/dashcam`, commit `ea17877`) on 2026-12-29: only its Offroad part. App id `ie.irongate.overland`, link scheme `overland://`, so both apps can be installed together. Proprietary license (IronGate Software LTD).

Stack: Expo SDK 58, React Native 0.88, VisionCamera 5, MapLibre, Valhalla, TypeScript; native modules `modules/dashcam-storage` (the name stayed) and `modules/offline-nav`.

| Path | What |
|---|---|
| `App.tsx` | Screens as plain state: `offroad` (home), `settings`, `clips`, `obd`, `status` |
| `src/screens/CameraScreen.tsx` | No controls of its own: camera, recording, sensors, OBD, Telegram, Live, under every screen |
| `src/lib/offroad.ts`, `offroadCore.ts` | Tracks, backtrack, warnings |
| `src/lib/settings.ts` | Settings. Still has fields from the dashcam (parking, signs, speed map); nothing on screen sets them |
| `tools/` | Checks that run in Node, emulator tests in `tools/e2e` |

## Owner's decisions that apply here

- No pause for camp, only *Stop*. The screen never rotates by itself: the user picks portrait or landscape. Every start sets the phone to *in the mount*.
- One kind of blue arrow at a time.
- No GoPro, no Google Drive, no plate reading and, since 2027-01-01, no plate blur either: clips leave as they were filmed.
- Useful settings must not be hidden.
- The cars must look like the real model ("a Duster has to look like a Duster"), without brand logos.

## Current state

- Topo map: own data (`tools/topo-map`, workflow *Harta topo*, release `topo-ro-v1`, published only from `main`); until that release exists the app downloads the older map from the DashCam's release. Style in `src/lib/map/style.ts`. See [docs/offroad-map.md](docs/offroad-map.md).
- Saved places: `src/lib/places.ts`, `placesCore.ts`, `PlaceSheets.tsx`, `PlacesLayer.tsx`, native `photoThumb`. A photo taken in the app becomes a place by default (`offroad.photoPlaces`). See [docs/offroad.md](docs/offroad.md#saved-places-).
- Main screen themes: `src/lib/offroadTheme.ts` (colours, data only), `src/components/offroad/theme.tsx` (hooks, fonts), `Rose.tsx` (dials), `Backdrop.tsx` (backgrounds), `ThemePicker.tsx`. Setting `offroad.theme`, default `slate` (*Overland*); an unknown id falls back to it. Sizes: `src/components/offroad/plan.ts`. Sheets and menus stay neutral on purpose. See [docs/offroad.md](docs/offroad.md#themes-).
- **The codec reaches the recorder through a field we added to a generated bridge** (`videoMimeType` in `VideoOutputOptions`, five files under `nitrogen/generated` in the VisionCamera patch). When upgrading VisionCamera, add it again in all of them. From CameraX 1.8 a codec without a hardware encoder stops the camera from binding.
- **The bitrate changes during recording by reflection** (`applyBitRate` in `LoopRecording.kt`, fields `mVideoEncoder` and `mMediaCodec` of CameraX), and through `targetBitRate`, a field added to the generated bridge of `RecorderSettings`. When upgrading CameraX check the field names; turning on code shrinking needs keep rules for them.
- Removed from the dashcam code: Parking, traffic signs, speed limits, Monitoring, driver score screens, trips by road, HUD themes, Auto-record, phone roles.
- The other big files (relief, navigation, the older map) are downloaded from the public releases of `therevelator/dashcam`, see [docs/build.md](docs/build.md#data-files).
- The app id and the icons were chosen by the AI; the id cannot change after a store release without becoming another app.
- *Settings → privacy policy* opens `irongate.ie/offroad/privacy-policy` (or `/offroad/ro/…`). The page is in `therevelator/irongate-website` and is live.
- **Google Play**: CI also builds an AAB, signed when the `PLAY_UPLOAD_*` secrets exist; the version code is the run number. Permissions, forms, texts and the owner's steps: [docs/play-store.md](docs/play-store.md). A permission in `blockedPermissions` (`app.json`) must not come back.
- Saving to the gallery asks for nothing from Android 11 on. Opening by itself on the charger (`AutoOpen.kt`, from the dashcam, not used by anything here) was removed.
- Car drawings: `src/lib/carArt.ts`. 55 models have their own traits, 128 use the general shape of their body type ([docs/offroad.md](docs/offroad.md#your-car-)).

## Not tested on a phone

Everything in this app. Typecheck and the Node checks pass. First emulator run (2026-12-29, build 1 code): `ride`, `mount`, `camp`, `way`, `slope` and `sights` without problems; the failures in `nav` and `tls` came from the test steps, corrected in build 3. A green job does not mean the test passed: read `N probleme` at the end of its log.

## Open items

- Google Play: the account exists (organization, verified). The upload key is in the secrets and build 38 is signed; the videos are made. The app in Play Console and the forms are the owner's; the list is in [docs/play-store.md](docs/play-store.md#what-only-the-owner-can-do). The Play version does not install over the GitHub APK.
- Live on the same Wi-Fi is plain HTTP, so the Data safety form has to say that not everything is encrypted in transit.
- Own signing key, before giving the APK to other people ([docs/build.md](docs/build.md)): changing it later deletes the user's clips.
- Tracks recorded in IronGate Drive do not appear here by themselves; each can be exported there as GPX and imported in *Tracks*.
- `docs/` pages other than `app.md` and `offroad.md` still mention dashcam features.

## Recent pushes

| Date | Commit | What |
|---|---|---|
| 2027-01-01 | Google Play | AAB in CI, version code from the run number, unused permissions removed, own privacy policy, store texts and screenshots for the current look, `docs/play-store.md` |
| 2027-01-01 | no plate blur | At the owner's request: the blur at export, on Live and on Telegram is gone, with its setting, texts, native code, ML Kit and the downloaded detector. The warning about publishing clips stays, reworded. See [docs/overlay-export.md](docs/overlay-export.md#no-plate-blur) |
| 2026-12-31 | 4x4 message | *4x4 recommended* was hidden by *Set the inclinometer to zero* for anyone who had not set the zero yet; it now comes first. Found by the emulator suite `slope` |
| 2026-12-31 | heat alert | Owner's report: "phone is heating up" at 29 °C. It came from the early warning, which guessed from the pace of warming when the phone would reach 45 °C. Early warning and its setting removed. Nothing below 45 °C battery temperature (the 43 °C choice is gone, a saved 43 becomes 45). At 45 °C recording drops to 1080p, as before, now with an error message; the chosen resolution returns after cooling. On Android without a readable temperature only the system's *emergency* counts. iOS gives no temperature, so there the system state decides. Not tested on a phone |
| 2026-12-31 | smaller 4K recording | Ported from the dashcam repo (`c50b513`), asked for by the owner: quality Low / Medium / High at any resolution; under *Advanced* H.265 (default) / H.264 / AV1, 30 / 60 fps, bitrate by hand and *Clearer at night* (50% more). 4K H.265 is 8 / 10 / 12 Mbps at 30 fps, 14 / 17 / 20 at 60. Automatic fallback to H.264, then 30 fps, then a smaller size. Sound is AAC mono 64 kbps. Storage limit up to 1 TB. The old `videoBitrate` becomes `videoQuality`. Not tested on a phone. See [docs/app.md](docs/app.md#quality-codec-and-bitrate) |
| 2026-12-30 | roll, pitch, g-meter | False roll on a straight road (owner's report: 35°): Android 12+ gave about 5 sensor readings per second instead of 20, single gyro readings of a vibrating holder added up, and the accelerometer could be ignored without limit. Now 100 readings per second, averaged for the gyro (`patches/expo-sensors`), and at most 12 s without the accelerometer. The g-force tile shows the horizontal force (0.5 g braking used to read 0.12). Not tested on a phone. The dashcam repo has the same sensor code and is **not** changed. See [docs/telemetry.md](docs/telemetry.md) |
| 2026-12-30 | delete a place | Deleting a saved place also deletes its photo from *Clips* and from the phone gallery, not only the place's own copy. `deletePhotoEverywhere` in `src/lib/storage.ts` |
| 2026-12-29 | photo of a place | Tapping a saved place that has a photo opens the photo over the whole screen; the numbers and buttons are under *Details*. The note keeps its text while typing fast and, in landscape, stays in the app's panel instead of Android's full-screen editor |
| 2026-12-29 | topo map, places | Contour lines every 10 m, a different line for each track grade, surface, difficult paths, barriers; saved places with a note and a photo, thumbnails on the 2D and 3D map, GPX. Emulator suite `places` |
| 2026-12-29 | messages | On the main screen a message and its button share one row, so *Phone in mount* stays in view more often; **L ⇄ P** colours the side in use; one message at a time over the full map |
