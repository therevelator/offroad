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
| Recording | *Recording* (quality, resolution, clip length, storage, battery; *Advanced*: codec, 30 / 60 fps, bitrate by hand, clearer at night), *Impact and saving*, *Export and privacy* |
| Offroad | *Offroad* (phone place, warnings, values on screen, map, car), *Navigation*, *Track journal* |
| Connections | *OBD-II*, *OBD screen*, *Telegram*, *Live* |
| App | *Screen* (theme, orientation), *System* (language, units, downloads, heat, cameras), *Recording: advanced*, *System status*, *Send the log* |

The search field finds rows from every page.

## Recording

- Loop recording in segments (`OffRoad_…mp4`), oldest deleted over the size limit or under the minimum free space. Saved and Impact clips are never deleted by the app.
- Runs only on a track, with the phone in the mount. It stops after 10 minutes of standing and starts again when the car drives off.
- A real hit from the front, back or side saves the clip to Impact. Potholes and bumps do not.
- A recorder that writes nothing is restarted, with growing pauses, and never given up. Gaps are named in the track's timeline.
- Heat protection, by battery temperature: nothing below 45 °C (the first step can only be raised, to 47 or 50). At the first step an error message and a switch to 1080p, back to the chosen resolution after cooling; a clean stop at the emergency step, restart after cooling down.
- Android goes on with the screen off or another app in front (foreground service). On iPhone video needs the app on screen; the track goes on.
- With the camera off (map or sensor dashboard in its place) the track is recorded without video.

## Quality, codec and bitrate

The same code as in IronGate Drive.

- **Quality** 🧪 (`videoQuality`, *Settings → Recording*): Low / Medium / High, the same at any resolution, 3 levels instead of the old five. **Advanced** on the same page: codec (`videoCodec`: H.265 by default, H.264, and AV1 only where the chip encodes it), 30 or 60 fps (`videoFps`), bitrate set by hand (`videoMbps`, 0 = by quality). Everything is decided in `src/lib/videoCodec.ts`, checked by `tools/storage/check_codec.mts`.
- **Bitrate at 4K** (decimal MB and GB, with sound, calculated):

  | 4K | Quality | H.265 Mbps | MB per 3 min | GB per hour | H.264 Mbps | MB per 3 min | GB per hour |
  |---|---|---|---|---|---|---|---|
  | 30 fps | Low | 8 | 181 | 3.6 | 13.6 | 307 | 6.1 |
  | | Medium (default) | 10 | 226 | 4.5 | 17 | 384 | 7.7 |
  | | High | 12 | 271 | 5.4 | 20.4 | 460 | 9.2 |
  | 60 fps | Low | 14 | 316 | 6.3 | 23.8 | 537 | 10.7 |
  | | Medium | 17 | 384 | 7.7 | 28.9 | 652 | 13.0 |
  | | High | 20 | 451 | 9.0 | 34 | 766 | 15.3 |

  30 days with an hour of driving a day at 4K30 H.265: 109 / 136 / 163 GB. H.264 gets 1.7 times the H.265 bitrate for about the same picture, AV1 0.75. Other resolutions scale with pixels to the power of 0.75: at 1080p30 H.265 2.8 / 3.5 / 4.2 Mbps. Rear + Front adds the second camera. *Storage limit* goes up to 256 / 512 / 1024 GB where they fit, and its hint says how many hours fit and what 30 days need.
- **What the phone can do** (`planVideo`): `VideoEncoders.kt` reads `MediaCodecList` for hardware encoders only (below Android 10, where the system does not say, `OMX.google.*` and other software names are excluded) and tests each size at 30 and at 60 fps. Order: chosen codec, H.265, H.264 at the same size and frame rate; then the same at 30 fps; then the largest smaller resolution. If the list is empty, no codec is asked for and the phone picks it, at 30 fps.
- **If the camera does not start with the codec**, or the recorder stays stuck twice, the next codec in the order is used, with a message. After 10 s of good recording the failed one is remembered (`codecsBroken`); picking a codec in Settings tries again. On iPhone a refused codec or bitrate falls back inside the recorder.
- **60 fps** stays at 30 with Rear + Front, on a hot phone, on Android 9 and older above 1080p, and on cameras that do not offer it. On Android the frame rate is a request: CameraX takes the closest range the camera supports with all the outputs in use.
- **Clearer at night** 🧪 (`videoNightBoost`, on by default, under *Advanced*): clips that start while Night mode is on or the sun is more than 3° below the horizon get 50% more bitrate (`NIGHT_FACTOR`), so 4K30 H.265 is 12 / 15 / 18 Mbps and takes 50% more space for those hours. The front camera and a bitrate set by hand are not changed. The bitrate goes with each clip (`targetBitRate` in `RecorderSettings`, VisionCamera patch), so the recording does not stop: on iPhone every clip has its own writer; on Android `LoopRecording.kt` sends `PARAMETER_KEY_VIDEO_BITRATE` to the running encoder. CameraX has no call for that, so the encoder is reached by reflection (`Recorder.mVideoEncoder`, `EncoderImpl.mMediaCodec`); if that fails, the day bitrate stays.
- **Encoder parameters.** Bitrate is variable (VBR) around the target: `AVVideoAverageBitRateKey` on iPhone, `setTargetVideoEncodingBitRate` on Android, where CameraX leaves the mode to the phone and has no option for it. A key frame every second on Android, fixed inside CameraX (and `LoopRecording.kt` relies on it); at most every 2 seconds on iPhone. Sound: AAC mono 64 kbps, or none (*Record sound*).
- **After a crash or power loss** the Android file stays playable up to the last fragment. On iPhone the clip being written is lost, because the MP4 index is written at the end; finished clips are safe.
- **Plates.** Motion blur comes from the exposure time, not from the bitrate, so no codec setting removes it; 60 fps limits the exposure to 1/60 s, which gives sharper frames in motion but darker ones at night. Blocks (macroblocking) come from too few bits: at night sensor noise uses them up, so High is the safer choice there.
- The debug log (tag `codec`) says what was asked for, what the chip can do and, after the first clip, what was written: codec, size, measured fps and Mbps.
- Android goes through `Recorder.Builder.setVideoMimeType`, iPhone through the writer settings, both from the `videoMimeType` option added in the VisionCamera patch. The container is MP4 for all.

## Home screen widget and shortcuts

*Start / stop* and *Save clip*. Links: `overland://action/<toggle|start|stop|save>`.
