# Overlay, export and sharing

> **Separated on 2026-12-29** from IronGate Drive (`therevelator/dashcam`, commit `ea17877`): this page is about IronGate Overland. [What went where](../README.md#separation-dashcam--overland).

## Clean clips, overlay at export ✅

Saved clips stay clean. The overlay is chosen when you export (**Send** → *With overlay* / without), and the choice is remembered (`settings.overlay`, `exportOverlay`). Optional: burn the overlay right at save time (`stampVideo`, off by default).

Overlay elements (one list for clips and photos, checked in *Settings → Export and privacy* or per export): speed, sign limit (round sign, red background over the limit), signs (stay until the next one; Stop, Yield and keep-right / left signs 12 s, as on screen), position, altitude, grade, heading, g-force, street, OBD values. The limit circle follows the limit that was on screen at each second (stored in every GPS sample of the clip's track, 7th value; older clips rebuild it from the signs). The text is computed in JS per second (`src/lib/overlay.ts`); signs are 1/9 of the frame height at most, never taller than the text box; native code only draws it (Media3 on Android, AVFoundation on iPhone).

## Re-encoding for sharing 🧪

All exports go through one native pipeline (`ShareFormat.kt` / `VideoStamper.kt`): H.264 + AAC, SDR (HDR is tone-mapped), output verified. This fixes the "unsupported format" problem with 4K HEVC/HDR originals.

## Without sound 🧪

*No sound* in the export sheet, or always from *Settings → Export and privacy*. See [privacy.md](privacy.md#sound-and-vin-).

## No plate blur

Removed on 2027-01-01, at the owner's request: clips and photos leave as they were filmed, and so do the Live picture and the Telegram copies. The export sheet and the privacy screen say that plates, faces, voices and places stay visible and that whoever publishes a clip is responsible for it. The detector downloaded by earlier builds is deleted from the phone at the first start. The blur stays in IronGate Drive.

## Clip details (ⓘ)

Distance, speeds (average over the whole duration and moving average), altitude, climb/descent, max grade, max g, time over the limit, signs seen, acceleration chart, route map coloured by speed (OpenStreetMap, dark map).

## Evidence pack

ZIP with the clip(s) (rear + front), a full PDF report (`raport.pdf`), the trip report for the clip's stretch of road (`detalii_calatorie.pdf`), route, `date.csv` (speed / g per second), `semne.csv`.

🧪 Also `manifest.json` (SHA-256 of every file, whether each clip is unchanged since recording), `lant_amprente.jsonl` (hash chain excerpt) and `VERIFICARE.txt`. Details and the verify script: [privacy.md](privacy.md).

## Photo stamp 🧪

Photos have a sidecar `.json` from capture time; at export *With overlay* writes the same elements as on clips (`settings.overlay`, on or off with `overlayPhotos`). Native `PhotoStamp` draws on a copy.

## Screenshots

Double tap = screenshot with everything on screen (Android `PixelCopy`; iPhone draws the camera photo under the UI layers, since the camera layer itself comes out black).

## Sharing

`src/lib/share.ts` → on Android a native share with the app's own FileProvider (works for internal storage and SD), on iPhone `expo-sharing`.
