# Handoff

Read this first, whichever AI you are. Feature details live in [docs/](docs/README.md).

**Last updated:** 2026-12-29. First version of the separate app.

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

- No pause for camp, only *Stop*. The screen does not rotate during a track. Every start sets the phone to *in the mount*.
- One kind of blue arrow at a time.
- No GoPro, no Google Drive, no plate reading (plates are only blurred).
- Useful settings must not be hidden.

## Current state

- Removed from the dashcam code: Parking, traffic signs, speed limits, Monitoring, driver score screens, trips by road, HUD themes, Auto-record, phone roles.
- Big files (maps, navigation, blur model) are downloaded from the public releases of `therevelator/dashcam`, see [docs/build.md](docs/build.md#data-files).
- The app id and the icons were chosen by the AI; the id cannot change after a store release without becoming another app.
- *Settings → privacy policy* opens the dashcam page on irongate.ie until this app has its own.

## Not tested on a phone

Everything in this app. Typecheck and the Node checks pass; the emulator suites (`Emulator Android`, by hand) were rewritten for this app and not run yet.

## Open items

- Own signing key, before giving the APK to other people ([docs/build.md](docs/build.md)): changing it later deletes the user's clips.
- Tracks recorded in IronGate Drive do not appear here by themselves; each can be exported there as GPX and imported in *Tracks*.
- `docs/` pages other than `app.md` and `offroad.md` still mention dashcam features.

## Recent pushes

| Date | Commit | What |
|---|---|---|
| 2026-12-29 | first | The app, split from IronGate Drive, with new icons |
