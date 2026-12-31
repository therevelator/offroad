# Google Play 🚧

What the release needs, what is done, and the texts to paste in Play Console. Requirements checked on 2026-12-29, texts and pictures brought to build 32; Google changes them, so read the linked page before you answer a form.

## State

| | |
|---|---|
| App id | `ie.irongate.overland`. Permanent after the first upload |
| Format | AAB, from the `android` job of `build.yml`, artifact `IronGateOverland-play` |
| Version code | the number of the CI run (`app.config.js`), so every run can be uploaded once. A re-run of the same run keeps the number and Play refuses it |
| Target | API 36, [required for new apps since 2026-08-31](https://support.google.com/googleplay/android-developer/answer/11926878) |
| Processors | arm64 only, like the APK. Phones with a 32-bit system do not see the app |
| Checks | `tools/play/check_aab.sh` stops the build if a removed permission comes back, the target drops, the version code is wrong or a library is not aligned to 16 KB |
| Graphics | icon 512, banner 1024×500, eight phone screenshots and one for tablets, in Romanian and English: project files, `overland/play/` (`gen.js` makes them from the website's pictures). Current screens, with invented data |
| Privacy policy | live: [English](https://irongate.ie/offroad/privacy-policy), [Romanian](https://irongate.ie/offroad/ro/privacy-policy) |

## What only the owner can do

The Play Console account is already there: an organization account, verified, with another app released from it. The [closed test with 12 people](https://support.google.com/googleplay/android-developer/answer/14151465) is asked only of personal accounts made after 2023-11-13.

1. **Upload key**, once, on your computer. Keep the file and the password somewhere safe outside GitHub:
   ```bash
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
   base64 -i upload.jks | pbcopy     # Mac: the value of the first secret
   ```
   In GitHub, *Settings → Secrets and variables → Actions*, add `PLAY_UPLOAD_KEYSTORE_BASE64`, `PLAY_UPLOAD_KEYSTORE_PASSWORD` and `PLAY_UPLOAD_KEY_ALIAS` (`upload`). The next run gives a signed `IronGateOverland-play.aab`. Without them the file is called `…-NESEMNAT.aab` and Play refuses it. Google keeps the real app key (Play App Signing); a lost upload key can be reset.
2. **Record the videos** for the foreground services, see below.
3. **Create the app** in Play Console, fill the forms with the answers below, upload to *Internal testing* first.

**The version from Play cannot be installed over the APK from GitHub**, because they are signed with different keys. The APK must be uninstalled first, which deletes its clips, tracks and settings: export tracks as GPX and copy the clips before.

## Permissions

| Permission | Why |
|---|---|
| Camera, microphone, location | the recording and the track. Location only *while in use*: no `ACCESS_BACKGROUND_LOCATION`, the track is started by the user and has a notification |
| `FOREGROUND_SERVICE_*`, `POST_NOTIFICATIONS`, `WAKE_LOCK` | the track, the recording and Live with the screen off |
| Bluetooth | the OBD-II adapter |
| Storage | only up to Android 12 in the manifest, asked only up to Android 10 |

Removed on purpose (`blockedPermissions` in `app.json`): `READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO` ([only for apps whose core is the gallery](https://support.google.com/googleplay/android-developer/answer/14115180); saving to the gallery needs none from Android 11 on), `SYSTEM_ALERT_WINDOW` and `RECEIVE_BOOT_COMPLETED` (opening by itself on the charger, a dashcam feature nothing here used), `WRITE_SETTINGS`, `ACTIVITY_RECOGNITION` and `READ_PHONE_STATE` (came with libraries, used by nothing), `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` ([restricted by Play](https://developer.android.com/training/monitoring-device-state/doze-standby); *System status* opens the phone's list instead).

## Foreground service declarations

*App content → Foreground service permissions.* [Each type needs](https://support.google.com/googleplay/android-developer/answer/13392821) a description, what happens if it is interrupted, and a link to a video (YouTube, unlisted) that shows the user starting it. One phone screen recording per row, 20 to 40 s, with the notification visible at the end.

| Type | Use case | Description to paste | If interrupted | Video |
|---|---|---|---|---|
| Location | Background location updates: ride tracking | The user presses Track to record the route of an off-road drive and to be led back along it. Tracking continues with the screen off or another app open until the user presses Stop. A notification is shown the whole time. | The track has gaps and the way back can no longer be followed, in places without phone signal. | Open the app, press *Track*, show the route growing, press Home, pull down the notification, return, press *Stop* |
| Camera | Other: recording video of the drive | While a track started by the user is on, the camera records the road, as a dashcam does. Recording continues when the user opens another app, for example a phone call or music. | The video of the drive stops and an impact is not recorded. | Press *Track* with the phone in the mount, show the red recording mark, open another app, show the notification, return and open the clip |
| Microphone | Background audio access: voice recording | If the user turned sound on, the video of the drive is recorded with sound, also with another app open. It is off by default. | The clip has no sound. | Turn on the microphone button, press *Track*, open another app, return, play the clip with sound |
| Data sync | Network upload | The user turns on Live to let someone they choose watch the drive in a browser. The service keeps the connection open and sends position, speed and pictures while Live is on. | The viewer loses the connection to the car. | *Settings → Live*, turn it on, choose who can watch, open the link on another device, show the notification, turn it off |

## Data safety form

*Collected* means [sent off the phone](https://support.google.com/googleplay/android-developer/answer/10787469), also when it goes to someone else than us. The careful answers:

| Question | Answer |
|---|---|
| Collects or shares user data | Yes |
| All data encrypted in transit | **No**: the Live page on the same Wi-Fi is plain HTTP. Everything else is encrypted |
| Can users ask for deletion | Yes, by e-mail to contact@irongate.ie (only e-mails and logs they sent us) |

| Data | Collected | Shared | Optional | Purpose | Why |
|---|---|---|---|---|---|
| Precise and approximate location | Yes | Yes | No | App functionality | coordinates go to the phone's address service, map tiles show the area; Telegram and Live if set up |
| Photos, videos | Yes | No (sent by the user's own action) | Yes | App functionality | Telegram, Live |
| Voice or sound recordings | Yes | No (as above) | Yes | App functionality | sound of a clip sent to Telegram |
| Diagnostics | Yes | No | Yes | Analytics | [Google ML Kit](https://developers.google.com/ml-kit/android-data-disclosure), when plates are hidden; a log the user mails to us |
| Device or other IDs | Yes | No | Yes | Analytics | installation identifier of ML Kit |

Everything else: not collected. No account, no ads, no advertising identifier.

## The other forms

- **App access:** everything works without an account. Say that the OBD-II adapter and the Telegram bot are optional.
- **Ads:** no. **News, health, financial, government:** no.
- **Target audience:** 18 and over.
- **Content rating:** utility; no violence, sex, drugs or gambling. *Shares the user's location with others*: yes, through Live and Telegram, only when the user turns them on.
- **Category:** Maps & Navigation. **Contact:** contact@irongate.ie, https://irongate.ie/offroad.
- **Privacy policy:** https://irongate.ie/offroad/privacy-policy

**To do on the website:** the policy still says that Android asks for photos at the first setup and for *no battery restrictions*. From this version Android 11+ asks for neither. It promises more than the app takes, so it does not block the release.

## Store text

Name (both): `IronGate Overland: offroad`

### English

Short:
```
Record your offroad track, find the way back without signal, watch the tilt.
```
Full:
```
IronGate Overland is an offroad app for the phone in your car. It records where you drove and leads you back along the same track, also where there is no phone signal.

THE WAY BACK
• Press Track and drive. The route is recorded with the screen off too.
• Go back along any saved track, from wherever you are near it.
• A blue arrow over the camera picture shows where the track goes.
• Mark boulders, ditches or water and get a warning when you come near them again.

ROLL AND PITCH
• See how far the car leans, on a drawing of your own car.
• Choose the angle. Past it, the screen turns red and, if you want, an alarm sounds.

TOPO MAP WITHOUT INTERNET
• Topographic map of Romania on the phone: contour lines every 10 m, forest road grades, difficult paths, barriers, 3D relief.
• Offline search and navigation in Romania. Elsewhere the map needs internet, or an area you saved before.

YOUR PLACES
• Save a spring, a camp spot or a viewpoint with a note and a photo. It shows on the map and the app leads you back there.

CAMERA
• Films the track in a loop, up to 4K, and keeps the clips you save and the ones with an impact.
• H.265 where the phone's chip can do it, for smaller files: about 4.5 GB for an hour of 4K at medium quality.
• Names the peaks over the camera picture.

AFTER THE DRIVE
• Altitude, grades, climbs, tilt and speed for the whole track. GPX in and out, PDF report.

ALSO
• Five themes, among them one for strong sunlight and one for the night.
• Engine values from an OBD-II Bluetooth adapter.
• Live page and Telegram messages, for the people you choose. Both are off until you turn them on.
• English and Romanian. No account and no ads. Your tracks and videos stay on your phone.

The app does not know your car's real rollover angle, and a road on the map can be closed or washed out. Judge the terrain yourself, and do not use the phone in your hand while driving.
```

### Română

Short:
```
Înregistrează traseul offroad, te duce înapoi fără semnal, arată înclinarea.
```
Full:
```
IronGate Overland e o aplicație offroad pentru telefonul din mașină. Înregistrează pe unde ai mers și te duce înapoi pe același traseu, și acolo unde nu ai semnal.

DRUMUL ÎNAPOI
• Apeși Traseu și mergi. Drumul se înregistrează și cu ecranul stins.
• Te întorci pe orice traseu salvat, de oriunde de lângă el.
• O săgeată albastră peste imaginea camerei arată încotro merge traseul.
• Marchezi bolovani, șanțuri sau ape și ești avertizat când te apropii iar de ele.

RULIU ȘI TANGAJ
• Vezi cât se înclină mașina, pe un desen al mașinii tale.
• Alegi unghiul. Peste el, ecranul se face roșu și, dacă vrei, sună o alarmă.

HARTĂ TOPO FĂRĂ INTERNET
• Harta topografică a României pe telefon: curbe de nivel la 10 m, calitatea drumurilor forestiere, poteci grele, bariere, relief 3D.
• Căutare și navigație fără internet în România. În alte țări harta cere internet sau o zonă salvată dinainte.

LOCURILE TALE
• Salvezi un izvor, un loc de cort sau o priveliște, cu notă și poză. Apare pe hartă, iar aplicația te duce înapoi acolo.

CAMERA
• Filmează traseul în buclă, până la 4K, și păstrează clipurile salvate de tine și pe cele cu impact.
• H.265 dacă poate cipul telefonului, pentru fișiere mai mici: cam 4,5 GB pentru o oră de 4K la calitate medie.
• Scrie numele vârfurilor peste imagine.

DUPĂ TRASEU
• Altitudine, pante, urcări, înclinare și viteză pe tot traseul. Import și export GPX, raport PDF.

ȘI ÎNCĂ
• Cinci teme, printre care una pentru soare puternic și una pentru noapte.
• Valorile motorului, de la un adaptor OBD-II pe Bluetooth.
• Pagină Live și mesaje pe Telegram, pentru cine alegi tu. Amândouă sunt oprite până le pornești.
• În română și engleză. Fără cont și fără reclame. Traseele și filmările rămân pe telefonul tău.

Aplicația nu știe unghiul real la care se răstoarnă mașina ta, iar un drum de pe hartă poate fi închis sau rupt. Judecă tu terenul și nu folosi telefonul în mână cât conduci.
```

## Coming rules

[Google's list](https://developer.android.com/distribute/play-policies): from 2027-01-27 an app that targets API 37 has to explain in Play Console why it needs precise location all the time; from 2027-08-25 the same for the local network (Live on Wi-Fi). Neither applies at API 36. From 2027-02-15 there are limits for memory use, and for apps with more than 10 MB of DEX code that are not optimized (R8 is on here).
