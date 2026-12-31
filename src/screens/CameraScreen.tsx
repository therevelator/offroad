import { useKeepAwake } from 'expo-keep-awake'
import * as Haptics from 'expo-haptics'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native'
import * as Location from 'expo-location'
import { callback } from 'react-native-nitro-modules'
import {
  CommonResolutions,
  CommonDynamicRanges,
  NativePreviewView,
  type PreviewView,
  type Size,
  useCameraDevices,
  useMicrophonePermission,
  usePhotoOutput,
  VisionCamera,
} from 'react-native-vision-camera'
import { type ZoomRange } from '../components/ZoomControl'
import { useAutoNight, useSunDark } from '../hooks/useAutoNight'
import { useHardBrake } from '../hooks/useHardBrake'
import { useDrivingSensors } from '../hooks/useDrivingSensors'
import { useLightExposure } from '../hooks/useLightExposure'
import { useSkyGuard } from '../hooks/useSkyGuard'
import { ROAD_ZONE } from '../lib/exposure'
import { useOrientationSensors } from '../hooks/useOrientationSensors'
import { linkLines, markLiveLinkSent, useLive, useLiveLinkNotice } from '../hooks/useLive'
import type { PublicLink } from '../lib/publicLinks'
import { engineIssues } from '../lib/obd/engineHealth'
import type { GpsFix } from '../hooks/useLocation'
import { addPothole, potholeLevel, POTHOLE_LABELS } from '../lib/potholes'
import {
  endTrip,
  setTripSensorEvents,
  startTrip,
  tripActive,
  tripFilmed,
  tripEvent,
  tripPausedAt,
  tripSample,
  tripSnapshot,
  tripTelegramText,
} from '../lib/trip'
import { probing, setProbeCamera } from '../lib/probe'
import { markIdle, markWorking } from '../lib/lastRun'
import { dropOpenTrip, saveOpenTrip } from '../lib/tripRecovery'
import { useDualPair } from '../hooks/useDualCamera'
import { type EngineConnection, useCameraEngine } from '../hooks/useCameraEngine'
import { useGLog } from '../hooks/useGLog'
import { attitudeGps } from '../lib/attitude'
import { vehicleFrame } from '../lib/telemetry'
import { useImpact } from '../hooks/useImpact'
import { useLocation } from '../hooks/useLocation'
import { useOffroad } from '../hooks/useOffroad'
import { useOffroadCare } from '../hooks/useOffroadCare'
import { currentTrail, loadOffroad } from '../lib/offroad'
import { addPhotoPlace, spotNow } from '../lib/places'
import { debugLog } from '../lib/debugLog'
import { errorText } from '../lib/share'
import { cameraIsOff, setCameraOff, useCameraOff } from '../lib/cameraPower'
import { cameraActions, type LensRect, setCameraLive, useLens } from '../lib/lens'
import { useLoopRecorder } from '../hooks/useLoopRecorder'
import { useThermalGuard } from '../hooks/useThermalGuard'
import { batteryLow, batteryRefuses, useBatteryLow } from '../lib/battery'
import { askStop, cancelStop, stopAsked, stopNow } from '../lib/stopAsk'
import { journalClip, journalDuration, journalEnd, journalEvent, journalStart } from '../lib/journal'
import '../lib/score'
import { beepSequence, softBeep } from '../hooks/useSpeedAlert'
import { setEngineCriticalHandler } from '../lib/obd/engineHealth'
import { DEV_TOOLS, IS_OLD_ANDROID } from '../lib/device'
import { checkPlatesModel } from '../lib/platesModel'
import { getThermal, onQuickAction, setWidgetRecording, takePendingAction } from '../../modules/dashcam-storage/src'
import { Paths } from 'expo-file-system'
import { lastSample, pushSample } from '../lib/track'
import {
  cameraCycle,
  DUAL_KEY,
  listCameraOptions,
  RESOLUTION_PRESETS,
  resolveCameraOption,
  resolveVideoTarget,
  supportedPresets,
} from '../lib/cameras'
import { notify } from '../lib/events'
import { backgroundRuns, CAMERA_IN_BACKGROUND, useBackgroundOn } from '../lib/background'
import { useBackground } from '../hooks/useBackground'
import { clearAlert, hudAlert } from '../lib/hudAlerts'
import { HUD, num } from '../i18n/hud'
import { armCameraBoot, clearCameraBoot, takeRecoveredCamera } from '../lib/cameraBoot'
import { concurrentStreamLimit, dualUnsupportedReason, live, videoEncoders } from '../../modules/dashcam-storage/src'
import { activeMode, getSettings, NIGHT_EXPOSURE, type ScreenSide, updateMode, updateSettings, useSettings } from '../lib/settings'
import { CODEC_NAMES, nightBitRate, planVideo, videoBitRate, type VideoMime } from '../lib/videoCodec'
import { hasBurnedOverlay, overlayAvailable, overlayCopy } from '../lib/stamp'
import { savePhotoMeta } from '../lib/photoMeta'
import { keepFile, noSpace, whenProcessed } from '../lib/storage'
import { telegramReady } from '../lib/telegram'
import { alertAsync, setTelegramLive, startTelegramQueue } from '../lib/telegramQueue'
import { useTelegramWatch } from '../hooks/useTelegramWatch'
import { obdKick, obdRestart, obdStop, obdSummaryLine, setObdAlertHandler } from '../lib/obd/obd'
import { t as tr, useLang, N_ } from '../i18n'

/** „Impact: posibil accident …”, scris de detecția de accident */
const isAccidentReason = (reason: string) => /posibil accident|possible accident/.test(reason)

/**
 * Suprapunerea dintre segmente: următorul pornește cu 1 s înainte să se închidă cel curent. Pe iOS
 * output-ul AVAssetWriter acceptă două recordere în paralel. Pe Android o singură înregistrare CameraX
 * scrie în mai multe fișiere (LoopRecording.kt, patch), iar cel nou începe de la ultimul cadru-cheie.
 */
const OVERLAP_SEC = 1

// clipul trimis pe Telegram: scurt și ușor (15 s, 720p), la orice incident; pentru „live” merge linkul
const INCIDENT_TELEGRAM_SEC = 15
/** la plecare așteptăm atât linkul public Live (tunelul) înainte de mesaj */
const LINK_WAIT_MS = 40_000
const NO_SPACE = N_('Nu se filmează: telefonul nu mai are spațiu liber. Șterge din Clipuri sau din telefon.')
const cameraTaken = (e: string) => /already in use|max.*cameras?.*use/i.test(e)
/** erorile camerei, pe înțeles; restul rămân cum le spune sistemul */
const cameraWhy = (e: string) =>
  cameraTaken(e) ? tr('altă aplicație folosește camera') : /camera is disabled/i.test(e) ? tr('camera e blocată din setările telefonului') : e.split('\n')[0]
const clockHM = (t: number) => {
  const d = new Date(t)
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':')
}
/** un gol în filmare, în Cronologie: de când până când și de ce */
const logGap = (since: number, why: string) =>
  journalEvent('stop', tr('Nu s-a filmat {from} – {to} ({dur}): {why}', { from: clockHM(since), to: clockHM(Date.now()), dur: journalDuration(Date.now() - since), why }), 1)
/** goluri mai scurte de atât (schimbarea camerei sau a rezoluției) nu merită un rând */
const GAP_TELL_MS = 15_000
/** cine a oprit filmarea; apare în Cronologie și în logul de debug */
const STOP_BY = {
  rec: N_('butonul REC'),
  widget: N_('widgetul sau scurtătura'),
  notification: N_('„Oprește” din notificare'),
  closed: N_('aplicația închisă din lista de recente'),
} as const
/**
 * Camera, înregistrarea, GPS-ul și senzorii. N-are interfață: stă montată sub celelalte ecrane, iar Offroad îi arată
 * imaginea printr-o gaură (lib/lens) și îi cheamă comenzile (cameraActions).
 */
export function CameraScreen() {
  useLang()
  useKeepAwake()
  const settings = useSettings()
  const mode = activeMode(settings)
  const mic = useMicrophonePermission()
  // protecție termică pe temperatura reală (useThermalGuard): cald (45 °C) -> max 1080p, semne la 1/s,
  // ecran 30%; fierbinte -> înregistrarea continuă la 1080p; critic -> alertă; urgență -> oprire, repornire după răcire
  const thermal = useThermalGuard(settings.thermal)
  const thermalOn = settings.thermal.enabled && settings.thermal.lowerLoad
  // plafonul de 1080p se aplică abia după ce segmentul curent s-a închis (vezi „trecerea pe 1080p” mai jos)
  const [thermalHot, setThermalHot] = useState(false)

  // ---- cameră + rezoluție ----
  const devices = useCameraDevices()
  const options = useMemo(() => listCameraOptions(devices), [devices])
  const detectedPair = useDualPair()
  // telefonul zice că poate, dar sesiunea dublă pică la pornire (unele Android-uri vechi): renunțăm până la repornire
  const [dualFailed, setDualFailed] = useState(false)
  const dualPair = dualFailed ? null : detectedPair
  // modul dual cerut, dar telefonul nu-l suportă -> rămânem pe camera principală din spate
  const isDual = mode.cameraKey === DUAL_KEY && !!dualPair
  const frontOption = useMemo(() => options.find((o) => o.device.position === 'front'), [options])
  // comanda de cameră de pe pagina Live (telefon cu o singură cameră): trece pe față / spate
  const [liveCam, setLiveCam] = useState<'back' | 'front' | null>(null)
  const option = isDual
    ? undefined
    : liveCam === 'front' && frontOption
        ? frontOption
        : resolveCameraOption(options, mode.cameraKey)
  const device = isDual ? dualPair!.back : option?.device

  // Față + spate: pornim cu rezoluția aleasă (și 4K, dacă o au camerele). Telefonul garantează în
  // paralel doar până la limita din SCALER_MANDATORY_CONCURRENT_STREAM_COMBINATIONS; dacă sesiunea
  // nu pornește peste ea, coborâm pe rând: limita garantată, apoi presetările mai mici.
  const [dualCap, setDualCap] = useState<Size | null>(null)
  useEffect(() => setDualCap(null), [isDual, mode.videoResolution, dualPair?.back.id])
  const wantedTarget = useMemo(() => {
    if (!device) return CommonResolutions.UHD_16_9
    let cap = isDual ? dualCap ?? undefined : undefined
    // telefonul e fierbinte: coborâm la cel mult 1080p până se răcește
    const hot = RESOLUTION_PRESETS[1].size
    if (thermalHot && (!cap || cap.width * cap.height > hot.width * hot.height)) cap = hot
    return resolveVideoTarget(device, mode.videoResolution, cap)
  }, [device, mode.videoResolution, isDual, dualCap, thermalHot])
  // ---- codecul, cadrele și rezoluția pe care le duce cipul (vezi planVideo) ----
  const encoders = useMemo(() => videoEncoders(), [])
  /** codecuri căzute de la deschiderea aplicației; se țin minte abia când se filmează fără ele */
  const [codecsDown, setCodecsDown] = useState<VideoMime[]>([])
  const planFor = useCallback(
    (d: typeof device, size: Size, fps: 30 | 60) =>
      planVideo(
        settings.videoCodec,
        size,
        fps,
        { ios: Platform.OS === 'ios', encoders, hdr: settings.exposureCtl.hdrVideo, broken: [...codecsDown, ...(settings.codecsBroken ?? [])] },
        supportedPresets(d).map((p) => p.size as Size),
      ),
    [settings.videoCodec, settings.exposureCtl.hdrVideo, settings.codecsBroken, encoders, codecsDown],
  )
  const plan = useMemo(() => {
    // 60 de cadre doar la condus, cu o cameră și cu telefonul rece; pe Android vechi, cel mult la 1080p
    const smooth =
      settings.videoFps === 60 && !!device && !isDual && !thermalHot && !(IS_OLD_ANDROID && Math.min(wantedTarget.width, wantedTarget.height) > 1080) && device.supportsFPS(60)
    return planFor(device, wantedTarget, smooth ? 60 : 30)
  }, [planFor, device, wantedTarget, settings.videoFps, isDual, thermalHot])
  const videoTarget = plan.size
  // rezoluția fără plafonul de căldură (ca să știm dacă trecerea pe 1080p schimbă ceva)
  const coldTarget = useMemo(
    () => (device ? resolveVideoTarget(device, mode.videoResolution, isDual ? dualCap ?? undefined : undefined) : videoTarget),
    [device, mode.videoResolution, isDual, dualCap, videoTarget],
  )
  // limita buclei după rezoluția aleasă în mod (nu după cea redusă temporar de căldură, ca să nu ștergem clipuri 4K)
  const loopBytes = useMemo(() => {
    const chosen = device ? resolveVideoTarget(device, mode.videoResolution) : null
    const uhd = !!chosen && Math.min(chosen.width, chosen.height) > 1080
    return (uhd ? settings.loopGb4k : settings.loopGb1080) * 1024 ** 3
  }, [device, mode.videoResolution, settings.loopGb4k, settings.loopGb1080])
  // camera din față: aceeași alegere, dar nu peste spate și nu peste ce poate ea
  const frontTarget = useMemo(
    () => (isDual && dualPair ? resolveVideoTarget(dualPair.front, mode.videoResolution, videoTarget) : null),
    [isDual, dualPair, mode.videoResolution, videoTarget],
  )
  const stepDownDual = useCallback((): boolean => {
    if (!dualPair) return false
    const cur = videoTarget.width
    const limit = concurrentStreamLimit(dualPair.back.id)
    const smaller = [...RESOLUTION_PRESETS].reverse().filter((p) => p.size.width < cur)
    const next =
      (limit && limit.width < cur ? smaller.find((p) => p.size.width <= limit.width) : undefined) ?? smaller[0]
    if (!next) return false
    notify(tr('Față + spate nu pornește la {cur}p, se încearcă {label}', { cur, label: next.label }), 'info')
    setDualCap(next.size)
    return true
  }, [dualPair, videoTarget.width])
  // Android sub 10 peste 1080p (Note 8): Camera2 garantează acolo doar preview + video (RECORD) +
  // JPEG cel mult cât video-ul. Cu un al treilea output mai mare (poză 12 MP) sau YUV de analiză,
  // CameraX trecea pe stream sharing: un singur flux 4K copiat prin OpenGL în preview și encoder,
  // ce sacada pe GPU-urile vechi. Aici rămânem în combinația garantată.
  const heavyOld = IS_OLD_ANDROID && !isDual && Math.min(videoTarget.width, videoTarget.height) > 1080
  /** cât ține traseul: „Traseu” pornește și filmarea, Stop o oprește */
  const outing = !!currentTrail()
  const audio = mode.recordAudio && mic.hasPermission
  // recorderul nativ s-a blocat (nu pornește / nu se închide): refacem output-urile video de la zero
  const [outputGen, setOutputGen] = useState(0)
  const videoMime = plan.mime
  const videoBps = videoBitRate(settings.videoQuality, plan, settings.videoMbps)
  const frontPlan = useMemo(() => (isDual && dualPair && frontTarget ? planFor(dualPair.front, frontTarget, 30) : null), [planFor, isDual, dualPair, frontTarget])
  const frontMime = frontPlan?.mime
  const frontBps = frontPlan ? videoBitRate(settings.videoQuality, frontPlan, settings.videoMbps) : 0
  const codecRef = useRef(videoMime)
  codecRef.current = videoMime
  /** camera nu pornește cu codecul cerut: H.264, apoi ce alege telefonul. false = nu era niciunul cerut */
  const dropCodec = useCallback((why: string): boolean => {
    const mime = codecRef.current
    if (!mime) return false
    codecRef.current = undefined
    debugLog('W', 'codec', `${mime} nu merge, se trece pe următorul: ${why}`)
    notify(tr('{codec} nu pornește pe telefonul ăsta. Se trece pe alt codec, deci clipurile pot ocupa mai mult.', { codec: CODEC_NAMES[mime] }), 'error')
    setCodecsDown((x) => [...x, mime])
    return true
  }, [])
  // lista ținută minte s-a schimbat (l-am trecut acolo, sau omul a ales iar codecul în Setări): ea contează
  const codecSeen = useRef([settings.videoCodec, settings.codecsBroken])
  useEffect(() => {
    if (codecSeen.current[0] === settings.videoCodec && codecSeen.current[1] === settings.codecsBroken) return
    codecSeen.current = [settings.videoCodec, settings.codecsBroken]
    setCodecsDown([])
  }, [settings.videoCodec, settings.codecsBroken])
  useEffect(() => {
    debugLog('I', 'codec', `${videoMime ?? 'al telefonului'}, ${(videoBps / 1e6).toFixed(1)} Mbps, ${videoTarget.width}×${videoTarget.height}, ${plan.fps} fps`, JSON.stringify(encoders))
  }, [videoMime, videoBps, videoTarget, plan.fps, encoders])
  // creăm output-ul direct ca să putem trimite și enableHigherResolutionCodecs (hook-ul nu-l expune)
  const videoOutput = useMemo(
    () =>
      VisionCamera.createVideoOutput({
        targetResolution: videoTarget,
        enableAudio: audio,
        // 4K+: capabilitățile encoderului, nu profilul de cameră (care la unele camere se oprește la 1440p)
        // pe Android vechi rămânem pe profilul de cameră (CAMCORDER): rezoluția lui e mărimea „RECORD”
        // garantată de cameră, deci nu forțăm combinații pe care HAL-ul le face doar cu sacadări
        enableHigherResolutionCodecs: settings.highResCodecs || (videoTarget.width >= 2160 && !IS_OLD_ANDROID),
        targetBitRate: videoBps,
        videoMimeType: videoMime,
        fileType: 'mp4',
        // iOS: pipeline AVAssetWriter, care acceptă două recordere deodată -> segmente suprapuse 1 s
        enablePersistentRecorder: Platform.OS === 'ios',
      }),
    // outputGen: recorder nou dacă cel vechi s-a blocat
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [videoTarget, audio, settings.highResCodecs, videoBps, videoMime, outputGen],
  )
  const frontVideoOutput = useMemo(
    () =>
      isDual && frontTarget
        ? VisionCamera.createVideoOutput({
            targetResolution: frontPlan?.size ?? frontTarget,
            enableHigherResolutionCodecs: frontTarget.width >= 2160,
            targetBitRate: frontBps,
            videoMimeType: frontMime,
            enableAudio: false,
            fileType: 'mp4',
            enablePersistentRecorder: Platform.OS === 'ios',
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isDual, frontPlan?.size.width, frontPlan?.size.height, frontBps, frontMime, outputGen],
  )
  const backPreview = useMemo(() => VisionCamera.createPreviewOutput(), [])
  const backPreviewView = useRef<PreviewView | null>(null)
  const backPreviewRef = useMemo(() => callback((r: PreviewView) => (backPreviewView.current = r)), [])
  const frontPreviewView = useRef<PreviewView | null>(null)
  const frontPreviewRef = useMemo(() => callback((r: PreviewView) => (frontPreviewView.current = r)), [])
  const frontPreview = useMemo(() => VisionCamera.createPreviewOutput(), [])
  const photoOutput = usePhotoOutput({
    // Android vechi peste 1080p: poza nu trece de mărimea video-ului (JPEG ≤ RECORD, combinație garantată)
    targetResolution: heavyOld
      ? { width: 2160, height: 2880 }
      : settings.photoMaxResolution
        ? CommonResolutions.HIGHEST_4_3
        : CommonResolutions.UHD_4_3,
    qualityPrioritization: settings.photoMaxResolution ? 'quality' : 'speed',
  })

  // ---- starea sesiunii ----
  const [appActive, setAppActive] = useState(AppState.currentState === 'active')
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      setAppActive(s === 'active')
      // Android: cu serviciul de înregistrare pornit, camera nu se închide la ieșirea de pe ecran
      setBgCam(s !== 'active' && CAMERA_IN_BACKGROUND && wantsBgCam.current && backgroundRuns())
    })
    return () => sub.remove()
  }, [])
  /** camera merge cu aplicația în fundal (doar Android) */
  const [bgCam, setBgCam] = useState(false)
  /** filmăm sau suntem în Parcare; completat mai jos, după buclă */
  const wantsBgCam = useRef(false)
  const appActiveRef = useRef(appActive)
  appActiveRef.current = appActive
  /** camera și senzorii au voie să meargă acum */
  const alive = appActive || bgCam
  // butonul „Camera off”: întâi se închide clipul, abia apoi camera (camClosed)
  const camOff = useCameraOff()
  const [camClosed, setCamClosed] = useState(camOff)
  /** se face o poză: oprirea camerei o așteaptă, altfel ieșea eroarea „Camera is closed” */
  const [photoBusy, setPhotoBusy] = useState(false)
  // modelul pentru blur pe numere, în Live și pe Telegram; el știe singur când e prea devreme să întrebe din nou
  useEffect(() => {
    checkPlatesModel()
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') checkPlatesModel()
    })
    const timer = setInterval(checkPlatesModel, 60_000)
    return () => {
      clearInterval(timer)
      sub.remove()
    }
  }, [])
  // stabilizarea video a telefonului (giroscop + decupare); dacă nu merge cu restul, CameraX renunță singur la ea
  const stabilize = (() => {
    if (!settings.sensors.stabilization || !device || isDual || thermalHot) return false
    try {
      return device.supportsVideoStabilizationMode('standard')
    } catch {
      return false
    }
  })()
  const expo = settings.exposureCtl
  // HDR video: doar o cameră, la condus, pe camerele care îl au
  const hdrVideo =
    expo.hdrVideo && !isDual && !!device?.supportedVideoDynamicRanges?.some((r) => r.bitDepth === 'hdr-10-bit')
  const configKey = `${isDual ? 'dual' : 'single'}|${device?.id}|${videoTarget.width}x${videoTarget.height}|${heavyOld ? 'old' : ''}|${audio}|${settings.highResCodecs}|${settings.photoMaxResolution}|${frontTarget?.width ?? 0}|${stabilize ? 1 : 0}|${outputGen}|${hdrVideo ? 'hdr' : ''}|${videoMime ?? ''}|${videoBps}|${plan.fps}|${frontMime ?? ''}|${frontBps}`

  // Față + spate la condus: camera din spate primește doar preview + video. Cu un al treilea output,
  // CameraX nu le mai poate da separat în multi-cam și le servește dintr-un flux partajat (stream
  // sharing), pe care preview-ul l-a desenat rotit greșit în landscape (Fold 8: imagine pe diagonală,
  // cerul jos), în timp ce camera din față, cu 2 output-uri, era corectă. Pozele se fac atunci din
  // imaginea preview-ului.
  const backThird = isDual ? null : photoOutput
  // ---- expunerea (vezi lib/exposure) ----
  // La condus: valoarea aleasă pe riglă (`comp`) merge la cameră exact așa și rămâne acolo; fără ea reglează
  // Auto (useSkyGuard), în jurul expunerii modului. Fără măsurători: ziua, senzorul de lumină.
  const nightMode = mode.id === 'noapte' // i18n-ignore: id
  const gpsRef = useRef<{ latitude: number; longitude: number } | null>(null)
  const sunDark = useSunDark(gpsRef)
  const autoNightEv = nightMode || sunDark
  const lightEv = useLightExposure(settings.sensors.lightExposure && !autoNightEv)
  const exposureNow = useRef<((auto: number) => void) | null>(null)
  const minEv = device?.supportsExposureBias ? device.minExposureBias : 0
  const maxEv = device?.supportsExposureBias ? device.maxExposureBias : 0
  const inRange = (ev: number) => Math.max(minEv, Math.min(maxEv, ev))
  const manualEv = expo.comp
  const evPref = mode.exposure - (nightMode ? NIGHT_EXPOSURE : 0)
  const sky = useSkyGuard({
    enabled: manualEv == null && !camOff && !!device?.supportsExposureBias,
    // doar căldura o rărește: și pe loc vin mașini cu faza lungă
    slow: thermal.level >= 1,
    night: autoNightEv,
    skyGuard: expo.skyGuard,
    pref: evPref,
    min: minEv,
    max: maxEv,
    applyNow: exposureNow,
  })
  // null = Auto trimite singur, direct la cameră (de mai multe ori pe secundă); altfel valoarea de aici
  const exposure =
    manualEv != null
      ? inRange(manualEv)
      : camOff
        ? inRange(mode.exposure)
        : sky.active || !lightEv ? null : inRange(evPref + lightEv)
  const meterZone = expo.roadMetering ? ROAD_ZONE : null
  // zoom-ul ales pe camera curentă (ciupire / butoane), ținut separat pe fiecare cameră; implicit cel al
  // opțiunii (ex. ultra wide = zoom sub 1x pe camera logică)
  const zoomKey = isDual ? DUAL_KEY : option?.key ?? ''
  const zoomWanted = settings.zoom[zoomKey] ?? option?.zoom ?? 1
  const zoom = device ? Math.max(device.minZoom, Math.min(device.maxZoom, zoomWanted)) : 1
  const [llbBroken, setLlbBroken] = useState(false)
  useEffect(() => setLlbBroken(false), [device?.id])

  // o singură sesiune pentru camera simplă și pentru față + spate (vezi useCameraEngine)
  const connections = useMemo((): EngineConnection[] => {
    if (!device) return []
    const main: EngineConnection = {
      device,
      outputs: backThird ? [backPreview, videoOutput, backThird] : [backPreview, videoOutput],
      mirrorMode: isDual ? 'off' : 'auto',
      constraints: [
        { resolutionBias: videoOutput },
        { fps: plan.fps },
        ...(backThird ? [{ resolutionBias: backThird }] : []),
        // HDR 10-bit (HLG), doar dacă e cerut și camera îl are; altfel nimic (SDR implicit)
        ...(hdrVideo ? [{ videoDynamicRange: CommonDynamicRanges.ANY_HDR }] : []),
        // stabilizarea din Setări → Filmare: avansat; pe Android vechi oprită explicit (procesare în plus pe fiecare cadru 4K)
        ...(stabilize
          ? [{ videoStabilizationMode: 'standard' as const }]
          : IS_OLD_ANDROID
            ? [{ videoStabilizationMode: 'off' as const }]
            : []),
      ],
    }
    if (!isDual || !dualPair || !frontVideoOutput) return [main]
    return [
      main,
      {
        device: dualPair.front,
        outputs: [frontPreview, frontVideoOutput],
        mirrorMode: 'auto',
        constraints: [{ resolutionBias: frontVideoOutput }, { fps: 30 }],
      },
    ]
  }, [device, isDual, dualPair, backPreview, frontPreview, videoOutput, frontVideoOutput, backThird, stabilize, hdrVideo, plan.fps])
  /** altă aplicație ține camera: codecul nu e de vină */
  const camTakenRef = useRef(false)
  const engine = useCameraEngine({
    connections,
    configKey,
    isActive: alive && !!device && !(camOff && camClosed),
    zoom,
    exposure,
    autoExposure: sky.live,
    meterZone,
    // CameraX aruncă „Low-light boost is not supported” și la enable(false) pe camerele
    // fără suport, deci pe acelea nu trimitem deloc proprietatea
    lowLightBoost: device?.supportsLowLightBoost && !llbBroken ? mode.lowLightBoost : undefined,
    onLowLightBoostError: () => {
      if (!llbBroken) notify(tr('Low light boost nu e compatibil cu setările curente și a fost dezactivat'), 'info')
      setLlbBroken(true)
    },
    onError: (e, wasReady) => {
      camTakenRef.current = cameraTaken(e.message)
      if (isDual && !wasReady && stepDownDual()) return
      if (!wasReady && !cameraTaken(e.message) && dropCodec(e.message)) return
      if (isDual && !wasReady) {
        // modul dual n-a pornit deloc: trecem pe camera din spate în loc să rămânem cu ecran negru
        setDualFailed(true)
        notify(tr('Telefonul nu poate folosi camera din față și din spate simultan. Se folosește doar camera din spate.'), 'error')
      } else {
        notify(tr('Cameră: {0}', { 0: cameraWhy(e.message) }), 'error')
      }
    },
    onReset: (why) => journalEvent('stop', tr('Camera se reia de la zero: {why}', { why: cameraWhy(why) }), 1),
    // iPhone: față + spate cerut, dar încă nu știm dacă merge -> nu pornim întâi o sesiune simplă
    // pe care s-o aruncăm imediat (comenzile în zbor ajungeau pe sesiunea eliberată = crash)
    hold: Platform.OS === 'ios' && mode.cameraKey === DUAL_KEY && detectedPair === undefined,
  })
  // ---- pază la pornire: camera aleasă a crăpat aplicația data trecută -> camera implicită ----
  useEffect(() => {
    const bad = takeRecoveredCamera()
    if (!bad) return
    const what = bad === DUAL_KEY ? tr('Spate + Față') : options.find((x) => x.key === bad)?.label ?? tr('camera aleasă')
    notify(tr('Aplicația s-a oprit data trecută pe {what}. S-a revenit la camera principală din spate.', { what }), 'error')
    journalEvent('stop', tr('Cameră: revenire la implicit după oprire neașteptată ({bad})', { bad }), 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!alive) {
      // trecerea în fundal nu e un crash
      clearCameraBoot()
      return
    }
    armCameraBoot(mode.id, mode.cameraKey)
  }, [mode.id, mode.cameraKey, alive])
  useEffect(() => {
    if (!engine.ready) return
    // camera a mers câteva secunde: setarea e bună
    const t = setTimeout(clearCameraBoot, 5000)
    return () => clearTimeout(t)
  }, [engine.ready, mode.cameraKey])
  // modul cere față + spate, dar telefonul nu suportă: spunem o dată, nu doar trecem tăcut pe spate
  const dualWarned = useRef(false)
  useEffect(() => {
    if (mode.cameraKey === DUAL_KEY && detectedPair === null && !dualWarned.current) {
      dualWarned.current = true
      notify(tr('Telefonul nu suportă față + spate în același timp. {0} Se folosește doar camera din spate.', { 0: dualUnsupportedReason() ?? '' }), 'info')
    }
  }, [mode.cameraKey, detectedPair])
  const ready = engine.ready
  useEffect(() => {
    if (ready) camTakenRef.current = false
  }, [ready])
  useEffect(() => debugLog('D', 'cameră', ready ? 'gata' : 'nu e gata', configKey), [ready, configKey])
  useEffect(() => {
    const id = setInterval(() => {
      const h = getThermal()
      debugLog('D', 'stare', `${Math.round(Paths.availableDiskSpace / 1e9)} GB liberi, baterie ${h.batteryTempC ?? '?'} °C, termic ${h.status ?? '?'}`)
    }, 60_000)
    return () => clearInterval(id)
  }, [])
  exposureNow.current = (ev) => engine.setExposureNow(inRange(ev))

  // ---- alerte Telegram ----
  // linkul Live curent (completat mai jos, după useLive): intră în alertele de incident
  const liveLinksRef = useRef<PublicLink[]>([])
  const localLinkRef = useRef<string | null>(null)
  /** linkul public încă se ridică */
  const linksPendingRef = useRef(false)
  /** pornit Live-ul (serverul + tunelul)? și de ce nu s-a ridicat tunelul — completate după useLive */
  const liveOnRef = useRef(false)
  const tunnelErrRef = useRef<string | null>(null)
  /** pentru butonul din alertă: linkul public (tunelul) */
  const publicLiveUrl = () => liveLinksRef.current[0]?.url ?? null
  const liveText = () => {
    const links = liveLinksRef.current
    if (links.length) return [tr('📺 Live (video doar cât e deschis linkul):'), ...linkLines(links)].join('\n')
    const u = localLinkRef.current
    return u ? tr('📺 Live (video doar cât e deschis linkul): {u}', { u }) : ''
  }
  const liveLine = () => {
    const l = liveText()
    return l ? `\n${l}` : ''
  }
  /** pe Telegram pleacă doar accidentul probabil; gropile și frânele bruște nu */
  const wantsAlert = isAccidentReason
  // Ultima poziție bună: fix-ul live dispare după 5 s fără semnal (ex. pădure deasă), iar
  // alertele plecau atunci fără locație.
  const lastFix = useRef<{ latitude: number; longitude: number } | null>(null)
  const whereNow = useCallback(async () => {
    const g = gpsRef.current ?? lastFix.current
    if (g) return g
    try {
      const p = await Location.getLastKnownPositionAsync()
      return p ? { latitude: p.coords.latitude, longitude: p.coords.longitude } : null
    } catch {
      return null
    }
  }, [])
  const sendAlert = useCallback(
    (reason: string, o: { silent?: boolean; note?: string } = {}) => {
      void whereNow().then((g) =>
        alertAsync(`🚨 ${reason}${o.note ? `\n${o.note}` : ''}${liveLine()}`, undefined, {
          location: g,
          silent: o.silent ?? false,
          liveUrl: publicLiveUrl(),
          // la condus Telegramul e oprit; accidentul probabil trece
          force: isAccidentReason(reason),
        }),
      )
    },
    [whereNow],
  )
  // momentul ultimului eveniment (pentru clipul scurt de Telegram)
  const lastEventAt = useRef(0)
  const onClipKept = useCallback(
    (label: string) => (path: string, reason: string, isEventClip: boolean) => {
      journalClip(path, label, reason, isEventClip)
      // clipul pleacă după ștampilă, ca proba de pe Telegram să aibă data, viteza și poziția arse în ea
      if (!isEventClip || !wantsAlert(reason)) return
      // pe Telegram pleacă doar clipul din spate; alerta lui are deja textul și locația
      if (label === 'Habitaclu') return
      // mereu un clip SCURT (15 s, 720p): e ușor și pleacă repede; pentru „live” e linkul din text
      const opts = { trimToSec: INCIDENT_TELEGRAM_SEC, eventAt: lastEventAt.current || undefined }
      const g = gpsRef.current ?? lastFix.current
      void whenProcessed(path).then(async () => {
        // clipurile rămân curate; pe Telegram pleacă o copie cu overlay, dacă e bifat
        let file = path
        const st = getSettings()
        if (!st.stampVideo && st.overlay.telegram && overlayAvailable() && !hasBurnedOverlay(path)) {
          try {
            file = await overlayCopy(path, '_telegram')
          } catch (e) {
            console.warn('Overlay Telegram', e)
          }
        }
        await alertAsync(tr('🎥 {reason} · {label} (clip 15 s){0}', { reason, label, 0: liveLine() }), file, {
          ...opts,
          location: g ?? (await whereNow()),
          silent: false,
          liveUrl: publicLiveUrl(),
          force: isAccidentReason(reason),
        })
      })
    },
    [whereNow],
  )

  // un recorder blocat (ambele bucle pot raporta deodată): refacem output-urile o singură dată
  const lastStuck = useRef(0)
  const stuckTelegramAt = useRef(0)
  const engineRef = useRef(engine)
  engineRef.current = engine
  const onStuck = useCallback((why: string, round: number) => {
    if (Date.now() - lastStuck.current < 5000) return
    lastStuck.current = Date.now()
    // la un minut o încercare, ore în șir: în jurnal doar începutul, apoi din când în când
    if (round <= 6 || round % 15 === 0) journalEvent('stop', tr('Recorder blocat ({why}): refacere {0}, încercarea {round}', { why, 0: round === 1 ? tr('output video') : tr('sesiune cameră'), round }), 1)
    // pe Telegram o dată la 15 min, nu la fiecare reîncercare
    if (Date.now() - stuckTelegramAt.current > 15 * 60_000) {
      stuckTelegramAt.current = Date.now()
      alertAsync(tr('⚠️ Recorderul s-a blocat\n{why}. Se reface automat camera.', { why }), undefined, { event: 'recStopped' })
    }
    // prima dată ajunge un output video nou; de la a doua, camera se reia de la zero (sesiune nouă)
    if (round >= 2) {
      // refacerea output-ului n-a ajutat; dacă nu ține altcineva camera, poate codecul e de vină
      if (!camTakenRef.current) dropCodec(why)
      engineRef.current.reset(why)
    }
    setOutputGen((g) => g + 1)
  }, [dropCodec])
  const onStillStuck = useCallback((why: string) => {
    journalEvent('stop', tr('Camera nu își revine ({why}); se încearcă mai departe, o dată pe minut', { why }), 2)
    alertAsync(tr('⏹ Nu se filmează\nCamera nu își revine după mai multe refaceri: {why}. Se încearcă mai departe; dacă poți, redeschide aplicația.', { why }), undefined, { event: 'recStopped' })
  }, [])
  // s-a cerut filmarea, dar nu se scrie nimic: se aude și se vede, nu mai pare că filmează
  const onGap = useCallback((since: number, why: string) => {
    debugLog('W', 'filmare', `nu se mai scrie de la ${clockHM(since)}: ${why}`)
    if (!getSettings().alertsMuted) beepSequence(2)
    notify(noSpace() ? tr(NO_SPACE) : tr('Nu se filmează: {why}. Camera se reface singură.', { why }), 'error')
  }, [])
  const onGapEnd = useCallback((since: number, why: string, quiet: boolean) => {
    // iPhone: ieșirea din aplicație are deja rândurile ei în jurnal (useBackground)
    if (quiet && !CAMERA_IN_BACKGROUND) return
    logGap(since, why)
    if (!quiet) notify(tr('Se filmează din nou'))
  }, [])
  // noaptea, mai mulți biți: se aplică de la clipul următor, fără să se oprească filmarea
  const clipBps = settings.videoNightBoost && (nightMode || sunDark) ? nightBitRate(videoBps, settings.videoMbps) : videoBps
  const loop = useLoopRecorder({
    videoOutput,
    bitRate: clipBps,
    configKey,
    ready,
    place: 'offroad',
    segmentSec: mode.segmentSec,
    postEventSec: settings.postEventSec,
    maxLoopBytes: loopBytes,
    overlapSec: OVERLAP_SEC,
    onClipKept: onClipKept(isDual ? N_('Spate') : N_('Clip')),
    onStuck,
    onStillStuck,
    onGap,
    onGapEnd,
    paused: !alive,
  })
  // camera din față în modul dual: buclă separată, în paralel, salvată odată cu spatele
  const frontLoop = useLoopRecorder({
    videoOutput: frontVideoOutput,
    configKey,
    ready: isDual && ready,
    segmentSec: mode.segmentSec,
    postEventSec: settings.postEventSec,
    maxLoopBytes: loopBytes,
    overlapSec: OVERLAP_SEC,
    place: 'offroad',
    fileTag: 'FATA',
    label: tr('FAȚĂ'),
    silent: true,
    paused: !alive,
    onClipKept: onClipKept('Habitaclu'),
    onStuck,
  })
  // se filmează bine fără codecul căzut: el era problema, deci nu îl mai încercăm la fiecare deschidere
  useEffect(() => {
    if (!loop.isRecording || !codecsDown.length) return
    const t = setTimeout(() => updateSettings((x) => ({ ...x, codecsBroken: Array.from(new Set([...(x.codecsBroken ?? []), ...codecsDown])) })), 10_000)
    return () => clearTimeout(t)
  }, [loop.isRecording, codecsDown])
  // „Traseu” pornește filmarea, Stop o oprește
  const wasOuting = useRef(outing)
  const offroadStop = useRef(false)
  useEffect(() => {
    if (wasOuting.current === outing) return
    wasOuting.current = outing
    const on = loop.wantsRecording.current
    const all = (go: 'start' | 'stop') => (loop[go](), frontLoop[go]())
    offroadStop.current = false
    if (outing) {
      // din buzunar n-are ce filma
      loadOffroad()
      if (!on && !cameraIsOff() && !batteryLow() && getSettings().offroad.phoneIn === 'mount') all('start')
    } else {
      // nici repornirile care așteaptă (rezoluție la cald, răcire) nu mai au ce porni
      hotSwitch.current = null
      if (thermalStopped.current) {
        thermalStopped.current = false
        clearAlert('thermal_critical')
      }
      offroadStop.current = loop.isRecording
      all('stop')
    }
  }, [outing, loop, frontLoop])
  /** de ce s-a oprit singură înregistrarea (pentru jurnal); null = ai oprit-o tu, vezi stopBy */
  const stopReason = useRef<string | null>(null)
  const stopBy = useRef<string | null>(null)
  /** filmarea s-a oprit: de când și de ce, pentru golul din Cronologie */
  const lastStop = useRef<{ at: number; why: string } | null>(null)
  /** oprită de căldură, reia după răcire */
  const thermalStopped = useRef(false)
  /** de chemat la orice oprire a filmării la condus */
  const noteStop = useCallback((why: string) => {
    debugLog('I', 'filmare', `oprire cerută: ${why}`)
    lastStop.current = { at: Date.now(), why }
  }, [])
  const startAll = useCallback(() => {
    // oprită din buton: nimic nu o pornește singur (răcire, plecare…), doar tu
    if (cameraIsOff()) return
    if (batteryRefuses()) return
    // pornire automată cu aplicația în fundal: camera se deschide la loc, dacă serviciul încă merge
    if (!appActiveRef.current && CAMERA_IN_BACKGROUND && backgroundRuns()) setBgCam(true)
    loop.start()
    frontLoop.start()
  }, [loop, frontLoop])
  const stopAll = useCallback(() => {
    loop.stop()
    frontLoop.stop()
  }, [loop, frontLoop])
  const stopDrive = useCallback(
    (by: keyof typeof STOP_BY) => {
      const why = tr(STOP_BY[by])
      noteStop(why)
      stopBy.current = why
      journalEvent('stop', tr('Filmarea oprită: {why}', { why }))
      stopAll()
    },
    [stopAll, noteStop],
  )
  /** oprire cu degetul: câteva secunde se poate anula; a doua atingere o confirmă */
  const askStopDrive = useCallback(
    (by: 'rec' | 'widget') => {
      if (stopAsked()) return stopNow()
      softBeep()
      askStop(() => stopDrive(by))
    },
    [stopDrive],
  )
  // s-a oprit altfel între timp: nu mai e nimic de anulat
  useEffect(() => {
    if (!loop.wanted) cancelStop()
  }, [loop.wanted])
  // golul dintre oprire și reluare, cu motivul lui
  useEffect(() => {
    if (!loop.isRecording) return
    const s = lastStop.current
    lastStop.current = null
    if (s && Date.now() - s.at > GAP_TELL_MS) logGap(s.at, s.why)
  }, [loop.isRecording])
  useEffect(() => {
    if (!camOff) {
      setCamClosed(false)
      return
    }
    if (loop.wantsRecording.current || frontLoop.wantsRecording.current) stopAll()
    if (!loop.isRecording && !frontLoop.isRecording && !photoBusy) {
      setCamClosed(true)
      return
    }
    // plasă: recorderul nu confirmă oprirea sau poza nu se mai termină
    const t = setTimeout(() => setCamClosed(true), 5000)
    return () => clearTimeout(t)
    // loop / frontLoop sunt obiecte noi la fiecare randare: ar reporni plasa la nesfârșit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camOff, loop.isRecording, frontLoop.isRecording, photoBusy])
  const saveAll = useCallback(
    (reason: string) => {
      lastEventAt.current = Date.now()
      if (!/^Impact/.test(reason)) journalEvent('save', tr('Clip salvat: {reason}', { reason }))
      loop.saveEvent(reason)
      frontLoop.saveEvent(reason)
      // mesajul pleacă imediat, clipul după ce se închide segmentul
      if (wantsAlert(reason)) sendAlert(reason)
    },
    [loop, frontLoop, sendAlert],
  )
  // ---- senzori ----
  // GPS-ul merge mereu: din el se face traseul clipului și ștampila
  // fiecare probă intră în traseu și în călătorie direct, nu prin randare (vezi useLocation)
  const eachFix = useRef<(g: GpsFix, t: number) => void>(() => {})
  // în fundal doar cât avem voie: serviciul oprit acolo nu lasă GPS-ul pornit (vezi patch-ul expo-location)
  const bgOn = useBackgroundOn()
  const wasBgOn = useRef(bgOn)
  const bgEnded = useRef(false)
  if (appActive || bgOn) bgEnded.current = false
  else if (wasBgOn.current) bgEnded.current = true
  wasBgOn.current = bgOn
  const gps = useLocation(!bgEnded.current, (g, t) => eachFix.current(g, t))
  const speed = gps?.speed ?? null
  gpsRef.current = gps
  const gpsFixRef = useRef<GpsFix | null>(null)
  gpsFixRef.current = gps
  if (gps) lastFix.current = gps
  const speedRef = useRef<number | null>(null)
  speedRef.current = speed
  // ---- Telegram: coada (trimite și ce a rămas de data trecută) + starea curentă pentru detalii ----
  useEffect(() => startTelegramQueue(), [])
  setTelegramLive({
    speedKmh: speed != null ? speed * 3.6 : null,
    heading: gps?.heading ?? null,
    modeName: tr(mode.name),
    recording: loop.isRecording,
    parking: false,
  })
  useTelegramWatch({ gps, recording: loop.isRecording, parking: false, thermalLevel: thermal.level, thermalC: thermal.tempC, modeName: tr(mode.name) })
  // ---- Live: pagină cu video + hartă + viteză servită de telefon; poziția și pe Telegram ----
  // serverul și tunelul rămân active cât e pornit Live-ul, chiar dacă aplicația trece în fundal
  // (serviciu de prim-plan): linkul nu moare când ieși din aplicație. Video doar cu ecranul pe app.
  const liveOn = settings.live.enabled
  /** restul overlay-ului pentru pagina Live (completat mai jos, unde se calculează limita etc.) */
  const liveExtraRef = useRef<object>({})
  const liveStatus = useLive({
    active: liveOn,
    // camera oprită: altfel pagina ar primi la nesfârșit ultima imagine, ca și cum ar fi de acum
    video: !camOff && settings.live.videoWhileDriving,
    foreground: appActive,
    telegram: settings.live.telegramLocation,
    // de la prima treaptă termică (cald, 45 °C) video-ul Live merge la 1 cadru/s
    slow: thermal.level >= 1,
    frontView: isDual ? frontPreviewView : undefined,
    dual: isDual,
    hasFront: isDual || !!frontOption,
    onWantCam: (cam) => setLiveCam((c) => (c === cam ? c : cam)),
    previewView: backPreviewView,
    gps,
    modeName: tr(mode.name),
    recording: loop.isRecording,
    parking: false,
    // zoom din pagina Live: aplicat pe cameră fără reconfigurare (REC continuă)
    zoomRange: engine.zoomInfo,
    setZoom: engine.setZoomNow,
    speedUnit: settings.speedUnit,
    extra: () => liveExtraRef.current,
  })
  useLiveLinkNotice(liveOn)
  // blițul comandat din pagina Live: clipește cât pagina cere „blink”, apoi se stinge
  useEffect(() => {
    if (!liveOn || !ready) return
    let on = false
    let stopped = false
    const id = setInterval(() => {
      const want = live.info()?.flash === 'blink'
      if (!want) {
        if (on) {
          on = false
          engine.setTorch(false)
        }
        return
      }
      on = !on
      engine.setTorch(on)
    }, 500)
    return () => {
      stopped = true
      clearInterval(id)
      if (on && !stopped) engine.setTorch(false)
      engine.setTorch(false)
    }
  }, [liveOn, ready, engine])
  liveLinksRef.current = liveStatus.links
  localLinkRef.current = liveStatus.urls[0] ?? null
  linksPendingRef.current = liveStatus.pending
  liveOnRef.current = liveOn
  tunnelErrRef.current = liveStatus.linkError
  // busolă (magnetometru) și altitudine / pantă (barometru), dacă telefonul le are
  const orient = useOrientationSensors(
    { compass: false, barometer: settings.sensors.barometer, fast: false },
    gpsFixRef,
  )
  const orientRef = useRef(orient)
  orientRef.current = orient
  // traseul, întoarcerea, obstacolele și avertizarea de răsturnare, pe orice ecran
  const tracking = useOffroad(gps, orientRef, false)
  eachFix.current = (gps, t) => {
    speedRef.current = gps.speed
    // altitudinea barometrică (legată de GPS) e mult mai liniștită; direcția pe loc vine din busolă
    const o = orientRef.current
    const altitude = o.altitude ?? gps.altitude
    const heading = gps.heading ?? (o.headingSrc === 'mag' ? o.heading : null)
    pushSample(gps.latitude, gps.longitude, gps.speed, altitude, heading, 0, { t, accuracy: gps.accuracy })
    // variația vitezei din GPS învață axa „înainte” a telefonului (telemetria pe axele mașinii)
    vehicleFrame.gps(gps.speed, gps.heading ?? -1, t)
    attitudeGps(gps.speed)
    tripSample(gps.latitude, gps.longitude, gps.speed, gps.accuracy, {
      altitude,
      heading: gps.heading,
      limitKmh: 0,
      judgeKmh: 0,
      t,
    })
  }
  // forța g intră în traseul clipului (pentru pachetul de probă)
  useGLog(loop.isRecording || tracking, settings.sensors.telemetry, false)
  // Doar cât filmăm. Cu înregistrarea oprită telefonul e de obicei în mână: nu e lovitură.
  useImpact(mode.impactSensitivity, loop.isRecording, (g, ev) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {})
    const reason = tr('Impact {0}g', { 0: g.toFixed(1) })
    tripEvent('impact')
    journalEvent('impact', reason, 2)
    hudAlert('impact', tr(HUD.impactSaved, { sev: tr(HUD.sev[ev?.severity ?? 'low']), g: num(g) }), {
      fallback: (m) => notify(m, 'save'),
    })
    saveAll(reason)
  })
  // frânare bruscă (cu înregistrarea pornită): se notează în călătorie, clipul nu se
  // salvează (cerut de proprietar: doar triplu tap, butonul Salvează sau o lovitură)
  useHardBrake(settings.hardBrakeSensitivity, loop.isRecording, speedRef, (g) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {})
    tripEvent('brake')
    const v = speedRef.current
    journalEvent('brake', v != null ? tr('Frânare bruscă {0}g la {1} km/h', { 0: g.toFixed(2), 1: Math.round(v * 3.6) }) : tr('Frânare bruscă {0}g', { 0: g.toFixed(2) }), 1)
  })

  // ---- accelerometru + giroscop la condus: accelerări, viraje, gropi, accident ----
  const sn = settings.sensors
  const drivingHas = useDrivingSensors(
    {
      enabled: loop.isRecording,
      motionEvents: sn.motionEvents,
      potholes: sn.potholes,
      potholeSensitivity: sn.potholeSensitivity,
      accident: sn.accident,
      speedRef,
    },
    {
      onAccel: (from, to) => {
        tripEvent('accel')
        journalEvent('accel', tr('Accelerare bruscă: {0} → {1} km/h', { 0: Math.round(from), 1: Math.round(to) }), 1)
      },
      onTurn: (lat, kmh) => {
        tripEvent('turn')
        journalEvent('turn', tr('Viraj strâns la {0} km/h ({1} g lateral)', { 0: Math.round(kmh), 1: (lat / 9.81).toFixed(2) }), 1)
      },
      onPothole: (g, kmh) => {
        // locul exact: ultima probă GPS dusă înainte pe direcția de mers cu cât am mers de la ea
        // (GPS-ul vine o dată pe secundă: la 50 km/h asta înseamnă până la 14 m în urmă)
        const s = lastSample()
        const age = s ? (Date.now() - s.t) / 1000 : Infinity
        let pos: { latitude: number; longitude: number } | null = null
        if (s && age < 3 && s.spd >= 0 && s.hdg >= 0) {
          const d = s.spd * age
          const h = (s.hdg * Math.PI) / 180
          pos = {
            latitude: s.lat + (d * Math.cos(h)) / 111_320,
            longitude: s.lon + (d * Math.sin(h)) / (111_320 * Math.cos((s.lat * Math.PI) / 180)),
          }
        }
        const f = pos ?? gpsRef.current ?? lastFix.current
        if (!f) return
        const p = addPothole(f.latitude, f.longitude, g, kmh)
        const lvl = potholeLevel(g)
        tripEvent('pothole')
        // în jurnal intră toate, dar doar cele mari apar ca eveniment de atenție (pe hartă)
        journalEvent('pothole', tr('Groapă {0} ({1} g){2}', { 0: tr(POTHOLE_LABELS[lvl]), 1: g.toFixed(2), 2: p.n > 1 ? tr(', a {n}-a trecere', { n: p.n }) : '' }), lvl === 2 ? 1 : 0)
      },
      onAccident: (g, kmh) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
        const why = tr('Impact: posibil accident ({0}g la {1} km/h, apoi oprire)', { 0: g.toFixed(1), 1: Math.round(kmh) })
        journalEvent('accident', why.replace(/^Impact: p/, 'P'), 2)
        const what = why.replace(/^Impact: p/, 'P')
        notify(tr('{0}: clipul e blocat cu locul', { 0: what }), 'error')
        saveAll(why)
      },
    },
  )
  // cu senzori, accelerările / virajele nu se mai deduc din GPS (1/s, mai grosier)
  useEffect(() => {
    const on = sn.motionEvents && !!drivingHas?.accel
    setTripSensorEvents(on, on && !!drivingHas?.gyro)
  }, [sn.motionEvents, drivingHas])

  const modeNameRef = useRef(mode.name)
  modeNameRef.current = mode.name
  // schimbarea de mod intră în jurnal
  const prevModeName = useRef(mode.name)
  useEffect(() => {
    if (prevModeName.current !== mode.name) journalEvent('mode', tr('Mod schimbat: {current} → {name}', { current: tr(prevModeName.current), name: tr(mode.name) }))
    prevModeName.current = mode.name
  }, [mode.name])
  // ---- jurnalul traseului: începe cu el și ține până la Stop, chiar dacă oprești filmarea ----
  const tripOuting = useRef(outing)
  useEffect(() => {
    const close = (reason: string) => {
      const open = tripSnapshot()
      const s = endTrip()
      journalEnd(s, reason)
      if (open) dropOpenTrip(true)
      if (s && telegramReady()) alertAsync(tripTelegramText(s, getSettings().speedUnit === 'mph'), undefined, { event: 'trip', plain: true })
    }
    // la Stop se încheie pe loc: rezumatul are nevoie de el
    if (tripOuting.current !== outing) {
      tripOuting.current = outing
      if (!outing && tripActive()) close(tr('traseu încheiat'))
    }
    // zece secunde de probă nu sunt un drum
    if (probing()) return
    // (după Stop filmarea se închide peste o clipă și nu deschide alt drum)
    if (outing || (loop.isRecording && loop.wanted)) {
      stopBy.current = null
      if (!tripActive()) {
        journalStart(undefined, true)
        startTrip(true, loop.isRecording)
      }
      if (loop.isRecording) tripFilmed()
      return
    }
    // camera se reface: filmarea e tot cerută, deci drumul rămâne deschis
    if (!tripActive() || loop.wanted) return
    // o pauză scurtă (schimbare de cameră / rezoluție) nu închide drumul
    const t = setTimeout(() => {
      if (hotSwitch.current) return
      const reason = stopReason.current ?? stopBy.current ?? tr('oprită manual')
      stopReason.current = stopBy.current = null
      close(reason)
    }, 4000)
    return () => clearTimeout(t)
  }, [loop.isRecording, loop.wanted, outing])

  // copia de siguranță a drumului, dacă aplicația e închisă fără oprire
  useEffect(() => {
    const id = setInterval(saveOpenTrip, 30_000)
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') saveOpenTrip()
    })
    return () => {
      clearInterval(id)
      sub.remove()
    }
  }, [])

  // ---- mod noapte automat ----
  useAutoNight(settings.autoNight, gpsRef)

  const isRecRef = useRef(false)
  isRecRef.current = loop.isRecording
  // La plecare trimitem pe Telegram linkul către video live
  const driveStartLiveSent = useRef(false)
  useEffect(() => {
    if (!loop.isRecording) return
    if (driveStartLiveSent.current) return
    const t = getSettings().telegram
    if (!telegramReady(t)) return
    let cancelled = false
    const started = Date.now()
    const sendDriveLive = () => {
      if (cancelled || !isRecRef.current || driveStartLiveSent.current) return
      const url = publicLiveUrl()
      const waitMore = liveOnRef.current && getSettings().live.tunnel && (linksPendingRef.current || !publicLiveUrl()) && !tunnelErrRef.current
      if (waitMore && Date.now() - started < LINK_WAIT_MS) {
        setTimeout(sendDriveLive, 2000)
        return
      }
      if (!url) return
      driveStartLiveSent.current = true
      markLiveLinkSent(liveLinksRef.current)
      void whereNow().then((g) =>
        alertAsync(
          tr('🏔️ Traseu pornit\n{0}', { 0: liveText() }),
          undefined,
          { event: 'trip', force: true, silent: true, liveUrl: url, location: g, pin: false },
        ),
      )
    }
    const timer = setTimeout(sendDriveLive, 2500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop.isRecording])
  // ---- baterie: sub prag și scos din priză, filmarea se oprește curat ----
  const lowPct = useBatteryLow(settings.minBatteryPct)
  useEffect(() => {
    if (lowPct == null || !loop.wantsRecording.current) return
    const why = tr('baterie {0}%, telefonul nu e la încărcat', { 0: lowPct })
    journalEvent('power', tr('Filmarea oprită: {why}', { why }), 2)
    notify(tr('Filmarea oprită: {why}', { why }), 'error')
    if (!settings.alertsMuted) beepSequence(2)
    noteStop(why)
    stopReason.current = why
    void whereNow().then((g) => alertAsync(tr('🔋 Filmarea oprită: {why}', { why }), undefined, { event: 'recStopped', location: g }))
    stopAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lowPct != null, loop.wanted])

  // ---- OBD-II: sesiunea cu adaptorul (reconectare singură), alertele lui pe Telegram ----
  useEffect(() => {
    // adaptor nou ales (sau alt tip de legătură): sesiunea pornește de la capăt cu el
    if (settings.obd.enabled && settings.obd.address) void obdRestart()
    else void obdStop()
  }, [settings.obd.enabled, settings.obd.address, settings.obd.transport])
  useEffect(() => {
    setObdAlertHandler((text) => {
      void whereNow().then((g) => alertAsync(text, undefined, { event: 'obd', location: g }))
    })
    return () => setObdAlertHandler(null)
  }, [whereNow])
  setTelegramLive({ obdLine: settings.obd.enabled ? obdSummaryLine : null })
  // înregistrarea a pornit (de obicei: mașina a pornit) -> adaptorul OBD e alimentat, reîncercăm acum
  useEffect(() => {
    if (loop.isRecording) obdKick()
  }, [loop.isRecording])

  // ---- proba de filmare din configurare ----
  const probeCam = useRef({ ready, recording: loop.isRecording, start: startAll, stop: stopAll })
  probeCam.current = { ready, recording: loop.isRecording, start: startAll, stop: stopAll }
  useEffect(() => {
    setProbeCamera({
      ready: () => probeCam.current.ready,
      recording: () => probeCam.current.recording,
      start: () => probeCam.current.start(),
      stop: () => probeCam.current.stop(),
    })
    return () => setProbeCamera(null)
  }, [])

  // ---- semnul de viață: dacă aplicația moare cât lucrează, la pornire spunem când și de ce ----
  const working = tracking || loop.isRecording || loop.wanted ? 'offroad' : null
  useEffect(() => {
    if (!working) return markIdle()
    markWorking(working)
    const id = setInterval(() => markWorking(working), 30_000)
    return () => clearInterval(id)
  }, [working])

  // ---- mersul în fundal ----
  // „cerută” și nu doar „se scrie”: cât se reface camera, serviciul trebuie să rămână
  wantsBgCam.current = !camOff && (loop.isRecording || loop.wanted)
  useBackground(working, speed, loop.isRecording, () => tripActive() && tripPausedAt() == null)
  useOffroadCare({ on: true, tracking, recording: loop.isRecording, speed, start: startAll, stop: stopAll, filmable: !camOff && settings.offroad.phoneIn === 'mount' })
  // filmarea oprită în fundal: după ce clipul s-a închis, camera se eliberează pentru alte aplicații
  useEffect(() => {
    if (!bgCam || loop.isRecording || frontLoop.isRecording) return
    const t = setTimeout(() => {
      if (!loop.wantsRecording.current) setBgCam(false)
    }, 3000)
    return () => clearTimeout(t)
  }, [bgCam, loop.isRecording, frontLoop.isRecording, loop.wantsRecording])

  // ---- trecerea pe 1080p la cald (și înapoi după răcire) ----
  // Nu lăsăm reconfigurarea să taie înregistrarea din mers: oprim filmarea, așteptăm să se închidă
  // segmentul (fișierul finalizat), abia apoi schimbăm rezoluția și pornim din nou.
  const wantHot = thermalOn && thermal.level >= 1
  // plafonul schimbă ceva doar peste 1080p sau cu stabilizarea pornită; altfel nu oprim filmarea degeaba
  const hotMatters = Math.min(coldTarget.width, coldTarget.height) > 1080 || (settings.sensors.stabilization && !isDual)
  // un singur mesaj de eroare, când telefonul chiar s-a încins (peste 45 °C); 1080p doar dacă rezoluția coboară cu adevărat.
  // La „urgență” vorbește oprirea de mai jos, dacă e pornită.
  const heatShown = useRef(0)
  useEffect(() => {
    const prev = heatShown.current
    heatShown.current = thermal.level
    if (thermal.level < 1) clearAlert('thermal_warn')
    if (thermal.level <= prev || (thermal.level >= 4 && settings.thermal.stopAtCritical && loop.isRecording)) return
    const drops = thermalOn && Math.min(coldTarget.width, coldTarget.height) > 1080
    const tc = thermal.tempC != null ? ` (${num(thermal.tempC)} °C)` : ''
    const short = tr(drops ? HUD.thermalHot1080 : HUD.thermalHot, { tc })
    hudAlert('thermal_warn', short, {
      tone: 'error',
      detail: drops
        ? tr('Telefonul s-a încins{tc}. Filmarea trece singură pe 1080p și revine la rezoluția aleasă după ce se răcește. Mută-l din soare sau îndreaptă ventilația spre el.', { tc })
        : tr('Telefonul s-a încins{tc}. Mută-l din soare sau îndreaptă ventilația spre el.', { tc }),
      fallback: () => notify(short, 'error'),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thermal.level])
  const hotSwitch = useRef<{ target: boolean; phase: 'stopping' | 'restart' } | null>(null)
  useEffect(() => {
    if (hotSwitch.current || wantHot === thermalHot) return
    const rec = loop.isRecording || frontLoop.isRecording
    if (!rec || !hotMatters) {
      setThermalHot(wantHot)
      return
    }
    hotSwitch.current = { target: wantHot, phase: 'stopping' }
    journalEvent('thermal', wantHot ? tr('Cald: filmarea se oprește și repornește la 1080p') : tr('Răcit: filmarea repornește la rezoluția modului'))
    stopAll()
    // plasă: dacă recorderul nu confirmă oprirea, schimbăm oricum după 4 s
    setTimeout(() => {
      if (hotSwitch.current?.phase === 'stopping') {
        hotSwitch.current.phase = 'restart'
        setThermalHot(hotSwitch.current.target)
      }
    }, 4000)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantHot, thermalHot, hotMatters, loop.isRecording])
  useEffect(() => {
    const sw = hotSwitch.current
    if (!sw) return
    if (sw.phase === 'stopping' && !loop.isRecording && !frontLoop.isRecording) {
      sw.phase = 'restart'
      setThermalHot(sw.target)
      // plasă: camera nu mai raportează „gata” -> cerem oricum filmarea (pornește când e gata)
      setTimeout(() => {
        if (hotSwitch.current !== sw) return
        hotSwitch.current = null
        if (!thermalStopped.current) startAll()
      }, 10_000)
    } else if (sw.phase === 'restart' && thermalHot === sw.target && ready) {
      hotSwitch.current = null
      // între timp a ajuns la „urgență” și s-a oprit: repornirea o face răcirea
      if (!thermalStopped.current) startAll()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop.isRecording, frontLoop.isRecording, thermalHot, ready])

  // ---- protecție termică: la nivel critic oprim curat (segmentul se închide), repornim după răcire ----
  useEffect(() => {
    const t = settings.thermal
    if (thermal.level >= 4 && t.enabled && t.stopAtCritical && loop.isRecording) {
      thermalStopped.current = true
      const why =
        thermal.tempC != null
          ? tr('Telefonul a ajuns la {0} °C (supraîncălzire)', { 0: thermal.tempC.toFixed(1) })
          : tr('Sistemul raportează supraîncălzire de urgență')
      journalEvent('thermal', tr('{why}: înregistrarea oprită în siguranță', { why }), 2)
      // sticky până la răcire (nivel <= 2); textul lung la tap
      hudAlert('thermal_critical', tr(HUD.thermalCritical), {
        detail: tr('{why}: înregistrarea se oprește pentru răcire', { why }),
        fallback: () => notify(tr('{why}: înregistrarea se oprește pentru răcire', { why }), 'info'),
      })
      void whereNow().then((g) =>
        alertAsync(tr('🌡️ Înregistrarea oprită: supraîncălzire\n{why}. Segmentul a fost salvat; înregistrarea repornește automat după răcire.', { why }), undefined, {
          event: 'recStopped',
          location: g,
        }),
      )
      stopReason.current = why
      stopAll()
    } else if (thermal.level <= 2 && thermalStopped.current) {
      clearAlert('thermal_critical')
      // camera nu e gata chiar acum: rămâne de reluat când e (înainte, reluarea se pierdea)
      const again = t.resumeWhenCool && !loop.wanted
      if (again && !ready && !camOff) return
      thermalStopped.current = false
      if (again && ready) {
        journalEvent('thermal', tr('Telefonul s-a răcit: înregistrarea repornește'))
        notify(tr('Telefonul s-a răcit, înregistrarea repornește'))
        startAll()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thermal.level, loop.isRecording, ready])

  // overlay-ul complet pe pagina Live: limita, semnul, culoarea vitezei, motorul, căldura, Supravegherea
  {
    const issues = engineIssues()
    const worst = issues.find((i) => i.severity === 'stop') ?? issues.find((i) => i.severity === 'service') ?? null
    liveExtraRef.current = {
      limit: null,
      speedTint: null,
      sign: null,
      engine: worst ? { sev: worst.severity, text: tr(worst.title) + (worst.value ? ` (${worst.value})` : ''), n: issues.length } : null,
      tempC: thermal.tempC != null ? Math.round(thermal.tempC) : null,
      surv: false,
      muted: settings.alertsMuted,
    }
  }

  // ---- widget + scurtături: overland://action/<toggle|start|stop|save> ----
  useEffect(() => setWidgetRecording(loop.isRecording), [loop.isRecording])
  const actionRef = useRef<(a: string) => void>(() => {})
  actionRef.current = (action: string) => {
    const on = loop.isRecording || loop.wanted
    if (action === 'toggle') {
      if (on) askStopDrive('widget')
      else startAll()
    } else if (action === 'start') {
      if (!on) startAll()
    } else if (action === 'stop') {
      if (on) askStopDrive('widget')
    } else if (action === 'save') {
      if (loop.isRecording) saveAll('Widget')
      else {
        // aplicația abia s-a deschis: pornim și salvăm imediat ce merge
        saveOnStart.current = true
        startAll()
      }
    } else if (action === 'quit' || action === 'closed') {
      // „Oprește” din notificare sau aplicația închisă din lista de recente; traseul rămâne deschis
      cancelStop()
      if (on) stopDrive(action === 'closed' ? 'closed' : 'notification')
    }
  }
  const saveOnStart = useRef(false)
  useEffect(() => {
    if (!loop.isRecording || !saveOnStart.current) return
    saveOnStart.current = false
    const t = setTimeout(() => saveAll('Widget'), 600)
    return () => clearTimeout(t)
  }, [loop.isRecording, saveAll])
  const pendingAction = useRef<string | null>(null)
  useEffect(() => {
    const handle = (url: string | null | undefined) => {
      const m = url ? /^overland:\/\/action\/(\w+)/.exec(url) : null
      if (m) pendingAction.current = m[1]
      // doar în APK-ul de probă: testele de pe emulator schimbă orientarea fără să piardă ecranul deschis
      const side = DEV_TOOLS && url ? /^overland:\/\/screen\/(portrait|landscape|flipped)$/.exec(url) : null
      if (side) updateSettings((x) => ({ ...x, orientation: side[1] as ScreenSide }))
    }
    Linking.getInitialURL().then(handle).catch(() => {})
    const sub = Linking.addEventListener('url', (e) => handle(e.url))
    const ios = takePendingAction()
    if (ios) pendingAction.current = ios
    const off = onQuickAction((a) => (pendingAction.current = a))
    return () => {
      sub.remove()
      off()
    }
  }, [])
  // acțiunile se execută doar cu camera gata (la pornire la rece mai durează o secundă)
  useEffect(() => {
    const t = setInterval(() => {
      const a = pendingAction.current
      if (!a) return
      if (a === 'quit' || a === 'closed') {
        // oprirea nu așteaptă camera
      } else if (cameraIsOff()) {
        // cerut de tine din widget: pornește și camera
        if (a !== 'stop') return setCameraOff(false)
      } else if (!ready) return
      pendingAction.current = null
      actionRef.current(a)
    }, 400)
    return () => clearInterval(t)
  }, [ready])

  // problemă gravă la motor (supraîncălzire, ulei, rateuri…): 5 bipuri lipite și tari, o singură secvență pe problemă
  useEffect(() => {
    setEngineCriticalHandler(() => {
      const st = getSettings()
      if (st.alertsMuted && !st.obd.criticalBeepsOverMute) return
      beepSequence(5)
    })
    return () => setEngineCriticalHandler(null)
  }, [])

  // ---- acțiuni ----
  const [flash, setFlash] = useState(false)
  const takePhoto = useCallback(async () => {
    if (cameraIsOff()) {
      notify(tr('Camera e oprită'), 'info')
      return
    }
    // imediat după pornirea camerei (sau cât se schimbă rezoluția) nu are cine face poza
    if (!engineRef.current.ready) {
      notify(tr('Camera pornește, mai încearcă o dată'), 'info')
      return
    }
    setFlash(true)
    setTimeout(() => setFlash(false), 120)
    debugLog('D', 'cameră', 'poză cerută')
    // locul din clipa apăsării: poza și salvarea ei mai țin o secundă, iar mașina merge
    const spot = spotNow(orientRef.current.heading)
    if (isDual) {
      // fără output de poze pe camera din spate: salvăm imaginea preview-ului
      try {
        const view = backPreviewView.current
        if (!view || Platform.OS !== 'android') throw new Error(tr('în modul Spate + Față fotografiile sunt disponibile doar pe Android'))
        const img = await view.takeSnapshot()
        const path = await img.saveToTemporaryFileAsync('jpg', 92)
        const at = Date.now()
        const kept = await keepFile(path, { offroad: true })
        savePhotoMeta(kept.path, at)
        notify(tr('Poză salvată din preview ({width}×{height})', { width: img.width, height: img.height }), 'save')
        void addPhotoPlace(kept.path, spot)
      } catch (e) {
        console.warn('Eroare la poză', e)
        if (cameraIsOff()) notify(tr('Poza nu s-a mai făcut: camera a fost oprită'), 'info')
        else notify(tr('Eroare la poză: {message}', { message: errorText(e) }), 'error')
      }
      return
    }
    setPhotoBusy(true)
    try {
      const at = Date.now()
      const file = await photoOutput.capturePhotoToFile({ flashMode: 'off', enableShutterSound: false }, {})
      const kept = await keepFile(file.filePath, { offroad: true })
      // poziția, viteza, semnul și OBD-ul din clipa pozei: overlay-ul se alege la export
      savePhotoMeta(kept.path, at)
      notify(tr('Poză salvată ({width}×{height})', { width: file.width, height: file.height }), 'save')
      void addPhotoPlace(kept.path, spot)
    } catch (e) {
      console.warn('Eroare la poză', e)
      if (cameraIsOff()) notify(tr('Poza nu s-a mai făcut: camera a fost oprită'), 'info')
      else notify(tr('Eroare la poză: {message}', { message: errorText(e) }), 'error')
    } finally {
      setPhotoBusy(false)
    }
  }, [photoOutput, isDual])

  const save = useCallback(
    (reason: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
      saveAll(reason)
    },
    [saveAll],
  )

  const cycle = useMemo(() => cameraCycle(options, !!dualPair), [options, dualPair])
  const currentCamKey = isDual ? DUAL_KEY : option?.key ?? ''
  const camLabel = isDual ? tr('Spate + Față') : option?.short ?? tr('Cameră')
  const cycleCamera = useCallback(() => {
    if (cycle.length < 2) {
      if (dualPair === null) notify(tr('Față + spate simultan nu este disponibil aici. {0}', { 0: dualUnsupportedReason() ?? '' }).trim(), 'info')
      return
    }
    const next = cycle[(cycle.indexOf(currentCamKey) + 1) % cycle.length]
    // ultimul pas al ciclului: pe telefoanele fără față + spate simultan spunem de ce lipsește
    if (dualPair === null && cycle.indexOf(next) === 0) {
      notify(tr('Față + spate simultan nu este suportat pe acest telefon. {0}', { 0: dualUnsupportedReason() ?? '' }).trim(), 'info')
    }
    updateMode(mode.id, { cameraKey: next })
    const label = next === DUAL_KEY ? tr('Spate + Față') : options.find((o) => o.key === next)?.label ?? next
    notify(tr('Cameră: {label}', { label }))
  }, [cycle, currentCamKey, mode.id, options, dualPair])
  const toggleMic = useCallback(() => {
    if (!mic.hasPermission) {
      notify(tr('Aplicația nu are acces la microfon (din setările telefonului)'), 'error')
      return
    }
    const next = !mode.recordAudio
    updateMode(mode.id, { recordAudio: next })
    notify(next ? tr('Microfon pornit') : tr('Fără sunet'))
  }, [mic.hasPermission, mode.id, mode.recordAudio])
  // intervalul real al sesiunii (după output-uri), plafonat la 3x afișat în useCameraEngine
  const zi = engine.zoomInfo
  const zoomRange = useMemo<ZoomRange | null>(
    () => (zi ? { min: zi.min, max: zi.max, scale: zi.scale } : null),
    [zi?.min, zi?.max, zi?.scale],
  )
  const commitZoom = useCallback(
    (z: number) => {
      if (!zoomKey) return
      engine.setZoomNow(z)
      updateSettings((x) => ({ ...x, zoom: { ...x.zoom, [zoomKey]: Math.round(z * 100) / 100 } }))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoomKey, engine.setZoomNow],
  )
  // un zoom salvat înainte de limita de 3x coboară la maxim
  useEffect(() => {
    if (zoomRange && zoom > zoomRange.max + 0.01) commitZoom(zoomRange.max)
  }, [zoomRange, zoom, commitZoom])
  const isRecording = loop.isRecording || frontLoop.isRecording
  const onRecord = () => {
    if (camOff && tracking) return notify(tr('Traseul se înregistrează deja, fără video. Pentru filmare pornește camera.'), 'info')
    // „vreau să înregistrez” contează ca pornit: un al doilea tap oprește, nu se pierde
    if (isRecording || loop.wantsRecording.current) return askStopDrive('rec')
    setCameraOff(false)
    if (!ready && !batteryLow()) notify(tr('Camera pornește; înregistrarea începe imediat ce este pregătită'))
    startAll()
  }
  const onCameraPower = () => {
    const next = !cameraIsOff()
    setCameraOff(next)
    // camera pornită înseamnă și înregistrare: degeaba ar merge doar imaginea
    if (!next) startAll()
    const text = next ? tr('Camera e oprită') : tr('Camera pornește și înregistrează')
    journalEvent('mode', text)
    notify(text)
  }
  const onSave = () => save('Buton') // i18n-ignore: motivul salvat în date
  // imaginea din mijlocul busolei Offroad: aceeași cameră, aceleași comenzi
  const lens = useLens()
  const lensBox = lens ? { position: 'absolute' as const, left: lens.x, top: lens.y, width: lens.size, height: lens.h ?? lens.size } : null
  useEffect(() => {
    cameraActions.current = { record: onRecord, switchCamera: cycleCamera, photo: () => void takePhoto(), save: onSave, mic: toggleMic, power: onCameraPower, zoom: commitZoom }
    setCameraLive({
      recording: isRecording,
      startedAt: loop.segmentStartedAt,
      savingUntil: loop.savingUntil,
      camera: camLabel,
      micOn: audio,
      off: camOff,
      parking: false,
      zoom,
      aspect: Math.max(videoTarget.width, videoTarget.height) / Math.min(videoTarget.width, videoTarget.height),
      road: device?.position !== 'front',
      zoomRange,
    })
  })
  useEffect(
    () => () => {
      cameraActions.current = null
      setCameraLive(null)
    },
    [],
  )

  // fără o gaură prin care să se vadă, preview-ul rămâne montat, dar ascuns sub ecranul de deasupra
  return (
    <View style={styles.fill}>
      {/* Preview-urile stau montate tot timpul, în același loc din arbore: remontarea lor (rotire, revenire din
          fundal) schimba surfaceProvider-ul în timpul sesiunii și lăsa imaginea neagră. TextureView: rotația vine
          din Preview.targetRotation, deci și un flux fără transformarea camerei iese drept */}
      <NativePreviewView
        style={lensBox ?? StyleSheet.absoluteFill}
        previewOutput={backPreview}
        resizeMode={lensBox ? 'cover' : 'contain'}
        implementationMode="compatible"
        hybridRef={backPreviewRef}
      />
      {isDual && (
        <View pointerEvents="none" style={[styles.pipFrame, lens ? lensPip(lens) : styles.pipHidden]}>
          <NativePreviewView style={StyleSheet.absoluteFill} previewOutput={frontPreview} resizeMode="cover" implementationMode="compatible" hybridRef={frontPreviewRef} />
        </View>
      )}
      {/* acoperă ultima imagine, care ar rămâne înghețată */}
      {camOff && !lensBox && <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0b0d10' }]} />}
      {flash && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }]} />}
    </View>
  )
}

/** camera din față (dual) în imaginea rotundă: jos la mijloc, unde cercul are loc pentru ea */
const lensPip = (l: LensRect) => {
  // pe tot ecranul stă în dreapta sus, ca pe ecranul camerei
  if (l.h) return { left: l.x + l.size * 0.68, top: l.y + l.h * 0.14, width: l.size * 0.28, height: Math.min(l.h * 0.22, l.size * 0.21) }
  const width = l.size * 0.3
  return { left: l.x + (l.size - width) / 2, top: l.y + l.size * 0.7, width, height: l.size * 0.22 }
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  center: { alignItems: 'center', justifyContent: 'center' },
  msg: { color: '#aaa', fontSize: 16 },
  pipFrame: { position: 'absolute', overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', borderRadius: 10, backgroundColor: '#111' },
  pipHidden: { right: 0, bottom: 0, width: 90, height: 120 },
})
