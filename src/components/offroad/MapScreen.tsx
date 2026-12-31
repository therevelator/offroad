import { Ionicons } from '@expo/vector-icons'
import { type ComponentProps, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { boxOf, inRomania, type LatLon } from '../../lib/map/geo'
import { useOfflineMap, useOfflineNav } from '../../lib/map/offline'
import { RELIEF_CREDIT, useRelief, useSteadySource } from '../../lib/map/source'
import { GRADES, lightMap, type MapTheme, PALETTES } from '../../lib/map/style'
import { fmtAlt } from '../../lib/offroad'
import type { TiltState } from '../../lib/offroad'
import type { TrailPoint } from '../../lib/offroadCore'
import { updateSettings, useSettings } from '../../lib/settings'
import { t as tr, useLang, windName } from '../../i18n'
import { MapSights, type MapView3D, PeakIcon } from '../nav/Sights'
import { ChoiceRow, colors } from '../ui'
import { roundOf, themed, useOffroadTheme } from './theme'
import { MapDock, type Way } from './HeadingTape'
import { MapDownloads } from './MapDownloads'
import { type MapObstacle, OffroadMap, type OffroadMapRef } from './OffroadMap'
import { Sheet } from './Sheet'
import { glassWidth, TiltFloats, TiltRow, useTiltMoved } from './TiltGauges'

type Icon = ComponentProps<typeof Ionicons>['name']

/**
 * Harta offroad pe tot ecranul: urmează mașina sau arată un traseu întreg. Butoanele sunt mari, pentru
 * apăsat din mers pe drum prost.
 */
export function MapScreen({
  theme,
  pos,
  heading,
  altitude,
  speed,
  trail,
  painted,
  route,
  obstacles,
  whole = false,
  portrait,
  way,
  tilt,
  alert,
  onMark,
  onCamera,
  onSights,
  focus = null,
  onPlace,
  onPlaces,
  onClose,
}: {
  theme: MapTheme
  pos: LatLon | null
  heading: number | null
  altitude: number | null
  /** m/s */
  speed: number | null
  trail: readonly TrailPoint[]
  /** traseul colorat, vezi OffroadMap */
  painted?: ComponentProps<typeof OffroadMap>['painted']
  route: readonly LatLon[] | null
  obstacles: readonly MapObstacle[]
  /** deschisă pentru un traseu salvat: întâi traseul întreg, nu mașina */
  whole?: boolean
  portrait: boolean
  /** pe mașină: busola-bandă și drumul înapoi, la marginea de jos */
  way?: Way
  /** ruliul și tangajul, transparente peste hartă; lipsește = nu se arată (null = încă fără date) */
  tilt?: TiltState | null
  /** pericolul care nu are voie să rămână ascuns sub hartă */
  alert?: { text: string; color: string; strong: boolean } | null
  /** lipsește la un drum încheiat: nu ești acolo ca să marchezi */
  onMark?: () => void
  /** trece pe imaginea camerei; lipsește când camera e oprită */
  onCamera?: () => void
  /** descărcarea fișierului cu vârfuri; lipsește în afara modului Offroad, unde vârfurile nu se arată */
  onSights?: () => void
  /** un loc salvat de arătat, în loc de mașină; un obiect nou duce iar harta acolo */
  focus?: LatLon | null
  /** salvează locul de acum; lipsește la un drum încheiat */
  onPlace?: () => void
  onPlaces?: (ids: string[]) => void
  onClose: () => void
}) {
  useLang()
  const c = useOffroadTheme()
  const st = useSt()
  const insets = useSafeAreaInsets()
  /** telefon culcat: butoanele stau pe rând, ca să rămână loc de hartă */
  const win = useWindowDimensions()
  // culcat, sub 640 butoanele stau pe rând, nu în coloană
  const low = win.height < (win.width > win.height ? 640 : 500)
  const gauge = glassWidth(win.width, win.height)
  const moved = useTiltMoved('map', portrait)
  /** culcat, cadranele stau la înălțimea etichetelor: vârfurile rămân între ele */
  const aside = (k: 'roll' | 'pitch') => (low && tilt !== undefined && !moved[k] ? gauge + 6 : 0)
  const s = useSettings()
  const mph = s.speedUnit === 'mph'
  const map3d = s.offroad.map3d
  const offline = useOfflineMap()
  const relief = useRelief()
  const map = useRef<OffroadMapRef>(null)
  const start = useMemo(() => (whole ? boxOf(trail) : null), [whole, trail])
  const [follow, setFollow] = useState(!whole && !focus)
  useEffect(() => {
    if (focus) setFollow(false)
  }, [focus])
  const headingUp = !s.offroad.mapView.north
  const setHeadingUp = (up: boolean) => updateSettings((x) => ({ ...x, offroad: { ...x.offroad, mapView: { ...x.offroad.mapView, north: !up } } }))
  const [center, setCenter] = useState<LatLon | null>(null)
  const [sheet, setSheet] = useState<'maps' | 'legend' | null>(null)
  const [broken, setBroken] = useState(false)
  const [hideOffer, setHideOffer] = useState(false)
  // mutată cu degetul, harta se alege după locul la care te uiți
  const at = follow ? pos : center ?? focus ?? (start ? { lat: (start[1] + start[3]) / 2, lon: (start[0] + start[2]) / 2 } : pos)
  const source = useSteadySource(at)
  useEffect(() => setBroken(false), [source])
  // cât loc ia marginea de jos, ca mașina de pe hartă să rămână deasupra ei
  const [dock, setDock] = useState(0)
  const offer = source?.kind === 'online' && !offline.file && !offline.job && !hideOffer && (!at || inRomania(at))

  // vârfurile de la orizont: aceeași alegere ca pe camera din Offroad
  const hasPeaks = !!useOfflineNav().file
  const peaksOn = s.nav.sights && hasPeaks
  const [asked, setAsked] = useState(0)
  useEffect(() => {
    if (!asked) return
    const id = setTimeout(() => setAsked(0), 12_000)
    return () => clearTimeout(id)
  }, [asked])
  const showPeaks = !!onSights && !whole
  const quiet = !!alert || broken || offer
  const over = useCallback(
    (view: MapView3D) => <MapSights view={view} pos={pos} altitude={altitude} left={insets.left + 6 + aside('roll')} right={insets.right + 6 + aside('pitch')} below={low} chipTop={insets.top + 74} asked={asked > 0} />,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos, altitude, insets.left, insets.right, insets.top, low, asked, gauge, tilt === undefined, moved.roll, moved.pitch],
  )

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: PALETTES[theme].land }]}>
      {source && (
        <OffroadMap
          ref={map}
          source={source}
          theme={theme}
          pos={pos}
          heading={heading}
          follow={follow}
          headingUp={headingUp && follow}
          trail={trail}
          painted={painted}
          route={route}
          obstacles={obstacles}
          feet={mph}
          tilted={map3d && !whole}
          start={start}
          aim={focus}
          onPlaces={onPlaces}
          below={way && dock ? dock + insets.bottom + 10 : 0}
          onPan={() => setFollow(false)}
          onCenter={setCenter}
          onError={() => setBroken(true)}
          over={showPeaks && !quiet ? over : undefined}
        />
      )}

      {tilt !== undefined && <TiltFloats screen="map" portrait={portrait} width={gauge} look={lightMap(theme) ? 'dark' : 'light'} tilt={tilt} />}

      <View pointerEvents="box-none" style={[st.over, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10, paddingLeft: insets.left + 10, paddingRight: insets.right + 10 }]}>
        <View pointerEvents="box-none" style={st.top}>
          <Round icon="chevron-back" label={tr('Înapoi')} onPress={onClose} />
          {pos ? <View style={st.info}>
            <Value v={speed != null ? String(Math.round(speed * (mph ? 2.23694 : 3.6))) : '—'} unit={mph ? 'mph' : 'km/h'} />
            <Value v={altitude != null ? fmtAlt(altitude) : '—'} unit={tr('altitudine')} />
            {!way && <Value v={heading != null ? `${Math.round(heading) % 360}°` : '—'} unit={heading != null ? windName(heading) : tr('direcție')} />}
          </View> : <View style={{ flex: 1 }} />}
          <Round icon="layers-outline" label={tr('Hărți offline')} onPress={() => setSheet('maps')} />
        </View>

        {alert && (
          <View accessibilityRole="alert" style={[st.alert, { borderColor: alert.color }, alert.strong && { backgroundColor: alert.color }]}>
            <Text style={[st.alertText, { color: alert.strong ? c.onBad : alert.color }]}>{alert.text}</Text>
          </View>
        )}

        {!source ? (
          <Note text={tr('Nicio hartă pentru locul ăsta, iar internetul lipsește. Traseul și întoarcerea merg și fără ea.')} action={tr('Hărți offline')} onPress={() => setSheet('maps')} />
        ) : broken ? (
          <Note text={tr('Harta nu s-a putut încărca.')} action={tr('Hărți offline')} onPress={() => setSheet('maps')} />
        ) : (
          // un singur mesaj odată: două ar acoperi ruliul și tangajul
          offer && !alert && <Note text={tr('Harta vine acum prin internet, fără curbe de nivel și grade. Descarcă România, ca să meargă și fără semnal.')} action={tr('Descarcă')} onPress={() => setSheet('maps')} onClose={() => setHideOffer(true)} />
        )}

        {/* când nu e loc, cadranele urcă pe lângă mesaj; rândul de jos nu iese din ecran */}
        <View pointerEvents="box-none" style={{ flex: 1, minHeight: 0, justifyContent: 'flex-end' }}>
          {tilt !== undefined && <TiltRow screen="map" width={gauge} portrait={portrait} />}
        </View>
        <View pointerEvents="box-none" style={st.bottom}>
          <View pointerEvents="box-none" style={{ flex: 1, gap: 8, alignItems: 'flex-start', justifyContent: 'flex-end' }}>
            <View pointerEvents="box-none" style={{ gap: 8, flexDirection: low ? 'row' : 'column' }}>
              {onMark && <Round icon="warning" color={c.hazard} label={tr('Marchează un obstacol')} onPress={onMark} />}
              {onPlace && <Round icon="location" color={c.accent} label={tr('Salvează locul')} onPress={onPlace} />}
              {onCamera && <Round icon="videocam" label={tr('Arată camera')} onPress={onCamera} />}
              {showPeaks && map3d && (
                <Round
                  art={<PeakIcon size={28} color={peaksOn ? c.way : c.muted} />}
                  label={peaksOn ? tr('Ascunde vârfurile') : tr('Arată vârfurile')}
                  onPress={() => {
                    updateSettings((x) => ({ ...x, nav: { ...x.nav, sights: !peaksOn } }))
                    if (!hasPeaks) onSights?.()
                    else if (!peaksOn) {
                      // oferta de descărcare ar ține vârfurile ascunse
                      setHideOffer(true)
                      setAsked(Date.now())
                      if (!follow) setFollow(true)
                    }
                  }}
                />
              )}
              <Round icon="help" label={tr('Legenda hărții')} onPress={() => setSheet('legend')} />
            </View>
            {source && (
              <Text style={[st.credit, { color: PALETTES[theme].roadText, backgroundColor: PALETTES[theme].halo }]} numberOfLines={2}>
                {source.credit}
                {relief.tiles && source.kind === 'romania' && RELIEF_CREDIT}
              </Text>
            )}
          </View>
          <View style={{ gap: 8, flexDirection: low ? 'row' : 'column' }}>
            {!whole && (
              <Round
                text={map3d ? '2D' : '3D'}
                label={map3d ? tr('Harta plată') : tr('Harta 3D')}
                onPress={() => updateSettings((x) => ({ ...x, offroad: { ...x.offroad, map3d: !map3d } }))}
              />
            )}
            <Round icon="add" label={tr('Apropie')} onPress={() => map.current?.zoomBy(1)} />
            <Round icon="remove" label={tr('Depărtează')} onPress={() => map.current?.zoomBy(-1)} />
            {follow ? (
              <Round icon={headingUp ? 'navigate' : 'compass-outline'} label={headingUp ? tr('Nordul în sus') : tr('Direcția de mers în sus')} onPress={() => setHeadingUp(!headingUp)} />
            ) : !pos && start ? (
              <Round icon="scan" label={tr('Tot traseul')} onPress={() => map.current?.fit(start)} />
            ) : (
              <Round icon="locate" color={c.way} label={tr('Înapoi la mașină')} onPress={() => setFollow(true)} />
            )}
          </View>
        </View>
        {way && (
          <View onLayout={(e) => setDock(e.nativeEvent.layout.height)}>
            <MapDock heading={heading} way={way} wide={!portrait} />
          </View>
        )}
      </View>

      {sheet === 'maps' && (
        <Sheet title={tr('Hărți offline')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <MapDownloads visible={source ? async () => (await map.current?.bounds()) ?? null : undefined} />
          <ThemeChoice />
        </Sheet>
      )}
      {sheet === 'legend' && (
        <Sheet title={tr('Legenda hărții')} onClose={() => setSheet(null)} portrait={portrait} bottom={insets.bottom}>
          <Legend theme={theme} />
        </Sheet>
      )}
    </View>
  )
}

export function ThemeChoice() {
  const theme = useSettings().offroad.mapTheme
  return (
    <ChoiceRow
      label={tr('Culorile hărții')}
      hint={tr('Automat: în culorile temei alese.')}
      value={theme}
      options={[
        { value: 'auto' as const, label: tr('Automat') },
        { value: 'day' as const, label: tr('Zi') },
        { value: 'night' as const, label: tr('Noapte') },
        { value: 'hud' as const, label: tr('Negru') },
      ]}
      onChange={(mapTheme) => updateSettings((x) => ({ ...x, offroad: { ...x.offroad, mapTheme } }))}
    />
  )
}

function Legend({ theme }: { theme: MapTheme }) {
  const p = PALETTES[theme]
  const rows: { color: string; w: number; opacity?: number; dash?: string; text: string; under?: string }[] = [
    ...GRADES.map((g) => ({
      color: p[g.color],
      w: 5.5 * g.w,
      opacity: g.opacity,
      dash: g.dash?.map((d) => d * 5.5 * g.w).join(' '),
      text: [tr('Forestier grad 1: tare, ca drumul'), tr('Forestier grad 2: pietruit'), tr('Forestier grad 3: pietriș cu pământ'), tr('Forestier grad 4: mai mult pământ'), tr('Forestier grad 5: pământ moale, iarbă')][g.grade - 1],
    })),
    { color: p.halo, w: 3, dash: '1 6', under: p.trackHard, text: tr('Noroi, nisip sau aproape impracticabil') },
    { color: p.track, w: 5, dash: '15 4', text: tr('Forestier fără grad pe hartă') },
    { color: p.unpaved, w: 3, dash: '9 4', under: p.minor, text: tr('Drum obișnuit neasfaltat') },
    { color: p.path, w: 3, dash: '6 4', text: tr('Potecă') },
    { color: p.path, w: 3, dash: '1 6', text: tr('Potecă grea, de munte (T3 sau mai mult)') },
    { color: p.ford, w: 9, text: tr('Vad') },
    { color: p.contourMain, w: 2, text: tr('Curbă de nivel groasă, la 100 m') },
    { color: p.contour, w: 1, text: tr('Curbe subțiri: la 10 m, sau la 20 m pe harta veche') },
  ]
  return (
    <View style={{ gap: 8 }}>
      {rows.map((r) => (
        <View key={r.text} style={sh.legend}>
          <Svg width={72} height={26} style={{ backgroundColor: p.land, borderRadius: 6 }}>
            {r.under && <Path d="M6,13H66" stroke={p.roadCase} strokeWidth={11} />}
            {r.under && <Path d="M6,13H66" stroke={r.under} strokeWidth={8} />}
            <Path d="M6,13H66" stroke={r.color} strokeWidth={r.w} strokeOpacity={r.opacity} strokeDasharray={r.dash} />
          </Svg>
          <Text style={sh.legendText}>{r.text}</Text>
        </View>
      ))}
      <Text style={sh.muted}>{tr('Un forestier mai șters e închis sau privat pe hartă. Gradele vin de la voluntarii OpenStreetMap și lipsesc sau greșesc uneori: starea drumului de azi o vezi doar tu.')}</Text>
    </View>
  )
}

export function Value({ v, unit }: { v: string; unit: string }) {
  const st = useSt()
  return (
    <View style={{ alignItems: 'center', minWidth: 62 }}>
      <Text style={st.value}>{v}</Text>
      <Text style={st.muted}>{unit}</Text>
    </View>
  )
}

export function Round({ icon, text, art, label, color: own, onPress }: { icon?: Icon; /** în locul pictogramei */ text?: string; /** un desen al nostru, în locul pictogramei */ art?: ReactNode; label: string; color?: string; onPress: () => void }) {
  const c = useOffroadTheme()
  const st = useSt()
  const color = own ?? c.text
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={({ pressed }) => [st.round, pressed && { opacity: 0.6 }]}>
      {art ?? (icon ? <Ionicons name={icon} size={26} color={color} /> : <Text maxFontSizeMultiplier={1} style={[st.roundText, { color }]}>{text}</Text>)}
    </Pressable>
  )
}

function Note({ text, action, onPress, onClose }: { text: string; action: string; onPress: () => void; onClose?: () => void }) {
  const c = useOffroadTheme()
  const st = useSt()
  return (
    <View style={st.note}>
      <Text style={st.noteText}>{text}</Text>
      <Pressable hitSlop={8} onPress={onPress} style={st.noteBtn}>
        <Text style={st.noteBtnText}>{action}</Text>
      </Pressable>
      {onClose && (
        <Pressable hitSlop={10} accessibilityLabel={tr('Închide')} onPress={onClose}>
          <Ionicons name="close" size={20} color={c.muted} />
        </Pressable>
      )}
    </View>
  )
}

/** legenda stă într-o foaie, în culorile meniurilor */
const sh = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  legendText: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
})

const useSt = themed((c) =>
  StyleSheet.create({
    over: { ...StyleSheet.absoluteFill, gap: 10 },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    info: { flexShrink: 1, flexDirection: 'row', gap: 10, backgroundColor: c.panel, borderRadius: Math.min(14, c.radius + 2), paddingHorizontal: 12, paddingVertical: 6 },
    value: { color: c.text, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
    muted: { color: c.muted, fontSize: 12, fontWeight: '500' },
    bottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
    round: { width: 54, height: 54, borderRadius: roundOf(c, 54), alignItems: 'center', justifyContent: 'center', backgroundColor: c.panel, borderWidth: 1, borderColor: c.border },
    roundText: { fontSize: 18, fontWeight: '800' },
    credit: { fontSize: 10, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, overflow: 'hidden', opacity: 0.85 },
    note: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', maxWidth: 540, gap: 12, backgroundColor: c.panel, borderRadius: 12, padding: 12 },
    noteText: { flex: 1, color: c.text, fontSize: 13, lineHeight: 18 },
    noteBtn: { borderRadius: 8, backgroundColor: c.chip, paddingHorizontal: 12, paddingVertical: 10 },
    noteBtnText: { color: c.text, fontSize: 14, fontWeight: '700' },
    alert: { alignSelf: 'center', maxWidth: 620, borderWidth: 1.5, borderRadius: 12, backgroundColor: c.panel, paddingHorizontal: 16, paddingVertical: 10 },
    alertText: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  }),
)
