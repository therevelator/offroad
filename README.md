# IronGate Overland

Offroad companion for Android 7+ and iPhone, in English and Romanian: a large compass with the track in the middle, an inclinometer with rollover warning, the way back on your own track, offline maps in 2D and 3D, offline navigation, and a camera that records the track.

| Feature | |
|---|---|
| Tracks | Recorded with the screen off too; summary with contour map, climbs, tilt; GPX in and out |
| Backtrack | Back along any saved track, from any point near it, with arrows over the camera picture |
| Inclinometer | Roll and pitch of the car, red screen and alarm over your own angle, *4x4 recommended* |
| Map | Romania offline, forest road grades, contour lines every 10 m, 3D relief; online elsewhere |
| Saved places | A note and a photo, pinned on the 2D and 3D map; taking a photo saves the place by itself; GPX out |
| Navigation | Places, addresses and marked trails, by car and on foot, without internet (Romania) |
| Camera | Loop recording, saved and impact clips, photos, peaks named over the picture |
| Connections | OBD-II values, Telegram alerts, Live page |

**Download:** [latest release](https://github.com/therevelator/offroad/releases/latest): `IronGateOverland.apk` for Android, `IronGateOverland-unsigned.ipa` for iPhone (Sideloadly or AltStore).

The app does not know the car's real rollover angle, and a road on the map can be closed or washed out. Judge the terrain yourself.

Documentation: [docs/](docs/README.md). For whoever works on the code: [Handoff.md](Handoff.md).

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
- **Still shared:** the map, navigation and blur files are published as releases of `therevelator/dashcam` and both apps download them from there.
- **Offroad tracks recorded in builds up to 158** stay on the phone, but the DashCam no longer shows them from build 159 on. Export them as GPX before updating, then import them in Overland.

## Pe scurt, în română

Aplicație de offroad pentru Android și iPhone: busolă mare cu traseul în mijloc, înclinometru cu alertă de răsturnare, drumul înapoi pe traseul tău, hartă 2D și 3D și navigație fără internet, plus camera care filmează traseul. *Traseu* pornește, *Stop* încheie și arată rezumatul. S-a despărțit de IronGate Drive (dashcam) pe 29 decembrie 2026 și se pot instala amândouă.

© 2026 IronGate Software LTD. Proprietary, see [LICENSE](LICENSE).
