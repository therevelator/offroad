import { memo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { inks, paints, rearView, sideView } from '../../lib/carArt'
import { carById, carHex, shade } from '../../lib/offroadCar'
import { CAUTION, tiltLevel } from '../../lib/offroadCore'
import { OFFROAD_THEMES } from '../../lib/offroadTheme'
import { bodyFont, capsOf, CardDecor, cardOf, numFont, themed, useOffroadTheme } from './theme'

/** cât arată arcul în fiecare parte */
const SPAN = 50

const arc = (from: number, to: number, r: number) => {
  // unghiuri față de orizontală, în dreapta și (oglindit) în stânga
  const p = (d: number) => `${(100 + r * Math.cos((d * Math.PI) / 180)).toFixed(1)},${(78 + r * Math.sin((d * Math.PI) / 180)).toFixed(1)}`
  return `M${p(from)}A${r},${r} 0 0 1 ${p(to)}`
}

/** pământul de sub roți: se înclină odată cu mașina */
const GROUND = 114

/** forma arătată până alegi mașina */
const GENERAL = 'any-4x4-long'

/** Mașina desenată din trăsăturile ei (carArt.ts). Degradeurile vin din <CarPaint>, în același <Svg>. */
export const CarDrawing = memo(function CarDrawing({ id, color, view }: { id: string; color: string; view: 'rear' | 'side' }) {
  const car = carById(id)
  if (!car) return null
  const hex = carHex(color)
  const grad = paints(hex, shade)
  const ink = inks(hex, shade)
  const paint = (x?: string) => (!x ? 'none' : x in grad ? `url(#car-${x})` : (ink[x] ?? x))
  return (
    <G>
      {(view === 'rear' ? rearView(car) : sideView(car)).map((b, i) => (
        <Path key={i} d={b.d} fill={paint(b.fill)} stroke={paint(b.stroke)} strokeWidth={b.sw ?? 0} strokeLinejoin="round" strokeLinecap="round" opacity={b.op ?? 1} />
      ))}
    </G>
  )
})

const CarPaint = ({ hex }: { hex: string }) => (
  <>
    {Object.entries(paints(hex, shade)).map(([name, stops]) => (
      <LinearGradient key={name} id={`car-${name}`} x1="0" y1="0" x2="0" y2="1">
        {stops.map(([at, c]) => (
          <Stop key={at} offset={at} stopColor={c} />
        ))}
      </LinearGradient>
    ))}
  </>
)

/** Desenul singur, pentru lista din care alegi mașina. */
export function CarPreview({ id, color, view, width }: { id: string; color: string; view: 'rear' | 'side'; width: number }) {
  return (
    <Svg width={width} height={(width * 90) / 140} viewBox="30 30 140 90">
      <Defs>
        <CarPaint hex={carHex(color)} />
      </Defs>
      <Line x1={34} y1={115.5} x2={166} y2={115.5} stroke="#b98a55" strokeWidth={1.4} />
      <CarDrawing id={id} color={color} view={view} />
    </Svg>
  )
}

/** card = plin, pe busolă; light / dark = transparent, cu scris deschis (peste cameră) sau închis (peste o hartă deschisă) */
export type TiltLook = 'card' | 'light' | 'dark'

/** tema are scris închis, deci culori gândite pentru fundal deschis */
const darkText = (hex: string) => parseInt(hex.slice(1, 3), 16) < 128

const headOf = (w: number) => Math.min(40, Math.max(22, Math.round(w * 0.2)))
const PAD = 5
/** înălțimea unui cadran, ca așezarea ecranului să știe dinainte cât loc ia */
export const tiltHeight = (w: number) => headOf(w) + Math.round((w - 2 * PAD - 4) * 0.78) + 2 * PAD + 3
/** cel mai lat cadran care încape în înălțimea dată */
export function tiltWidth(height: number, max: number): number {
  let w = Math.floor(max)
  while (w > 90 && tiltHeight(w) > height) w--
  return w
}

/** Un cadran de înclinare: mașina se înclină ca în realitate, arcul arată limita aleasă. */
export const Inclinometer = memo(function Inclinometer({
  kind,
  deg,
  limit,
  label,
  note,
  width,
  look = 'card',
  car,
  color,
}: {
  kind: 'roll' | 'pitch'
  deg: number | null
  limit: number
  label: string
  /** în ce parte e înclinată, în cuvinte */
  note: string
  width: number
  look?: TiltLook
  /** mașina aleasă; null = desenul general */
  car: string | null
  color: string
}) {
  const c = useOffroadTheme()
  const st = useSt()
  const glass = look !== 'card'
  // peste imagine contează fundalul de acolo, nu cel al temei: verdele închis al unei teme deschise s-ar pierde
  const over = look === 'card' ? c : darkText(c.text) !== (look === 'dark') ? OFFROAD_THEMES[look === 'light' ? 'graphite' : 'topo'] : c
  const TONE = [over.ok, over.warn, over.bad]
  const halo = glass ? { textShadowColor: look === 'light' ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.95)', textShadowRadius: 5, textShadowOffset: { width: 0, height: 0 } } : null
  const head = headOf(width)
  const art = width - 2 * PAD - 4
  const known = carById(car)
  const paint = known ? color : 'silver'
  const tone = deg == null ? over.muted : TONE[tiltLevel(deg, limit)]
  // din spate, dreapta în jos = în sensul acelor de ceas; din lateral, botul (dreapta) sus = invers
  const turn = deg == null ? 0 : kind === 'roll' ? deg : -deg
  const lim = Math.min(SPAN, limit)
  const zones: [number, number, string][] = [
    [0, lim * CAUTION, TONE[0]],
    [lim * CAUTION, lim, TONE[1]],
    [lim, SPAN, TONE[2]],
  ]
  const half = [...zones.map(([a, b, k]) => [a, b, k] as const), ...zones.map(([a, b, k]) => [-b, -a, k] as const)].filter(([a, b]) => b > a)
  return (
    <View style={[st.box, { width, height: tiltHeight(width) }, glass ? st.glass : deg != null && tiltLevel(deg, limit) > 0 && { borderColor: tone }]}>
      {!glass && <CardDecor />}
      <View style={[st.top, { height: head }]}>
        <View style={{ flex: 1 }}>
          <Text style={[st.label, { fontSize: width < 130 ? 11 : 13 }, glass && { color: over.text }, halo]} numberOfLines={1} maxFontSizeMultiplier={1}>
            {label}
          </Text>
          {width >= 165 && (
            <Text style={[st.note, glass && { color: over.text }, halo]} numberOfLines={1} maxFontSizeMultiplier={1}>
              {note}
            </Text>
          )}
        </View>
        <Text style={[st.deg, { color: tone, fontSize: Math.round(head * 0.84), lineHeight: head }, halo]} maxFontSizeMultiplier={1}>
          {deg == null ? '—' : `${Math.round(Math.abs(deg))}°`}
        </Text>
      </View>
      <Svg width={art} height={Math.round(art * 0.78)} viewBox="0 0 200 156">
        <Defs>
          <ClipPath id={`${kind}Dial`}>
            <Circle cx={100} cy={78} r={80} />
          </ClipPath>
          <CarPaint hex={carHex(paint)} />
          <LinearGradient id={`sky-${c.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.dial.sky[0]} />
            <Stop offset="1" stopColor={c.dial.sky[1]} />
          </LinearGradient>
          <LinearGradient id={`soil-${c.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.dial.soil[0]} />
            <Stop offset="0.35" stopColor={c.dial.soil[1]} />
            <Stop offset="1" stopColor={c.dial.soil[2]} />
          </LinearGradient>
        </Defs>
        <G clipPath={`url(#${kind}Dial)`}>
          <Rect x={18} y={-4} width={164} height={164} fill={glass ? (look === 'light' ? '#000' : '#fff') : `url(#sky-${c.id})`} fillOpacity={glass ? 0.24 : 1} />
          {/* orizontul real, nemișcat */}
          <Line x1={20} y1={78} x2={180} y2={78} stroke={glass ? over.text : c.dial.horizon} strokeWidth={1} strokeDasharray="4 5" opacity={0.35} />
          <G transform={`rotate(${turn.toFixed(1)} 100 78)`} opacity={deg == null ? 0.4 : 1}>
            <Rect x={-40} y={GROUND} width={280} height={160} fill={`url(#soil-${c.id})`} fillOpacity={glass ? 0.4 : 1} />
            <Line x1={-40} y1={GROUND} x2={240} y2={GROUND} stroke={c.dial.ground} strokeWidth={1.6} />
            <CarDrawing id={known?.id ?? GENERAL} color={paint} view={kind === 'roll' ? 'rear' : 'side'} />
          </G>
        </G>
        {[0, 180].map((side) => (
          <G key={side} transform={`rotate(${side} 100 78)`}>
            {half.map(([a, b, k]) => (
              <Path key={`${a}`} d={arc(a, b, 88)} stroke={k} strokeWidth={c.dial.arcW} strokeDasharray={c.dial.dash} fill="none" opacity={glass ? 0.95 : 0.85} />
            ))}
          </G>
        ))}
        {/* acul de pe arc: cât e înclinată */}
        <G transform={`rotate(${turn.toFixed(1)} 100 78)`} opacity={deg == null ? 0 : 1}>
          <Path d="M5,78L20,70V86ZM195,78L180,70V86Z" fill={tone} stroke={glass ? (look === 'light' ? '#000' : '#fff') : c.card} strokeWidth={1.5} strokeLinejoin="round" />
        </G>
      </Svg>
    </View>
  )
})

const useSt = themed((c) =>
  StyleSheet.create({
    box: { ...cardOf(c), borderWidth: 1.5, borderColor: c.border, padding: PAD, alignItems: 'center', overflow: 'hidden' },
    /** peste hartă și peste cameră se vede imaginea prin el */
    glass: { backgroundColor: 'transparent', borderColor: 'transparent', borderLeftColor: 'transparent', borderBottomColor: 'transparent' },
    top: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', paddingHorizontal: 4 },
    label: { color: c.text, fontWeight: '700', ...bodyFont(c), ...capsOf(c) },
    deg: { fontWeight: '800', fontVariant: ['tabular-nums'], ...numFont(c) },
    note: { color: c.muted, fontSize: 12, ...bodyFont(c) },
  }),
)
