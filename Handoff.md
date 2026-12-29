# Handoff

Read this first, whichever AI you are. Feature details live in [docs/](docs/README.md).

**Last updated:** 2026-12-29. Prepared for Google Play.

## Separation: DashCam / Overland

**On 2026-12-29 one app became two.** Until then everything was IronGate Drive, in `therevelator/dashcam`.

| | IronGate Drive (DashCam) | IronGate Overland |
|---|---|---|
| Repository | [therevelator/dashcam](https://github.com/therevelator/dashcam) | [therevelator/offroad](https://github.com/therevelator/offroad) |
| Moment of the split | [`ea17877`](https://github.com/therevelator/dashcam/commit/ea17877), the last version with both, 07:49 UTC | [`70fab52`](https://github.com/therevelator/offroad/commit/70fab52), the first commit, 12:38 UTC, made from `ea17877` |
| After it | Offroad removed in [`fa39e68`](https://github.com/therevelator/dashcam/commit/fa39e68), first build without it: 159 | builds and versions counted from 1 |
| What it has | camera, impact and saved clips, Parking, speed limits and signs, trips with reports, driver score, themes, 2D / 3D map in the theme, navigation, OBD-II, Telegram, Live | tracks with GPX, way back, large compass, inclinometer, obstacles, peaks, your car, contour map, navigation, camera that records the track, OBD-II, Telegram, Live |
| What it does not have | tracks, way back, inclinometer, obstacles, peaks, your car | Parking, signs, speed limits, trips by road, driver score, themes |

- **Before the split the history is shared**, and it is kept only in `therevelator/dashcam`: Overland starts with a single commit. For why something in Overland is the way it is, look there, up to `ea17877`.
- **Copy of everything at that moment:** [`backup/dashcam-2026-12-29-ea17877.zip`](https://github.com/therevelator/dashcam/tree/main/backup), committed at 12:19 UTC. Do not delete it.
- **From here on the code goes separate ways.** A fix in a shared part (map, navigation, storage, native modules) has to be carried to the other repository by hand.
- **Still shared:** the map, navigation and blur files are published as releases of `therevelator/dashcam` and both apps download them from there.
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
- No GoPro, no Google Drive, no plate reading (plates are only blurred).
- Useful settings must not be hidden.
- The cars must look like the real model ("a Duster has to look like a Duster"), without brand logos.

## Current state

- Removed from the dashcam code: Parking, traffic signs, speed limits, Monitoring, driver score screens, trips by road, HUD themes, Auto-record, phone roles.
- Big files (maps, navigation, blur model) are downloaded from the public releases of `therevelator/dashcam`, see [docs/build.md](docs/build.md#data-files).
- The app id and the icons were chosen by the AI; the id cannot change after a store release without becoming another app.
- *Settings → privacy policy* opens `irongate.ie/offroad/privacy-policy` (or `/offroad/ro/…`). The page is in `therevelator/irongate-website`, PR 37 on top of PR 36: **publish it before a build with this link**.
- **Google Play**: CI also builds an AAB, signed when the `PLAY_UPLOAD_*` secrets exist; the version code is the run number. Permissions, forms, texts and the owner's steps: [docs/play-store.md](docs/play-store.md). A permission in `blockedPermissions` (`app.json`) must not come back.
- Saving to the gallery asks for nothing from Android 11 on. Opening by itself on the charger (`AutoOpen.kt`, from the dashcam, not used by anything here) was removed.
- Car drawings: `src/lib/carArt.ts`. 55 models have their own traits, 128 use the general shape of their body type ([docs/offroad.md](docs/offroad.md#your-car-)).

## Not tested on a phone

Everything in this app. Typecheck and the Node checks pass. First emulator run (2026-12-29, build 1 code): `ride`, `mount`, `camp`, `way`, `slope` and `sights` without problems; the failures in `nav` and `tls` came from the test steps, corrected in build 3. A green job does not mean the test passed: read `N probleme` at the end of its log.

## Open items

- Google Play: the account (organization, so a D-U-N-S number and no 12-person test), the upload key, the videos for the foreground services and the forms are the owner's; the list is in [docs/play-store.md](docs/play-store.md#what-only-the-owner-can-do). The Play version does not install over the GitHub APK.
- Live on the same Wi-Fi is plain HTTP, so the Data safety form has to say that not everything is encrypted in transit.
- Own signing key, before giving the APK to other people ([docs/build.md](docs/build.md)): changing it later deletes the user's clips.
- Tracks recorded in IronGate Drive do not appear here by themselves; each can be exported there as GPX and imported in *Tracks*.
- `docs/` pages other than `app.md` and `offroad.md` still mention dashcam features.

## Recent pushes

| Date | Commit | What |
|---|---|---|
| 2026-12-29 | Google Play | AAB in CI, version code from the run number, unused permissions removed, own privacy policy, `docs/play-store.md` |
| 2026-12-29 | build 3 | No automatic rotation: *Portrait*, *Landscape* or *Landscape flipped*, chosen by the user. Emulator steps corrected |
| 2026-12-29 | build 2 | Cars on the gauges and in the chooser redrawn: `src/lib/carArt.ts` replaces the six stretched outlines |
| 2026-12-29 | docs only | The separation from the DashCam marked in README, here and on every page of `docs/` |
| 2026-12-29 | `70fab52` | The app, split from IronGate Drive, with new icons |
