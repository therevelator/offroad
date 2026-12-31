# Build and install

> **Separated on 2026-12-29** from IronGate Drive (`therevelator/dashcam`, commit `ea17877`): this page is about IronGate Overland. [What went where](../README.md#separation-dashcam--overland).

## Stack

Expo SDK 58, React Native 0.88, [VisionCamera 5](https://github.com/mrousavy/react-native-vision-camera) (Nitro API), TypeScript. Navigation with plain state (no Expo Router, despite what `AGENTS.md` says). Native code in the local Expo module `modules/dashcam-storage` (Kotlin + Swift).

There are no `android/` and `ios/` folders in the repo: they are generated with `npx expo prebuild` (CNG).

## Local build

```bash
npm ci                 # also applies patches/ (patch-package)
npx expo run:android   # or run:ios, with a device connected
npx tsc --noEmit       # typecheck
npm run check:i18n     # untranslated Romanian text
```

## CI (`.github/workflows/build.yml`)

On every push to `main`:

| Job | Output |
|---|---|
| `typecheck` | TypeScript + i18n check (warning only) |
| `android` | `IronGateOverland.apk`: release, installs directly; signed with the Expo debug key, or with your own key if the secrets below exist |
| `android`, also | `IronGateOverland-play.aab` for Google Play, only as an artifact of the run; see [play-store.md](play-store.md). The version code is the run number (`app.config.js`) |
| `ios` | `IronGateOverland-unsigned.ipa` |
| `release` | GitHub release `build-N` with the APK and IPA |

**Own signing key.** The debug key is public, so anyone can sign an update of the app. With the repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`, the job signs the APK again with that key. Create it once with `keytool -genkeypair -v -keystore release.jks -alias app -keyalg RSA -keysize 4096 -validity 10000`, keep a copy outside GitHub, never in the repository. Android refuses an update signed with another key: the old version has to be uninstalled first, which **deletes its clips and settings**. So do it before giving the app to other people. Never run on CI yet.

Concurrency cancels an older run on the same branch, so a manual run gets cancelled by a later push. Wait for the push run instead.

## Install

- **Android**: download `IronGateOverland.apk` from the [latest release](https://github.com/therevelator/offroad/releases/latest) and install (allow unknown sources). Android 7.0+.
- **iPhone**: install `IronGateOverland-unsigned.ipa` with Sideloadly or AltStore using your Apple ID. With a free Apple ID it expires after 7 days.

## Data files

The app downloads big files at runtime, nothing big is inside the APK. The topo map (`topo-ro-v1`) is built and released here, by the *Harta topo* workflow. The others are public releases of `therevelator/dashcam`, built there; this repository only reads them:

| Release | Used for |
|---|---|
| `topo-ro-v1` (this repository) | topo map of Romania; while it is missing, the older map below |
| map and relief files (`src/lib/map/offline.ts`) | offline map of Romania, other areas, 3D relief |
| `nav-ro-v1` | offline navigation |
| `plates-model-v*` | plate blur at export |

If that repository is ever renamed or made private, these downloads stop: move the releases first.

## Patches

`patches/` (applied on `npm ci`): VisionCamera (preview rotation, recorder errors, iOS file path for the persistent recorder, HardwareBuffer fallback on Android < 8, iOS preview orientation) and react-native-fast-tflite (safe load on Android 7). Running `npx patch-package` again regenerates the patch from local `node_modules` and can lose old hunks; edit the diffs by hand.

## Translations

Gettext style: the key is the **Romanian** text, `src/i18n/en.ts` maps it to English; a missing key stays Romanian. Keep every entry inside the single `en` object: from 2026-12-19 a second one at the end of the file was never read, and about 330 texts showed in Romanian. Use `t('…')` in components (`useLang()`), `N_()` for module-level tables. Every new text in UI, alerts, Telegram or PDF goes through `t()` and gets an entry in `en.ts`. Native errors use `L.tr("ro", "en")`. Saved data (journal, labels, mode names) stays Romanian and is translated on display. Reasons starting with *Parcare* / *Impact* are parsed; in English they must start with *Parking* / *Impact*.

## Android 7 check

LiteRT needs API 26. Before adding a native library, check the APK: `readelf -V --wide lib/arm64-v8a/*.so | grep LIBC_[O-Z]`; any hit breaks Android 7.

**HTTPS certificates.** Old Android versions get no new root certificates. Android 7.0 lacks ISRG Root X1 (Let's Encrypt), so GitHub downloads (maps, sign models), irongate.ie and the Live tunnels failed with "Trust anchor for certification path not found". The app brings the missing public roots, for every HTTPS request, in `modules/dashcam-storage/android/src/main/res/raw/dashcam_roots.crt`, used by `res/xml/dashcam_network.xml` up to Android 13; from 14 on, the system updates its own. They are added to the system ones and nothing is skipped in the check; certificates installed by the user are still not trusted. Only in release builds, because in debug it would block Metro.

`tools/tls/check.sh` (workflow *Certificate HTTPS*) checks each server against the real Android 7.0 store, with and without our roots: **add every new server to its list**. The emulator suite `tls` downloads the map on Android 9 with its certificates replaced by those of Android 7.0.

## Status legend

- ✅ Used on a phone
- 🧪 Not yet confirmed on a phone
- 🚧 Work in progress

## Known limitations

- iOS never allows the camera in the background; Android does.
- Android: segments overlap by 1 s 🧪; if the phone was turned since the recording began, that one joint can lose a few frames.
- Changing orientation during recording on iPhone may rotate the buffers of the current segment.
