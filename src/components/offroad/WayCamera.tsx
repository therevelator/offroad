import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cameraActions, useCameraLive } from '../../lib/lens'
import type { LatLon } from '../../lib/map/geo'
import type { MapSource } from '../../lib/map/source'
import type { MapTheme } from '../../lib/map/style'
import { fmtAlt } from '../../lib/offroad'
import type { TiltState } from '../../lib/offroad'
import type { TrailPoint } from '../../lib/offroadCore'
import { updateSettings, useSettings } from '../../lib/settings'
import { t as tr, useLang } from '../../i18n'
import { useOfflineNav } from '../../lib/map/offline'
import { PeakIcon, Sights } from '../nav/Sights'
import { numFont, roundOf, themed, useOffroadTheme } from './theme'
import { MapDock, type Way } from './HeadingTape'
import { tiltHeight } from './Inclinometer'
import { LensZoom } from './LensControls'
import { Round, Value } from './MapScreen'
import { AlertArea, MiniFloat, MiniSlot, useMiniMoved } from './MiniFloat'
import { MiniMap } from './MiniMap'
import type { MapObstacle } from './OffroadMap'
import { glassWidth, TiltFloats, TiltRow, useTiltMoved } from './TiltGauges'
import { WayArrows } from './WayArrows'

const two = (n: number) => String(n).padStart(2, '0')

/** cât s-a filmat din clipul de acum */
function RecChip() {
  const k = useOffroadTheme()
  const st = useSt()
  const c = useCameraLive()
  const on = !!c?.recording
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!on) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [on])
  if (!c) return null
  const secs = Math.max(0, Math.floor((now - c.startedAt) / 1000))
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? tr('Oprește înregistrarea') : tr('Pornește înregistrarea')}
      onPress={() => cameraActions.current?.record()}
      style={({ pressed }) => [st.rec, pressed && { opacity: 0.6 }]}
    >
      <View style={[st.dot, !on && { backgroundColor: 'transparent', borderWidth: 2, borderColor: k.bad }]} />
      <Text style={st.recText}>{on ? `${two(Math.floor(secs / 60))}:${two(secs % 60)}` : 'REC'}</Text>
    </Pressable>
  )
}

/**
 * Imaginea camerei pe tot ecranul, în Offroad: săgețile drumului înapoi peste ea, o hartă mică în colț și
 * aceeași margine de jos ca la harta mare. Imaginea vine de dedesubt (vezi lib/lens), deci aici fundalul e gol.
 */
export function WayCamera({
  theme,
  source,
  pos,
  heading,
  altitude,
  speed,
  trail,
  route,
  obstacles,
  portrait,
  way,
  tilt,
  alert,
  onSights,
  onMark,
  onMap,
  onClose,
}: {
  theme: MapTheme
  source: MapSource | null
  pos: LatLon | null
  heading: number | null
  altitude: number | null
  /** m/s */
  speed: number | null
  trail: readonly TrailPoint[]
  route: readonly LatLon[] | null
  obstacles: readonly MapObstacle[]
  portrait: boolean
  way: Way
  /** ruliul și tangajul, transparente peste imagine; lipsește = nu se arată (null = încă fără date) */
  tilt?: TiltState | null
  alert?: { text: string; color: string; strong: boolean } | null
  /** descărcarea fișierului cu vârfuri */
  onSights: () => void
  onMark: () => void
  onMap: () => void
  onClose: () => void
}) {
  useLang()
  const c = useOffroadTheme()
  const st = useSt()
  const insets = useSafeAreaInsets()
  const win = useWindowDimensions()
  const live = useCameraLive()
  const { speedUnit, nav } = useSettings()
  // fără fișier nu e nimic de ascuns: butonul rămâne stins și duce la descărcare
  const hasFile = !!useOfflineNav().file
  const sightsOn = nav.sights && hasFile
  const mph = speedUnit === 'mph'
  // culcat, sub 640 butoanele stau pe rând, nu în coloană
  const low = win.height < (win.width > win.height ? 640 : 500)
  const gauge = glassWidth(win.width, win.height)
  const tiltMoved = useTiltMoved('camera', portrait)
  const [tiltTop, setTiltTop] = useState<number | null>(null)
  const shown = (k: 'roll' | 'pitch') => tilt !== undefined && !tiltMoved[k]
  // numele vârfurilor nu intră sub cadrane: în picioare rămân deasupra lor, culcat între ele
  const [padL, padR] = low ? [shown('roll') ? gauge + 6 : 0, shown('pitch') ? gauge + 6 : 0] : [0, 0]
  const roomY = insets.top + (portrait ? 74 : 10)
  const roomH = win.height * (portrait ? 0.45 : 0.55)
  const roomMax = !low && tiltTop != null && (shown('roll') || shown('pitch')) ? Math.max(60, tiltTop - roomY - 6) : roomH
  const miniMoved = useMiniMoved('offroad', portrait)
  // culcat, harta mică lasă loc tangajului de deasupra ei și benzii de jos
  const under = low && shown('pitch') ? win.height - insets.top - insets.bottom - tiltHeight(gauge) - 176 : Infinity
  const inset = Math.round(Math.max(84, Math.min(230, Math.min(win.width, win.height) * 0.36, under)))
  return (
    <View style={StyleSheet.absoluteFill}>
      <Sights width={win.width} height={win.height} pos={pos} heading={heading} altitude={altitude} cover room={{ x: insets.left + 6 + padL, y: roomY, w: win.width - insets.left - insets.right - 12 - padL - padR, h: Math.min(roomH, roomMax) }} max={way.back ? 5 : 8} quiet={!!alert} chipTop={insets.top + 74} onFile={onSights} />
      {way.back && <WayArrows width={win.width} height={win.height} heading={heading} guidance={way.back.guidance} label floor={portrait ? 0.72 : 0.68} roof={portrait ? undefined : 0.3} />}
      {tilt !== undefined && <TiltFloats screen="camera" portrait={portrait} width={gauge} look="light" tilt={tilt} />}
      <View pointerEvents="box-none" style={[st.over, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10, paddingLeft: insets.left + 10, paddingRight: insets.right + 10 }]}>
        <View pointerEvents="box-none" style={st.top}>
          <Round icon="chevron-back" label={tr('Înapoi')} onPress={onClose} />
          <RecChip />
          <View pointerEvents="none" style={st.info}>
            <Value v={speed != null ? String(Math.round(speed * (mph ? 2.23694 : 3.6))) : '—'} unit={mph ? 'mph' : 'km/h'} />
            <Value v={altitude != null ? fmtAlt(altitude) : '—'} unit={tr('altitudine')} />
          </View>
        </View>
        {alert && (
          <AlertArea accessibilityRole="alert" style={[st.alert, { borderColor: alert.color }, alert.strong && { backgroundColor: alert.color }]}>
            <Text style={[st.alertText, { color: alert.strong ? c.onBad : alert.color }]}>{alert.text}</Text>
          </AlertArea>
        )}
        {/* când nu e loc, cadranele urcă pe lângă mesaj; rândul de jos nu iese din ecran */}
        <View pointerEvents="box-none" style={{ flex: 1, minHeight: 0, justifyContent: 'flex-end' }}>
          {tilt !== undefined && <TiltRow screen="camera" width={gauge} portrait={portrait} onTop={setTiltTop} />}
        </View>
        <View pointerEvents="box-none" style={st.bottom}>
          <View pointerEvents="box-none" style={{ gap: 8, alignItems: 'flex-start', flexDirection: low ? 'row' : 'column' }}>
            <Round icon="warning" color={c.hazard} label={tr('Marchează un obstacol')} onPress={onMark} />
            <Round icon="camera" label={tr('Fă o poză')} onPress={() => cameraActions.current?.photo()} />
            <Round icon={live && live.savingUntil > Date.now() ? 'checkmark' : 'bookmark'} label={tr('Salvează clipul')} onPress={() => cameraActions.current?.save()} />
            <Round
              art={<PeakIcon size={28} color={sightsOn ? c.way : c.muted} />}
              label={sightsOn ? tr('Ascunde vârfurile și reperele') : tr('Arată vârfurile și reperele')}
              onPress={() => {
                updateSettings((x) => ({ ...x, nav: { ...x.nav, sights: !sightsOn } }))
                if (!hasFile) onSights()
              }}
            />
            <LensZoom />
          </View>
          {!miniMoved && <MiniSlot screen="offroad" width={low ? inset * 1.3 : inset} height={inset} />}
        </View>
        <MapDock heading={heading} way={way} wide={!portrait} />
      </View>
      <MiniFloat screen="offroad" portrait={portrait} onPress={onMap}>
        {(width, height, touch) => (
          <MiniMap width={width} height={height} source={source} theme={theme} pos={pos} heading={heading} trail={trail} route={route} obstacles={obstacles} feet={mph} touch={touch} />
        )}
      </MiniFloat>
    </View>
  )
}

const useSt = themed((c) =>
  StyleSheet.create({
    over: { ...StyleSheet.absoluteFill, gap: 10 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    info: { flexShrink: 1, marginLeft: 'auto', flexDirection: 'row', gap: 10, backgroundColor: c.panel, borderRadius: Math.min(14, c.radius + 2), paddingHorizontal: 12, paddingVertical: 6 },
    rec: { height: 54, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.panel, borderRadius: roundOf(c, 54), paddingHorizontal: 16 },
    dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: c.bad },
    recText: { color: c.text, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'], ...numFont(c) },
    bottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
    alert: { alignSelf: 'center', maxWidth: 620, borderWidth: 1.5, borderRadius: 12, backgroundColor: c.panel, paddingHorizontal: 16, paddingVertical: 10 },
    alertText: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  }),
)
