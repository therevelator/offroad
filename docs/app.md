# The app: screens, menu, recording

> **Separated on 2026-12-29** from IronGate Drive (`therevelator/dashcam`, commit `ea17877`): this page is about IronGate Overland. [What went where](../README.md#separation-dashcam--overland).

Status: the code comes from IronGate Drive, where parts of it ran on a phone; **nothing in this separate app was confirmed on a phone yet**.

## First start 🧪

Language, then four steps (`SetupScreen.tsx`): permissions, what could stop the recording (battery optimization, GPS, space), sound and storage, a 10-second test clip. It continues where it was left. Quality, loop size and minimum battery are chosen from the free space.

## Main screen

`OffroadScreen.tsx`, described in [offroad.md](offroad.md). *Track* starts, *Stop* ends and opens the summary. *Menu* is at the top left. The phone's back button closes what is open, then asks about the track; with no track it leaves the app.

## Menu (`SettingsScreen.tsx`)

| Zone | Pages |
|---|---|
| Recordings | *Tracks and clips*: tracks with summary, GPX and backtrack; clips with lock, share, evidence pack |
| Recording | *Recording* (quality, clip length, storage, battery), *Impact and saving*, *Export and privacy* |
| Offroad | *Offroad* (phone place, warnings, values on screen, map, car), *Navigation*, *Track journal* |
| Connections | *OBD-II*, *OBD screen*, *Telegram*, *Live* |
| App | *Screen* (theme, orientation), *System* (language, units, downloads, heat, cameras), *Recording: advanced*, *System status*, *Send the log* |

The search field finds rows from every page.

## Recording

- Loop recording in segments (`OffRoad_…mp4`), oldest deleted over the size limit or under the minimum free space. Saved and Impact clips are never deleted by the app.
- Runs only on a track, with the phone in the mount. It stops after 10 minutes of standing and starts again when the car drives off.
- A real hit from the front, back or side saves the clip to Impact. Potholes and bumps do not.
- A recorder that writes nothing is restarted, with growing pauses, and never given up. Gaps are named in the track's timeline.
- Codec 🧪: HEVC (H.265) wherever the phone has a hardware encoder for the chosen size, AV1 only if picked by hand and only with a hardware encoder (Android 14+), otherwise whatever the phone picks, as before. A codec that does not start is dropped by itself and remembered (`codecBad`) until the user picks again. Rules and bit rates: `src/lib/codec.ts`, check: `tools/storage/check_codec.mts`.
- Space for 4K at 30 fps, HEVC with sound: *Economic* 8 Mbps ≈ 3.4 GB an hour, *Standard* 15 Mbps ≈ 6.2 GB, *High* 23 Mbps ≈ 9.5 GB. 30 days of one hour a day is about 103, 185 or 286 GB. *Storage limit* goes up to 512 GB when the phone has the room, and says how many minutes a day fit in 30 days.
- Heat protection: 1080p when warm, a clean stop at the emergency step, restart after cooling down.
- Android goes on with the screen off or another app in front (foreground service). On iPhone video needs the app on screen; the track goes on.
- With the camera off (map or sensor dashboard in its place) the track is recorded without video.

## Home screen widget and shortcuts

*Start / stop* and *Save clip*. Links: `overland://action/<toggle|start|stop|save>`.
