import { Ionicons } from '@expo/vector-icons'
import { type ComponentProps, type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CameraOffDash, useOffView } from '../components/CameraOff'
import { HorizonLevel } from '../components/hud/HorizonLevel'
import { EngineAlert } from '../components/obd/EngineAlert'
import { OffroadOptions } from '../components/offroad/OffroadSettings'
import { Backdrop, HazardRule } from '../components/offroad/Backdrop'
import { bodyFont, capsOf, CardDecor, cardOf, numFont, roundOf, themed, useOffroadTheme } from '../components/offroad/theme'
import { Compass, HOLE } from '../components/offroad/Compass'
import { NavSheet } from '../components/nav/NavSheet'
import { PeakIcon } from '../components/nav/Sights'
import { CarChoice } from '../components/offroad/CarChoice'
import { tiltWidth } from '../components/offroad/Inclinometer'
import { LensControls, LensZoom } from '../components/offroad/LensControls'
import { type Metric, MetricDetail, Telemetry, TiltChart } from '../components/offroad/Telemetry'
import { TiltFloats, TiltRow, TiltSlot, useTiltMoved } from '../components/offroad/TiltGauges'
import { MapScreen } from '../components/offroad/MapScreen'
import { OffroadMap } from '../components/offroad/OffroadMap'
import { WayArrows } from '../components/offroad/WayArrows'
import { WayCamera } from '../components/offroad/WayCamera'
import { TrailHistory } from '../components/offroad/History'
import { MapDownloads, NavDownload } from '../components/offroad/MapDownloads'
import { Sheet } from '../components/offroad/Sheet'
import { colors, TextButton, ToggleRow } from '../components/ui'
import { useMapTheme } from '../hooks/useMapTheme'
import { useOffroadState } from '../hooks/useOffroad'
import { useOrientationSensors } from '../hooks/useOrientationSensors'
import type { GpsFix } from '../hooks/useLocation'
import {
  askFinish,
  currentCarTilt,
  hushTilt,
  currentFour,
  currentGuide,
  currentTrail,
  deleteObstacle,
  deletePlace,
  fmtDist,
  fourText,
  goToPlace,
  listObstacles,
  listPlaces,
  loadOffroad,
  markObstacle,
  markPlace,
  type MyPlace,
  obstacleInfo,
  OBSTACLES,
  offroadFix,
  placeInfo,
  PLACES,
  pointToPlace,
  readTrail,
  restingSince,
  savedTrails,
  saveZero,
  shareTrail,
  startBacktrack,
  startFollow,
  startTrail,
  stopBacktrack,
  type TiltState,
  type TrailInfo,
  trailsNear,
  watchTilt,
  wayBackwards,
  wayGoal,
  wayLeft,
  wayText,
} from '../lib/offroad'
import { distM, type LatLon, type TrailPoint } from '../lib/offroadCore'
import { notify } from '../lib/events'
import { cameraActions, type LensRect, setLens, useCameraLive } from '../lib/lens'
import { tileMode } from '../lib/offroadTiles'
import { offroadTilt, offroadTiltAlert, updateSettings, useSettings } from '../lib/settings'
import { carName } from '../lib/offroadCar'
import { useOfflineNav } from '../lib/map/offline'
import { navSupported } from '../lib/nav/engine'
import { APP_NAME } from '../lib/variant'
import { useMapBroken, useSteadySource } from '../lib/map/source'
import { locale, t as tr, useLang, windName } from '../i18n'

/** elementul nativ al unui View */
type ViewRef = ComponentRef<typeof View>
type Icon = ComponentProps<typeof Ionicons>['name']
/** raza hărții din mijlocul busolei, m */
const SCALES = [100, 250, 500, 1000, 2500]
const FIX_STALE_MS = 6000
/** sub viteza asta mașina e oprită; peste a doua, sigur merge (m/s) */
const STILL_MS = 1.5
const DRIVING_MS = 3
/** traseul de acum e abia început: poate vrei să te întorci pe altul */
const FRESH_TRAIL_M = 500
/** după atâta stat propunem oprirea traseului */
const CAMP_MS = 30 * 60_000

/** ce se vede din înclinare: 10 citiri pe secundă, re-randare doar la schimbare de o jumătate de grad */
function useCarTilt(on: boolean): TiltState | null {
  const [t, setT] = useState<TiltState | null>(null)
  useEffect(() => {
    if (!on) return setT(null)
    const unwatch = watchTilt()
    const half = (v: number) => Math.round(v * 2)
    const id = setInterval(() => {
      const n = currentCarTilt()
      setT((p) => (p && n && half(p.roll) === half(n.roll) && half(p.pitch) === half(n.pitch) && p.level === n.level && p.hushed === n.hushed && p.moved === n.moved ? p : n))
    }, 100)
    return () => {
      clearInterval(id)
      unwatch()
    }
  }, [on])
  return t
}

/**
 * Ecranul Offroad: busola mare cu traseul în mijloc, înclinarea mașinii cu avertizare, întoarcerea
 * pe același drum și marcarea obstacolelor. Camera rămâne montată dedesubt și înregistrează.
 */
export function OffroadScreen({ backRef, openNav, onNavOpened, onOpenSettings, onOpenObd }: { /** „Navigație” din meniu */ openNav: boolean; onNavOpened: () => void; /** „înapoi” de pe telefon */ backRef?: { current: (() => boolean) | null }; onOpenSettings: () => void; onOpenObd: () => void }) {
  useLang()
  useOffroadState()
  const insets = useSafeAreaInsets()
  const win = useWindowDimensions()
  const s = useSettings()
  const o = s.offroad
  const c = useOffroadTheme()
  const st = useSt()
  const free = o.phoneIn === 'free'
  const tiltOn = offroadTilt(o)
  // datele mașinii vin prin Bluetooth, deci sunt bune oriunde ar sta telefonul
  const obdOn = s.obd.enabled && o.show.obd

  useEffect(() => {
    // traseul (și filmarea) pornesc doar din buton
    loadOffroad()
    // un traseu în pauză abia citit de pe disc apare imediat
    setNow(Date.now())
  }, [])
  // fără GPS nu vine nicio probă care să re-randeze: verificăm noi cât de veche e ultima
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 2000)
    return () => clearInterval(id)
  }, [])

  const fix = offroadFix()
  const fresh = !!fix && Math.max(now, fix.t) - fix.t < FIX_STALE_MS
  const gpsRef = useRef<GpsFix | null>(null)
  gpsRef.current = fresh ? fix : null
  const orient = useOrientationSensors({ compass: !free, barometer: s.sensors.barometer, fast: true }, gpsRef)
  const tilt = useCarTilt(tiltOn)

  // scara busolei și ce era deschis rămân cum le-ai lăsat
  const scale = Math.max(0, SCALES.indexOf(o.compassM))
  const nextScale = () => updateSettings((x) => ({ ...x, offroad: { ...x.offroad, compassM: SCALES[(scale + 1) % SCALES.length] } }))
  const [sheet, setSheet] = useState<'back' | 'places' | 'mark' | 'obstacles' | 'trails' | 'config' | 'maps' | 'car' | 'nav' | 'sights' | 'data' | null>(null)
  const [metric, setMetric] = useState<Metric | null>(null)
  const [map, setMap] = useState<{ saved: readonly TrailPoint[] | null } | null>(() => (o.view === 'map' ? { saved: null } : null))
  useEffect(() => {
    if (!openNav) return
    setSheet('nav')
    onNavOpened()
  }, [openNav, onNavOpened])

  const lat = fix?.latitude
  const lon = fix?.longitude
  const pos = useMemo<LatLon | null>(() => (lat != null && lon != null ? { lat, lon } : null), [lat, lon])
  const trail = currentTrail()
  const places = listPlaces()
  /** locul spre care nu știm un drum: alegerea merge la navigație sau în linie dreaptă */
  const [navTo, setNavTo] = useState<(LatLon & { name: string }) | null>(null)
  const g = currentGuide()
  const route = useMemo(
    () => (g ? g.guide.ahead() : null),
    // restul drumului se scurtează odată cu poziția
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [g?.guide, pos],
  )
  const obstacles = listObstacles()
  const mapTheme = useMapTheme(gpsRef)
  const marks = useMemo(() => [...obstacles.map((x) => ({ id: x.id, lat: x.lat, lon: x.lon, color: obstacleInfo(x.kind).color })), ...places.map((x) => ({ id: `loc${x.id}`, lat: x.lat, lon: x.lon, color: placeInfo(x.kind).color }))], [obstacles, places])
  // drumul de întoarcere întreg: harta nu are nevoie de el retăiat la fiecare metru
  const back = g?.guide.pts ?? null

  const portrait = win.height > win.width
  const w = win.width - insets.left - insets.right
  const h = win.height - insets.top - insets.bottom
  // tableta are loc pentru mai multe valori și pentru cadrane lângă busolă; se alege singur, după ecran
  const tablet = Math.min(win.width, win.height) >= 600
  /** telefon culcat: comenzile camerei stau pe verticală lângă busolă, sub ea n-au loc */
  const low = !portrait && !tablet
  /** tabletă culcată: busola în mijloc, cu ruliul și tangajul de o parte și de alta */
  const three = !portrait && tablet
  const dial = Math.floor(
    portrait ? (tablet ? Math.min(w - 332, h * 0.44) : Math.min(w - 16, h * (h < 660 ? 0.33 : h < 770 ? 0.36 : 0.4))) : low ? Math.min(h - 56, w * 0.42) : Math.min(h - 176, w - 444),
  )
  /** cât rămâne în stânga și în dreapta busolei, în picioare */
  const flankW = Math.floor((w - 12 - dial - 16) / 2)
  /** ecranele mai late (tabletă, telefon pliabil) țin cadranele lângă busolă, celelalte sub ea */
  const flank = portrait && flankW >= 90
  /** lățimea coloanei cu butoane și mesaje */
  const side = portrait ? w - 20 : three ? Math.floor((w - dial - 36) / 2) : w - dial - 100
  // cadranele nu se derulează și nu se taie: se fac atât cât încap întregi
  const gauge = !tiltOn
    ? 0
    : flank
      ? Math.min(230, flankW)
      : three
        ? tiltWidth(h - 48 - 330, Math.min(250, side))
        : tiltWidth(low ? h - 48 - 84 - 74 : Math.max(h < 660 ? 94 : 118, h - 48 - dial - 118 - 88 - 92), Math.min(low ? 200 : 230, (side - 10) / 2))
  const tiltMoved = useTiltMoved('compass', portrait)

  // imaginea camerei: ecranul e tăiat rotund în mijlocul busolei, iar camera de dedesubt vine sub tăietură
  const cam = useCameraLive()
  // camera oprită nu lasă busola goală: harta îi ia locul, iar panoul cu senzori se deschide peste ecran
  const camOff = !!cam?.off
  const lensOn = o.center === 'camera' && !!cam && !camOff
  const [dash, setDash] = useState(false)
  const offView = useOffView()
  useEffect(() => setDash(camOff && offView !== 'map'), [camOff, offView])
  const root = useRef<ViewRef>(null)
  const dialRef = useRef<ViewRef>(null)
  const [hole, setHole] = useState<LensRect | null>(null)
  const place = useCallback(() => {
    if (!root.current) return
    dialRef.current?.measureLayout(root.current, (x, y, size) => {
      const d = size * HOLE
      setHole((p) => {
        const n = { x: x + (size - d) / 2, y: y + (size - d) / 2, size: d }
        return p && Math.abs(p.x - n.x) + Math.abs(p.y - n.y) + Math.abs(p.size - n.size) < 0.5 ? p : n
      })
    })
  }, [])
  useEffect(place, [place, dial, win.width, win.height, insets.top, insets.left])
  /** imaginea camerei pe tot ecranul, cu săgețile drumului înapoi peste ea */
  const [full, setFull] = useState(o.view === 'camera')
  // un traseu vechi deschis pe hartă nu e o vedere în care să pornească aplicația
  const view = map ? (map.saved ? null : 'map') : full ? 'camera' : 'compass'
  useEffect(() => {
    if (view && view !== o.view) updateSettings((x) => ({ ...x, offroad: { ...x.offroad, view } }))
  }, [view, o.view])
  const camFull = full && !!cam && !camOff
  const lens = useMemo<LensRect | null>(
    () => (camFull ? { x: 0, y: 0, size: win.width, h: win.height } : lensOn ? hole : null),
    [camFull, win.width, win.height, lensOn, hole],
  )
  useEffect(() => setLens(lens), [lens])
  useEffect(() => () => setLens(null), [])

  const navFile = useOfflineNav().file
  /** vârfurile peste imaginea mare a camerei; fără fișierul lor, întâi descărcarea */
  const showSights = () => {
    updateSettings((x) => ({ ...x, nav: { ...x.nav, sights: true } }))
    if (navFile) setFull(true)
    else setSheet('sights')
  }
  /** harta pe tot ecranul: pe mașină, sau pe un traseu salvat */
  const showMap = (saved: readonly TrailPoint[] | null = null) => {
    if (saved && saved.length < 2) return notify(tr('Traseul e încă gol'), 'error')
    setSheet(null)
    setMap({ saved })
  }
  const goBack = (pts?: readonly TrailPoint[]) => {
    // traseul abia a început (de dimineață, la cort): drumul înapoi e probabil unul dintre cele salvate
    if (!pts && (trail?.meter.meters ?? 0) < FRESH_TRAIL_M && savedTrails().length) return setSheet('back')
    const from = pts ?? trail?.pts ?? NONE
    if (startBacktrack(from)) setSheet(null)
    else notify(tr('Traseul e prea scurt ca să te întorci pe el'), 'error')
  }
  const follow = (pts: readonly TrailPoint[]) => {
    if (!startFollow(pts)) return notify(tr('Traseul e încă gol'), 'error')
    setSheet(null)
  }
  const goPlace = (p: MyPlace) => {
    if (goToPlace(p)) return setSheet(null)
    if (!fresh) return notify(tr('Fără semnal GPS: nu știu unde ești acum'), 'error')
    const line = () => pointToPlace(p) && setSheet(null)
    Alert.alert(tr(placeInfo(p.kind).label), tr('Niciun traseu de-al tău nu duce de aici până acolo.'), [
      { text: tr('Nu'), style: 'cancel' },
      ...(navSupported() && navFile
        ? [
            {
              text: tr('Caută un drum pe hartă'),
              onPress: () => {
                setNavTo({ lat: p.lat, lon: p.lon, name: tr(placeInfo(p.kind).label) })
                setSheet('nav')
              },
            },
          ]
        : []),
      { text: tr('Doar direcția'), onPress: line },
    ])
  }
  // nivela apare la intrarea în Offroad cât mașina stă pe loc și se închide singură când pleacă
  const [level, setLevel] = useState(() => tiltOn && !((offroadFix()?.speed ?? 0) > STILL_MS))
  const zero = () => setLevel(true)
  const saveLevel = () => {
    const ok = saveZero()
    if (ok) notify(tr('Înclinometru pus la zero'))
    else notify(tr('Lipsesc datele de la accelerometru'), 'error')
    return ok
  }

  // telefonul nu e fix (sau nu are magnetometru): direcția vine doar din mersul GPS și rămâne ultima când stai
  const gpsHeading = free || orient.hasMag === false
  const lastHdg = useRef<number | null>(null)
  const moving = fresh && fix?.heading != null && (fix.speed ?? 0) > 1
  if (moving) lastHdg.current = fix.heading
  const hdg = gpsHeading ? lastHdg.current : orient.heading
  const alt = orient.altitude ?? (fresh ? fix?.altitude ?? null : null)
  const speed = fresh ? fix?.speed ?? null : null
  const driving = (speed ?? 0) > DRIVING_MS
  useEffect(() => {
    if (driving) setLevel(false)
  }, [driving])
  if (backRef)
    backRef.current = () => {
      if (metric) setMetric(null)
      else if (sheet) setSheet(null)
      else if (level && tiltOn) setLevel(false)
      else if (map) setMap(null)
      else if (camFull) setFull(false)
      else if (dash) setDash(false)
      // acasă, fără traseu: „înapoi” iese din aplicație, ca în orice aplicație
      else if (!trail) return false
      else askFinish()
      return true
    }

  const tiltAlert = offroadTiltAlert(o)
  /** de pe mesaj: ecranul roșu și sunetul tac până revine mașina sub limită */
  const calm = () => {
    hushTilt()
    notify(tr('Oprită doar acum: la următoarea înclinare peste limită pornește iar. De tot se oprește din Setări.'))
  }
  const quiet = () => {
    updateSettings((x) => ({ ...x, offroad: { ...x.offroad, tiltSound: !x.offroad.tiltSound } }))
    notify(o.tiltSound ? tr('Alarma cu sunet e oprită') : s.alertsMuted ? tr('Alarma e pornită, dar alertele aplicației sunt pe mut: nu se aude până nu le pornești') : tr('Alarma cu sunet e pornită: bip de la {0}° în lateral și {1}° la urcare sau coborâre', { 0: o.rollLimit, 1: o.pitchLimit }))
  }

  const four = currentFour()
  // un singur mesaj sub busolă: cel mai important
  const still = trail && !g ? restingSince() : null
  const banner: { text: string; color: string; onPress?: () => void; quiet?: boolean; stop?: boolean } | null =
    tiltAlert && tilt?.level === 2
      ? { text: tr('PERICOL DE RĂSTURNARE'), color: c.bad, onPress: tilt.hushed ? undefined : calm, quiet: true }
      : tilt?.moved
        ? { text: tr('Telefonul stă altfel decât când ai pus înclinometrul la zero. Pune-l la zero și așa, pe loc drept.'), color: c.warn, onPress: zero }
        : tiltOn && !o.zero && tiltAlert && !free
          ? { text: tr('Pune înclinometrul la zero pe loc drept, ca să pornească avertizarea de răsturnare.'), color: c.warn, onPress: zero }
        : tiltAlert && tilt?.level === 1
          ? { text: tr('Atenție la înclinare'), color: c.warn }
          : fresh && four
            ? { text: fourText(four), color: c.warn }
          : !fresh
            ? { text: tr('Fără semnal GPS: traseul și întoarcerea așteaptă'), color: c.warn }
              : still != null && now - still > CAMP_MS
                ? { text: tr('Stai de {0} min. Dacă rămâi aici, apasă Stop: te poți întoarce pe traseu oricând, din orice loc.', { 0: Math.round((now - still) / 60_000) }), color: c.way, onPress: askFinish, stop: true }
                : null

  /** același mesaj, peste harta mare și peste imaginea pe tot ecranul */
  const loud = tiltAlert && tilt?.level === 2
  /** portocaliul temelor nu se desparte de roșul mesajului: butonul ia culoarea cardurilor */
  const calmBtn = loud && c.id !== 'graphite'
  const danger = banner && (banner.quiet || banner.onPress === zero || !banner.onPress) ? { text: banner.text, color: banner.color, strong: loud } : null
  const way = { back: g ? { guidance: fresh ? g.guidance : null, total: g.guide.total } : null, onStart: () => goBack(), onStop: stopBacktrack, onNav: () => setSheet('nav') }

  const setCenter = (center: typeof o.center) => updateSettings((x) => ({ ...x, offroad: { ...x.offroad, center } }))
  const headingFrom = gpsHeading
    ? hdg == null
      ? tr('pornește, ca să aflu direcția')
      : moving
        ? tr('din GPS')
        : tr('ultima direcție din mers')
    : hdg == null
      ? tr('fără busolă')
      : null

  // în mijlocul busolei: camera, harta sau, fără nicio hartă, doar traseul desenat
  const source = useSteadySource(pos)
  const [mapBroken, setMapBroken] = useMapBroken(source, !lensOn)
  const mapOn = !lensOn && !!source && !!pos && !mapBroken
  const middle = Math.round(dial * HOLE)

  // ce stă în colțurile rămase libere în jurul cercului
  const cornerTL = (
    <>
          <Text style={[st.hdg, low && { fontSize: 21, lineHeight: 24 }]}>{hdg != null ? `${Math.round(hdg) % 360}°` : '—'}</Text>
          {hdg != null && <Text style={st.wind}>{windName(hdg)}</Text>}
    </>
  )
  const cornerTR = (
    <>
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={camOff ? tr('Panou cu senzori') : o.center === 'camera' ? tr('Arată harta în busolă') : tr('Arată camera în busolă')}
            onPress={() => (camOff ? setDash(true) : setCenter(o.center === 'camera' ? 'trail' : 'camera'))}
            style={({ pressed }) => [st.round, pressed && { opacity: 0.6 }]}
          >
            <Ionicons name={camOff ? 'speedometer-outline' : o.center === 'camera' ? 'map-outline' : 'videocam-outline'} size={20} color={c.text} />
          </Pressable>
          {/* în landscape cercul e prea aproape de colț: stă în rândul de jos */}
          {!low && (
            <Pressable hitSlop={4} accessibilityRole="button" accessibilityLabel={tr('Navigație')} onPress={() => setSheet('nav')} style={({ pressed }) => [st.round, pressed && { opacity: 0.6 }]}>
              <Ionicons name="search" size={20} color={c.way} />
            </Pressable>
          )}
    </>
  )
  const cornerBL = (
    <>
          {/* în landscape cercul e prea aproape de colț: butonul e pe camera mare */}
          {lensOn && !low && (
            <Pressable hitSlop={4} accessibilityRole="button" accessibilityLabel={tr('Vârfuri pe imaginea camerei')} onPress={showSights} style={({ pressed }) => [st.round, pressed && { opacity: 0.6 }]}>
              <PeakIcon size={22} color={c.way} />
            </Pressable>
          )}
          <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={lensOn ? tr('Camera pe tot ecranul') : tr('Harta pe tot ecranul')} onPress={() => (lensOn ? setFull(true) : showMap())} style={({ pressed }) => [st.round, pressed && { opacity: 0.6 }]}>
            <Ionicons name="expand" size={20} color={c.text} />
          </Pressable>
    </>
  )
  const cornerBR = (
    <>
          {lensOn ? (
            <LensZoom />
          ) : (
            <Pressable hitSlop={8} onPress={nextScale} accessibilityLabel={tr('Schimbă scara hărții')} style={({ pressed }) => [st.scale, pressed && { opacity: 0.6 }]}>
              <Text style={st.scaleText}>{fmtDist(SCALES[scale])}</Text>
            </Pressable>
          )}
    </>
  )
  const ring = (
        <View ref={dialRef} collapsable={false} onLayout={place} style={{ width: dial, height: dial }}>
          {/* cât e deschisă harta mare, cea mică se oprește */}
          {mapOn && !map && (
            <View style={[st.middle, { width: middle, height: middle, borderRadius: middle / 2, left: (dial - middle) / 2, top: (dial - middle) / 2 }]}>
              <OffroadMap compact source={source} theme={mapTheme} pos={pos} heading={hdg} meters={SCALES[scale]} trail={trail?.pts} route={back} obstacles={marks} feet={s.speedUnit === 'mph'} onError={() => setMapBroken(true)} />
            </View>
          )}
          {lensOn && g && (
            <View pointerEvents="none" style={[st.middle, { width: middle, height: middle, borderRadius: middle / 2, left: (dial - middle) / 2, top: (dial - middle) / 2 }]}>
              <WayArrows compact width={middle} height={middle} heading={hdg} guidance={fresh ? g.guidance : null} />
            </View>
          )}
          <Pressable disabled={lensOn} onPress={nextScale} accessibilityLabel={tr('Schimbă scara hărții')}>
            <Compass
              size={dial}
              heading={hdg}
              pos={pos}
              pts={trail?.pts ?? NONE}
              route={route}
              guidance={fresh ? g?.guidance ?? null : null}
              obstacles={obstacles}
              meters={SCALES[scale]}
              hole={lensOn || mapOn}
            />
          </Pressable>
        </View>
  )

  const compass = (
    <View style={{ alignItems: 'center', gap: low ? 0 : 8, width: portrait ? w - 12 : undefined }}>
      {flank ? (
        <View style={{ width: w - 12, height: dial, flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ width: flankW, justifyContent: 'space-between' }}>
            <View pointerEvents="none">{cornerTL}</View>
            {tiltOn && <TiltSlot screen="compass" kind="roll" width={gauge} portrait={portrait} />}
            <View style={{ flexDirection: 'row', gap: 8 }}>{cornerBL}</View>
          </View>
          {ring}
          <View style={{ width: flankW, justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>{cornerTR}</View>
            {tiltOn && <TiltSlot screen="compass" kind="pitch" width={gauge} portrait={portrait} />}
            <View>{cornerBR}</View>
          </View>
        </View>
      ) : (
        <View style={{ width: portrait ? w - 20 : dial, alignItems: 'center' }}>
          {ring}
          <View pointerEvents="none" style={st.cornerTL}>{cornerTL}</View>
          <View style={st.cornerTR}>{cornerTR}</View>
          <View style={st.cornerBL}>{cornerBL}</View>
          <View style={st.cornerBR}>{cornerBR}</View>
        </View>
      )}
      {headingFrom && !low && <Text style={st.onBg}>{headingFrom}</Text>}
      {!low && <LensControls />}
    </View>
  )

  // harta cerută, dar fără de unde să vină: spunem de ce și ce se poate face
  const noMap = lensOn || mapOn || (!pos && !!source) ? null : source && source.kind !== 'online' ? tr('Harta de pe telefon nu s-a putut deschide.') : source ? tr('Harta nu s-a încărcat de pe internet. Cu harta României descărcată în telefon merge și fără semnal.') : tr('Nu ai harta pe telefon și nici internet, deci se vede doar traseul. Descarcă harta României (cam 500 MB), ca să meargă și fără semnal.')

  const bannerView = banner && (
        <View style={[st.banner, { borderColor: banner.color }, loud && { backgroundColor: c.bad }]}>
          <Text style={[st.bannerText, { color: loud ? c.onBad : banner.color }]}>{banner.text}</Text>
          {banner.onPress && (
            <Pressable hitSlop={8} accessibilityRole="button" onPress={banner.onPress} style={({ pressed }) => [st.bannerBtn, calmBtn && { backgroundColor: c.card }, pressed && { opacity: 0.6 }]}>
              <Ionicons name={banner.stop ? 'stop' : !banner.quiet ? 'locate-outline' : 'eye-off-outline'} size={18} color={calmBtn ? c.text : c.onWarn} />
              <Text style={[st.bannerBtnText, calmBtn && { color: c.text }]}>{banner.stop ? tr('Stop') : !banner.quiet ? tr('Pune la zero') : tr('Oprește avertizarea acum')}</Text>
            </Pressable>
          )}
        </View>
  )

  const notices = (
    <>
      {/* drumul înapoi se vede primul; peste el, doar pericolul */}
      {loud && bannerView}
      {g && (
        <View style={st.guide}>
          <CardDecor />
          <Ionicons name={wayBackwards() ? 'return-up-back' : 'navigate'} size={26} color={c.way} />
          <View style={{ flex: 1 }}>
            <Text style={st.guideBig}>
              {fmtDist(wayLeft())} <Text style={st.muted}>{wayGoal()}</Text>
            </Text>
            <Text style={[st.muted, g.guidance?.offRoute && { color: c.warn }]}>
              {fresh ? wayText(hdg) : tr('aștept semnalul GPS')}
            </Text>
          </View>
          <Pressable hitSlop={10} onPress={stopBacktrack} style={st.guideStop}>
            <Text style={st.btnText}>{tr('Oprește')}</Text>
          </Pressable>
        </View>
      )}
      {noMap && (
        <Pressable onPress={() => (source ? setMapBroken(false) : setSheet('maps'))} style={[st.banner, { borderColor: c.warn }]}>
          <Text style={[st.bannerText, { color: c.warn }]}>{noMap}</Text>
          <View style={st.bannerBtn}>
            <Ionicons name={source ? 'refresh' : 'download-outline'} size={18} color={c.onWarn} />
            <Text style={st.bannerBtnText}>{source ? tr('Încearcă din nou') : tr('Descarcă harta')}</Text>
          </View>
        </Pressable>
      )}
      {!loud && bannerView}
    </>
  )

  /** ce ține de înclinare, în afara cadranelor */
  const tiltTools = tiltOn && (
    <View style={{ gap: 12 }}>
      <View style={st.row}>
        <Btn icon="car-sport-outline" text={carName(o.vehicle, tr) ?? tr('Alege mașina')} onPress={() => setSheet('car')} />
        <Btn icon="locate-outline" text={tr('Pune la zero')} onPress={zero} />
        <Btn icon={o.tiltSound ? 'volume-high-outline' : 'volume-mute-outline'} text={o.tiltSound ? tr('Alarmă pornită') : tr('Alarmă oprită')} on={o.tiltSound} onPress={quiet} />
      </View>
      {o.zero && tileMode(o, 'tiltChart') === 'chart' && <TiltChart width={side} rollLimit={o.rollLimit} pitchLimit={o.pitchLimit} />}
    </View>
  )

  const engine = obdOn && (
    <>
      {s.obd.engineAlerts !== false && <EngineAlert inline portrait={portrait} onOpen={onOpenObd} />}
      <Telemetry part="car" width={side} full={tablet} altitude={alt} speed={speed} onOpenObd={onOpenObd} onOpen={setMetric} />
    </>
  )

  const tools = [
    <Btn key="data" icon="stats-chart-outline" text={tr('Teren și drum')} onPress={() => setSheet('data')} />,
    <Btn key="trails" icon="trail-sign-outline" text={tr('Trasee ({0})', { 0: savedTrails().length })} onPress={() => setSheet('trails')} />,
    <Btn key="obstacles" icon="warning-outline" text={tr('Obstacole ({0})', { 0: obstacles.length })} onPress={() => setSheet('obstacles')} />,
    <Btn key="places" icon="location-outline" text={tr('Cort și mașină')} onPress={() => setSheet('places')} />,
    <Btn key="map" icon="map-outline" text={tr('Harta pe tot ecranul')} onPress={() => showMap()} />,
    <Btn
      key="mount"
      icon="phone-portrait-outline"
      text={tr('Telefon în suport')}
      on={!free}
      onPress={() => {
        updateSettings((x) => ({ ...x, offroad: { ...x.offroad, phoneIn: free ? 'mount' : 'free' } }))
        notify(free ? tr('Telefon în suport: ruliul, tangajul și busola sunt pornite') : tr('Telefon liber: fără ruliu, tangaj și avertizare de răsturnare; direcția vine din GPS'))
      }}
    />,
  ]
  const perRow = three ? 2 : 3
  const toolRows = (
    <View style={{ gap: 8 }}>
      {tools.map((_, i) => i % perRow === 0 && <View key={i} style={st.row}>{tools.slice(i, i + perRow)}</View>)}
    </View>
  )

  const rest = (
    <View style={{ gap: 12 }}>
      {notices}
      {engine}
      {toolRows}
      {tiltTools}
    </View>
  )

  const lastTwo = (
    <>
      <Btn icon={trail ? 'stop' : 'play'} text={trail ? tr('Stop') : tr('Traseu')} color={trail ? c.bad : c.ok} big={!low} onPress={() => (trail ? askFinish() : startTrail())} />
      <Btn icon="options" text={tr('Setări')} big={!low} onPress={() => setSheet('config')} />
    </>
  )
  const actions = [
    <View key="1" style={st.row}>
      <Btn icon="warning" text={tr('Obstacol')} color={c.hazard} big={!low} onPress={() => setSheet('mark')} />
      {low && <Btn icon="search" text={tr('Navigație')} color={c.way} onPress={() => setSheet('nav')} />}
      <Btn icon="return-up-back" text={g ? tr('Oprește') : tr('Întoarcere')} color={c.way} big={!low} onPress={() => (g ? stopBacktrack() : goBack())} />
      {!three && lastTwo}
    </View>,
    three && <View key="2" style={st.row}>{lastTwo}</View>,
  ]

  return (
    <View ref={root} collapsable={false} style={[st.fill, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }, lens && { backgroundColor: 'transparent' }]}>
      {!camFull && <Backdrop theme={c.id} w={win.width} h={win.height} lens={hole} open={lensOn} />}
      {!camFull && (
        <>
      {/* bara de sus acoperă și marginile de lângă decupaj */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, height: insets.top + 48, backgroundColor: c.header }} />
      <View style={st.head}>
        <Pressable hitSlop={14} onPress={onOpenSettings} style={st.exit} accessibilityRole="button" accessibilityLabel={tr('Meniu')}>
          <Ionicons name="menu" size={24} color={c.onHead} />
          <Text style={[st.btnText, { color: c.onHead }]}>{tr('Meniu')}</Text>
        </Pressable>
        <Text style={st.title}>{APP_NAME}</Text>
        {trail && (
          <View style={st.rec}>
            <View style={st.recDot} />
            <Text style={[st.muted, { color: c.onHead }]}>{tr('traseu')}</Text>
          </View>
        )}
      </View>
      {c.rule === 'hazard' ? <View style={{ marginLeft: -insets.left, marginRight: -insets.right }}><HazardRule width={win.width} /></View> : c.rule !== c.header && <View style={{ height: 2, backgroundColor: c.rule, marginLeft: -insets.left, marginRight: -insets.right }} />}
      {portrait ? (
        <>
          {/* busola nu se derulează: camera trebuie să rămână sub ea; nici ruliul și tangajul, ca să se vadă mereu */}
          <View style={{ paddingVertical: 8, alignItems: 'center' }}>{compass}</View>
          {tiltOn && !flank && !(tiltMoved.roll && tiltMoved.pitch) && (
            <View style={{ paddingHorizontal: 10, paddingBottom: 8 }}>
              <TiltRow screen="compass" width={gauge} portrait={portrait} />
            </View>
          )}
          <ScrollView style={st.scroll} contentContainerStyle={st.body}>
            {rest}
          </ScrollView>
          <View style={[st.foot, { paddingBottom: insets.bottom + 10 }]}>{actions}</View>
        </>
      ) : three ? (
        <View style={[st.wide, { paddingBottom: insets.bottom }]}>
          <View style={{ width: side, paddingTop: 10 }}>
            {tiltOn && <View style={{ alignItems: 'flex-start' }}><TiltSlot screen="compass" kind="roll" width={gauge} portrait={portrait} /></View>}
            <ScrollView contentContainerStyle={{ paddingVertical: 10, gap: 12 }}>
              {notices}
              {engine}
              {tiltTools}
            </ScrollView>
          </View>
          <View style={{ width: dial, justifyContent: 'center' }}>{compass}</View>
          <View style={{ width: side, paddingTop: 10 }}>
            {tiltOn && <View style={{ alignItems: 'flex-end' }}><TiltSlot screen="compass" kind="pitch" width={gauge} portrait={portrait} /></View>}
            <ScrollView contentContainerStyle={{ paddingVertical: 10 }}>{toolRows}</ScrollView>
            <View style={{ paddingVertical: 8, gap: 8 }}>{actions}</View>
          </View>
        </View>
      ) : (
        <View style={[st.wide, { paddingBottom: insets.bottom }]}>
          <View style={{ width: dial, justifyContent: 'center' }}>{compass}</View>
          <View style={{ justifyContent: 'center' }}>
            <LensControls column tight={h < 376} />
          </View>
          <View style={{ flex: 1 }}>
            {tiltOn && <View style={{ paddingTop: 6 }}><TiltRow screen="compass" width={gauge} portrait={portrait} /></View>}
            <ScrollView contentContainerStyle={{ paddingVertical: 6 }}>{rest}</ScrollView>
            <View style={{ paddingVertical: 8 }}>{actions}</View>
          </View>
        </View>
      )}
      {tiltOn && !map && <TiltFloats screen="compass" portrait={portrait} width={gauge} look="card" tilt={tilt} onPress={() => setSheet('car')} />}
        </>
      )}

      {camFull && !map && (
        <WayCamera
          theme={mapTheme}
          source={source}
          pos={pos}
          heading={hdg}
          altitude={alt}
          speed={speed}
          trail={trail?.pts ?? NONE}
          route={back}
          obstacles={marks}
          portrait={portrait}
          way={way}
          tilt={tiltOn ? tilt : undefined}
          alert={danger}
          onSights={() => setSheet('sights')}
          onMark={() => setSheet('mark')}
          onMap={() => showMap()}
          onClose={() => setFull(false)}
        />
      )}

      {dash && camOff && (
        <CameraOffDash
          car={offView === 'obd'}
          gps={fresh ? fix : null}
          heading={hdg}
          altitude={alt}
          grade={orient.grade}
          alert={danger}
          onPower={() => cameraActions.current?.power()}
          onMap={() => {
            setDash(false)
            showMap()
          }}
          onMenu={onOpenSettings}
          onObd={onOpenObd}
          onClose={() => setDash(false)}
        />
      )}

      {map && (
        <MapScreen
          theme={mapTheme}
          pos={pos}
          heading={hdg}
          altitude={alt}
          speed={speed}
          trail={map.saved ?? trail?.pts ?? NONE}
          route={back}
          obstacles={marks}
          whole={!!map.saved}
          portrait={portrait}
          way={map.saved ? undefined : way}
          tilt={tiltOn && !map.saved ? tilt : undefined}
          alert={danger}
          onMark={() => setSheet('mark')}
          onCamera={cam && !camOff && !map.saved ? () => (setMap(null), setFull(true)) : undefined}
          onSights={() => setSheet('sights')}
          onClose={() => setMap(null)}
        />
      )}

      {sheet === 'mark' && (
        <Sheet title={tr('Ce obstacol e aici?')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <View style={sh.kinds}>
            {OBSTACLES.map((x) => (
              <Pressable
                key={x.kind}
                style={({ pressed }) => [sh.kind, pressed && { opacity: 0.6 }]}
                onPress={() => {
                  markObstacle(x.kind)
                  setSheet(null)
                }}
              >
                <Ionicons name={x.icon as Icon} size={34} color={x.color} />
                <Text style={sh.kindText}>{tr(x.label)}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={sh.muted}>{tr('Se salvează locul în care e mașina acum. Data viitoare ești anunțat când te apropii de el.')}</Text>
        </Sheet>
      )}

      {sheet === 'data' && (
        <Sheet title={tr('Teren și drum')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <Telemetry part="place" width={Math.min(win.width, 620) - 28} full={tablet} altitude={alt} speed={speed} onOpenObd={onOpenObd} onOpen={setMetric} />
        </Sheet>
      )}

      {sheet === 'maps' && (
        <Sheet title={tr('Hărți pe telefon')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <MapDownloads />
        </Sheet>
      )}

      {sheet === 'nav' && (
        <NavSheet
          pos={fresh ? pos : null}
          heading={hdg}
          portrait={portrait}
          bottom={insets.bottom}
          to={navTo}
          onClose={() => {
            setSheet(null)
            setNavTo(null)
          }}
        />
      )}

      {sheet === 'back' && (
        <Sheet title={tr('Pe ce traseu te întorci?')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <BackChoice pos={fresh ? pos : null} now={trail && trail.pts.length > 1 ? trail.meter.meters : null} onNow={() => goBack(trail!.pts)} onPick={(x) => goBack(readTrail(x.start))} onAll={() => setSheet('trails')} />
        </Sheet>
      )}

      {sheet === 'places' && (
        <Sheet title={tr('Cort și mașină')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <Text style={sh.muted}>{tr('Salvează locul în care e telefonul acum. Te duce înapoi pe drumurile tale; dacă niciunul nu ajunge acolo, caută pe hartă sau arată direcția.')}</Text>
          <View style={sh.row}>
            {PLACES.map((x) => (
              <Btn key={x.kind} icon={x.icon as Icon} color={x.color} text={x.kind === 'tent' ? tr('Aici e cortul') : tr('Aici e mașina')} onPress={() => markPlace(x.kind)} />
            ))}
          </View>
          {places.map((x) => (
            <View key={x.id} style={sh.item}>
              <Ionicons name={placeInfo(x.kind).icon as Icon} size={24} color={placeInfo(x.kind).color} />
              <View style={{ flex: 1 }}>
                <Text style={sh.itemTitle}>{tr(placeInfo(x.kind).label)}</Text>
                <Text style={sh.muted}>
                  {pos ? `${fmtDist(distM(pos, x))} · ` : ''}
                  {when(x.t)}
                </Text>
              </View>
              <Small icon="navigate-outline" text={tr('Du-mă')} onPress={() => goPlace(x)} />
              <Del title={tr('Ștergi locul?')} onYes={() => deletePlace(x.id)} />
            </View>
          ))}
        </Sheet>
      )}

      {sheet === 'sights' && (
        <Sheet title={tr('Vârfuri și repere')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <Text style={sh.muted}>{!navSupported() ? tr('Versiunea asta a aplicației nu poate arăta vârfurile.') : navFile ? tr('Fișierul e pe telefon. Numele apar în direcția lor, peste imaginea camerei și la orizontul hărții 3D.') : tr('Numele și înălțimile vârfurilor stau în fișierul de navigație, separat de harta României. După descărcare merg și fără semnal.')}</Text>
          {navSupported() && <NavDownload />}
          {navFile && <ToggleRow label={tr('Vârfuri peste imaginea camerei și pe harta 3D')} value={s.nav.sights} onChange={(sights) => updateSettings((x) => ({ ...x, nav: { ...x.nav, sights } }))} />}
          {navFile && !camFull && !map && lensOn && (
            <TextButton
              title={tr('Deschide camera pe tot ecranul')}
              onPress={() => {
                setSheet(null)
                setFull(true)
              }}
            />
          )}
        </Sheet>
      )}

      {sheet === 'car' && (
        <Sheet title={tr('Mașina ta')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <CarChoice open />
        </Sheet>
      )}

      {sheet === 'config' && (
        <Sheet title={tr('Setări Offroad')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <OffroadOptions onOpenObd={onOpenObd} />
          <TextButton title={tr('Toate setările aplicației')} onPress={onOpenSettings} />
        </Sheet>
      )}

      {sheet === 'obstacles' && (
        <Sheet title={tr('Obstacole')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          {!obstacles.length && <Text style={sh.muted}>{tr('Niciun obstacol marcat. Apasă Obstacol când ești lângă unul.')}</Text>}
          {[...obstacles]
            .map((x) => ({ x, d: pos ? distM(pos, x) : null }))
            .sort((a, b) => (a.d ?? 0) - (b.d ?? 0))
            .map(({ x, d }) => (
              <View key={x.id} style={sh.item}>
                <Ionicons name={obstacleInfo(x.kind).icon as Icon} size={24} color={obstacleInfo(x.kind).color} />
                <View style={{ flex: 1 }}>
                  <Text style={sh.itemTitle}>{tr(obstacleInfo(x.kind).label)}</Text>
                  <Text style={sh.muted}>
                    {d != null ? `${fmtDist(d)} · ` : ''}
                    {new Date(x.t).toLocaleDateString(locale())}
                  </Text>
                </View>
                <Del title={tr('Ștergi obstacolul?')} onYes={() => deleteObstacle(x.id)} />
              </View>
            ))}
        </Sheet>
      )}

      {sheet === 'trails' && (
        <Sheet title={tr('Trasee')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          {trail && (
            <View style={sh.item}>
              <View style={{ flex: 1 }}>
                <Text style={sh.itemTitle}>{tr('Traseul de acum')}</Text>
                <Text style={sh.muted}>{fmtDist(trail.meter.meters)}</Text>
              </View>
              <Small icon="share-outline" text="GPX" onPress={() => void shareTrail(trail.pts)} />
            </View>
          )}
          <TrailHistory onMap={showMap} onBacktrack={goBack} onFollow={follow} />
        </Sheet>
      )}

      {level && tiltOn && (
        <HorizonLevel
          onClose={() => setLevel(false)}
          offroad={{
            onZero: saveLevel,
            car: tilt && !tilt.moved ? tr('Acum: ruliu {0}°, tangaj {1}°', { 0: Math.round(tilt.roll), 1: Math.round(tilt.pitch) }) : null,
          }}
        />
      )}

      {metric && (
        <Sheet title={metric.label} onClose={() => setMetric(null)} portrait={portrait} bottom={insets.bottom}>
          <MetricDetail m={metric} width={Math.min(win.width, 620) - 28} minutes={o.chartMin} now={now} />
        </Sheet>
      )}
    </View>
  )
}

const NONE: TrailPoint[] = []

const when = (t: number) => new Date(t).toLocaleString(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit', ...(Date.now() - t > 6 * 86_400_000 && { day: '2-digit', month: 'short' }) })

/** Dimineața la cort: traseele salvate, cel care trece cel mai aproape de tine primul. */
function BackChoice({ pos, now, onNow, onPick, onAll }: { onAll: () => void; pos: LatLon | null; /** m din traseul de acum; null = gol */ now: number | null; onNow: () => void; onPick: (t: TrailInfo) => void }) {
  const [list, setList] = useState<{ info: TrailInfo; d: number | null }[] | null>(null)
  // lista nu se reface la fiecare metru, doar când apare semnalul
  const at = useRef(pos)
  at.current = pos
  const ready = !!pos
  useEffect(() => {
    let live = true
    void trailsNear(at.current).then((x) => live && setList(x))
    return () => {
      live = false
    }
  }, [ready])
  return (
    <View style={{ gap: 4 }}>
      {now != null && <BackRow title={tr('Traseul de acum')} text={fmtDist(now)} onPress={onNow} />}
      {!list && <Text style={sh.muted}>{tr('Caut traseele din apropiere…')}</Text>}
      {list?.slice(0, 15).map(({ info, d }) => (
        <BackRow
          key={info.start}
          title={info.name ?? when(info.start)}
          text={[fmtDist(info.meters), d == null ? null : d < 50 ? tr('ești pe el') : tr('la {0} de tine', { 0: fmtDist(d) })].filter(Boolean).join(' · ')}
          near={d != null && d < 500}
          onPress={() => onPick(info)}
        />
      ))}
      {list && savedTrails().length > 15 && <BackRow title={tr('Toate traseele')} text={String(savedTrails().length)} onPress={onAll} />}
      {!ready && <Text style={sh.muted}>{tr('Fără semnal GPS încă: traseele sunt după dată, nu după distanță.')}</Text>}
    </View>
  )
}

function BackRow({ title, text, near, onPress }: { title: string; text: string; near?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [sh.item, { minHeight: 56 }, pressed && { opacity: 0.6 }]}>
      <Ionicons name="return-up-back" size={24} color={near ? '#37d5ff' : colors.muted} />
      <View style={{ flex: 1 }}>
        <Text style={sh.itemTitle}>{title}</Text>
        <Text style={[sh.muted, near && { color: '#37d5ff' }]}>{text}</Text>
      </View>
    </Pressable>
  )
}

function Btn({ icon, text, onPress, color, big, on }: { icon: Icon; text: string; onPress: () => void; color?: string; big?: boolean; /** comutator: verde cât e activ */ on?: boolean }) {
  const c = useOffroadTheme()
  const st = useSt()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={on == null ? 'button' : 'switch'}
      accessibilityState={on == null ? undefined : { checked: on }}
      style={({ pressed }) => [st.btn, big && st.btnBig, on && st.btnOn, pressed && { opacity: 0.6 }]}
    >
      {!on && <CardDecor />}
      <Ionicons name={icon} size={big ? 26 : 20} color={on ? c.onOk : (color ?? c.text)} />
      {/* un singur cuvânt nu se rupe pe două rânduri: se micșorează */}
      <Text style={[st.btnText, big && { fontSize: 13 }, on && { color: c.onOk }]} numberOfLines={text.includes(' ') ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.2}>
        {text}
      </Text>
    </Pressable>
  )
}

function Small({ icon, text, onPress }: { icon: Icon; text: string; onPress: () => void }) {
  return (
    <Pressable hitSlop={4} onPress={onPress} style={({ pressed }) => [sh.small, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={colors.text} />
      <Text style={sh.smallText}>{text}</Text>
    </Pressable>
  )
}

function Del({ title, onYes }: { title: string; onYes: () => void }) {
  return (
    <Pressable
      hitSlop={8}
      accessibilityLabel={tr('Șterge')}
      onPress={() =>
        Alert.alert(title, undefined, [
          { text: tr('Nu'), style: 'cancel' },
          { text: tr('Șterge'), style: 'destructive', onPress: onYes },
        ])
      }
      style={{ padding: 4 }}
    >
      <Ionicons name="trash-outline" size={20} color={colors.muted} />
    </Pressable>
  )
}

/** foile de peste ecran, în culorile neutre ale meniurilor */
const sh = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 8 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kind: { flexGrow: 1, flexBasis: '30%', minHeight: 92, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 6 },
  kindText: { color: colors.text, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 10, padding: 12 },
  itemTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  small: { alignItems: 'center', minWidth: 40 },
  smallText: { color: colors.muted, fontSize: 10, marginTop: 2 },
})

const useSt = themed((c) =>
  StyleSheet.create({
    fill: { flex: 1, backgroundColor: c.bg[1] },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, height: 48, backgroundColor: c.header },
    exit: { flexDirection: 'row', alignItems: 'center', minHeight: 40, paddingRight: 6 },
    title: { flexShrink: 1, color: c.onHead, fontSize: 19, fontWeight: '700', ...numFont(c), ...capsOf(c) },
    rec: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.trail },
    scroll: { flex: 1, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    body: { padding: 10, paddingBottom: 16, gap: 12 },
    wide: { flex: 1, flexDirection: 'row', gap: 12, paddingHorizontal: 6 },
    middle: { position: 'absolute', overflow: 'hidden' },
    cornerTL: { position: 'absolute', left: 0, top: 0 },
    cornerTR: { position: 'absolute', right: 0, top: 0, gap: 10 },
    cornerBL: { position: 'absolute', left: 0, bottom: 0, gap: 10 },
    cornerBR: { position: 'absolute', right: 0, bottom: 0 },
    round: { width: 40, height: 40, borderRadius: roundOf(c, 40), alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    scale: { height: 36, borderRadius: roundOf(c, 36), paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    scaleText: { color: c.text, fontSize: 13, fontWeight: '700', ...numFont(c) },
    wind: { color: c.onBgMuted, fontSize: 13, fontWeight: '700', ...bodyFont(c) },
    hdg: { color: c.onBg, fontSize: 27, lineHeight: 31, fontWeight: '800', fontVariant: ['tabular-nums'], ...numFont(c) },
    muted: { color: c.muted, fontSize: 12, fontWeight: '500', ...bodyFont(c) },
    onBg: { color: c.onBgMuted, fontSize: 12, fontWeight: '500', ...bodyFont(c) },
    banner: { ...(c.id !== 'graphite' && { backgroundColor: c.card }), borderWidth: 1.5, borderRadius: Math.min(14, c.radius), padding: 10 },
    bannerText: { ...bodyFont(c), fontSize: 14, fontWeight: '700', textAlign: 'center' },
    bannerBtn: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 6, marginTop: 8, borderRadius: Math.min(8, c.radius), backgroundColor: c.warn, paddingHorizontal: 16, paddingVertical: 9 },
    bannerBtnText: { flexShrink: 1, color: c.onWarn, fontSize: 14, fontWeight: '800' },
    guide: { flexDirection: 'row', alignItems: 'center', gap: 12, ...cardOf(c), padding: 12 },
    guideBig: { color: c.text, fontSize: 24, fontWeight: '800', ...numFont(c) },
    guideStop: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: Math.min(8, c.radius), backgroundColor: c.chip, ...(c.id !== 'graphite' && { borderWidth: 1, borderColor: c.border }) },
    row: { flexDirection: 'row', gap: 8 },
    btn: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 3, ...cardOf(c), borderRadius: Math.min(14, c.radius), borderWidth: 1, borderLeftWidth: 1, borderBottomWidth: c.edge?.side === 'bottom' ? 3 : 1, borderColor: c.border, paddingVertical: 8, paddingHorizontal: 4 },
    btnOn: { backgroundColor: c.ok, borderColor: c.ok, borderBottomColor: c.ok },
    btnBig: { minHeight: 64, paddingVertical: 8, backgroundColor: c.chip },
    btnText: { color: c.text, fontSize: 12, fontWeight: '700', textAlign: 'center', ...bodyFont(c) },
    foot: { paddingHorizontal: 10, paddingTop: 10, backgroundColor: c.header },
  }),
)
