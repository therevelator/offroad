import { memo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { inks, paints, rearView, sideView } from '../../lib/carArt'
import { carById, carHex, shade } from '../../lib/offroadCar'
import { headOf, PAD, tiltHeight } from './plan'
import { CAUTION, tiltLevel } from '../../lib/offroadCore'
import { OFFROAD_THEMES } from '../../lib/offroadTheme'
import { CardDecor, cardOf, themed, useOffroadTheme } from './theme'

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

type Ink = { /** doar conturul, ca pe un ecran de avion */ wire: boolean; tones: [string, string] }
const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
/** culoarea adusă în nuanțele temei, după cât e de luminoasă */
const toned = (full: string, { wire, tones }: Ink) => {
  const hex = /^#[0-9a-f]{3}$/i.test(full) ? '#' + [...full.slice(1)].map((x) => x + x).join('') : full
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const l = 0.3 * r + 0.59 * g + 0.11 * b
  return mix(tones[0], tones[1], wire ? 0.05 + l * 0.22 : Math.min(1, l * 0.95))
}

/** Mașina desenată din trăsăturile ei (carArt.ts). Degradeurile vin din <CarPaint>, în același <Svg>. */
export const CarDrawing = memo(function CarDrawing({ id, color, view, ink }: { id: string; color: string; view: 'rear' | 'side'; ink?: Ink }) {
  const car = carById(id)
  if (!car) return null
  const hex = carHex(color)
  const grad = paints(hex, shade)
  const plain = inks(hex, shade)
  const paint = (x?: string) => {
    if (!x) return 'none'
    if (x in grad) return `url(#car-${x})`
    const v = plain[x] ?? x
    return ink ? toned(v, ink) : v
  }
  return (
    <G>
      {(view === 'rear' ? rearView(car) : sideView(car)).map((b, i) =>
        ink?.wire ? (
          <Path key={i} d={b.d} fill={paint(b.fill)} fillOpacity={b.op ?? 1} stroke={ink.tones[1]} strokeWidth={0.55} strokeLinejoin="round" strokeLinecap="round" strokeOpacity={b.op != null && b.op < 0.5 ? 0.25 : 0.8} />
        ) : (
          <Path key={i} d={b.d} fill={paint(b.fill)} stroke={paint(b.stroke)} strokeWidth={b.sw ?? 0} strokeLinejoin="round" strokeLinecap="round" opacity={b.op ?? 1} />
        ),
      )}
    </G>
  )
})

const CarPaint = ({ hex, ink }: { hex: string; ink?: Ink }) => (
  <>
    {Object.entries(paints(hex, shade)).map(([name, stops]) => (
      <LinearGradient key={name} id={`car-${name}`} x1="0" y1="0" x2="0" y2="1">
        {stops.map(([at, c]) => (
          <Stop key={at} offset={at} stopColor={ink ? toned(c, ink) : c} />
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

/** Un cadran de înclinare: mașina se înclină ca în realitate, arcul arată limita aleasă. */
export const Inclinometer = memo(function Inclinometer({
  kind,
  deg,
  limit,
  label,
  note,
  width,
  height: tall,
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
  /** mai scund decât de obicei: titlul și gradele stau în colțuri, lângă desen */
  height?: number
  look?: TiltLook
  /** mașina aleasă; null = desenul general */
  car: string | null
  color: string
}) {
  const c = useOffroadTheme()
  const st = useSt()
  const glass = look !== 'card'
  // peste imagine contează fundalul de acolo, nu cel al temei: verdele închis al unei teme deschise s-ar pierde
  const over = look === 'card' ? c : darkText(c.text) !== (look === 'dark') ? OFFROAD_THEMES[look === 'light' ? 'slate' : 'sunlight'] : c
  const TONE = [glass && over === c ? c.accent : glass ? over.ok : c.dial.arc, over.warn, over.bad]
  const halo = glass ? { textShadowColor: look === 'light' ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.95)', textShadowRadius: 5, textShadowOffset: { width: 0, height: 0 } } : null
  const height = tall ?? tiltHeight(width)
  const beside = height < width * 0.92
  const head = beside ? Math.min(34, Math.max(20, Math.round(height * 0.22))) : headOf(width)
  const art = beside ? Math.min(width - 2 * PAD - 4, Math.round((height - 2 * PAD - 2) / 0.78)) : Math.min(width - 2 * PAD - 4, Math.round((height - head - 2 * PAD - 3) / 0.78))
  const ink: Ink | undefined = c.dial.car === 'own' || !c.dial.ink ? undefined : { wire: c.dial.car === 'wire', tones: c.dial.ink }
  const known = carById(car)
  const paint = known ? color : 'silver'
  const level = deg == null ? 0 : tiltLevel(deg, limit)
  const tone = deg == null ? over.muted : TONE[level]
  /** cifrele și acele: culoarea temei cât e bine */
  const num = deg == null ? over.muted : level ? tone : glass ? over.text : c.id === 'slate' ? c.accent : c.text
  const needle = level ? tone : glass ? over.accent : c.accent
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
    <View style={[st.box, { width, height }, glass ? st.glass : level > 0 && { borderColor: tone, borderTopColor: tone, borderLeftColor: tone }]}>
      {!glass && <CardDecor />}
      <View style={[st.top, { height: head }, beside && st.over]}>
        <View style={{ flex: 1 }}>
          <Text style={[st.label, { fontSize: width < 130 || (beside && width < 200) ? 11 : 13 }, glass && { color: over.text }, halo]} numberOfLines={1} maxFontSizeMultiplier={1}>
            {label}
          </Text>
          {width >= 165 && !beside && (
            <Text style={[st.note, glass && { color: over.text }, halo]} numberOfLines={1} maxFontSizeMultiplier={1}>
              {note}
            </Text>
          )}
        </View>
        <Text style={[st.deg, { color: num, fontSize: Math.round(head * 0.84), lineHeight: head }, halo]} maxFontSizeMultiplier={1}>
          {deg == null ? '—' : `${Math.round(Math.abs(deg))}°`}
        </Text>
      </View>
      <Svg width={art} height={Math.round(art * 0.78)} viewBox="0 0 200 156">
        <Defs>
          <ClipPath id={`${kind}Dial`}>
            <Circle cx={100} cy={78} r={80} />
          </ClipPath>
          <CarPaint hex={carHex(paint)} ink={ink} />
          <LinearGradient id={`face-${c.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.dial.face[0]} />
            <Stop offset="1" stopColor={c.dial.face[1]} />
          </LinearGradient>
          <LinearGradient id={`soil-${c.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.dial.soil[0]} />
            <Stop offset="0.34" stopColor={c.dial.soil[1]} />
            <Stop offset="1" stopColor={c.dial.soil[1]} />
          </LinearGradient>
        </Defs>
        <G clipPath={`url(#${kind}Dial)`}>
          <Rect x={18} y={-4} width={164} height={164} fill={glass ? (look === 'light' ? '#000' : '#fff') : `url(#face-${c.id})`} fillOpacity={glass ? 0.24 : 1} />
          {/* orizontul real, nemișcat */}
          <Line x1={20} y1={78} x2={180} y2={78} stroke={glass ? over.text : c.dial.horizon} strokeWidth={1} strokeDasharray="4 5" opacity={0.35} />
          <G transform={`rotate(${turn.toFixed(1)} 100 78)`} opacity={deg == null ? 0.4 : 1}>
            <Rect x={-40} y={GROUND} width={280} height={160} fill={`url(#soil-${c.id})`} fillOpacity={glass ? 0.4 : 1} />
            <Line x1={-40} y1={GROUND} x2={240} y2={GROUND} stroke={c.dial.ground} strokeWidth={1.6} />
            <CarDrawing id={known?.id ?? GENERAL} color={paint} view={kind === 'roll' ? 'rear' : 'side'} ink={ink} />
          </G>
        </G>
        {[0, 180].map((side) => (
          <G key={side} transform={`rotate(${side} 100 78)`}>
            {half.map(([a, b, k]) => (
              <Path key={`${a}`} d={arc(a, b, 88)} stroke={k} strokeWidth={8} strokeDasharray="1.7 1.9" fill="none" opacity={k === TONE[0] || level ? 0.95 : 0.5} />
            ))}
          </G>
        ))}
        {/* acul de pe arc: cât e înclinată */}
        <G transform={`rotate(${turn.toFixed(1)} 100 78)`} opacity={deg == null ? 0 : 1}>
          <Path d="M5,78L20,70V86ZM195,78L180,70V86Z" fill={needle} stroke={glass ? (look === 'light' ? '#000' : '#fff') : c.card} strokeWidth={1.5} strokeLinejoin="round" />
        </G>
      </Svg>
    </View>
  )
})

const useSt = themed((c) =>
  StyleSheet.create({
    box: { ...cardOf(c), borderWidth: 1.5, padding: PAD, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    /** peste hartă și peste cameră se vede imaginea prin el */
    glass: { backgroundColor: 'transparent', borderColor: 'transparent', borderLeftColor: 'transparent', borderTopColor: 'transparent', borderBottomColor: 'transparent' },
    over: { position: 'absolute', left: PAD, right: PAD, top: PAD - 1, zIndex: 1 },
    top: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', paddingHorizontal: 4 },
    label: { color: c.text, fontWeight: '700' },
    deg: { fontWeight: '800', fontVariant: ['tabular-nums'] },
    note: { color: c.muted, fontSize: 12 },
  }),
)
