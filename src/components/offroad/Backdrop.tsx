import { memo, type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import type { LensRect } from '../../lib/lens'
import { OFFROAD_THEMES, type OffroadTheme, type OffroadThemeId } from '../../lib/offroadTheme'
import { HOLE } from './Compass'

type Dial = { x: number; y: number; /** raza inelului busolei */ r: number; /** raza găurii */ hole: number }

/** zgomot repetabil: același desen la fiecare pornire */
const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
const f = (v: number) => v.toFixed(1)
/** bucată de cerc în jurul busolei, între două unghiuri de ecran (0 = dreapta, 90 = jos) */
const bow = ({ x, y }: Dial, r: number, a: number, b: number) => {
  const p = (d: number) => `${f(x + r * Math.cos((d * Math.PI) / 180))},${f(y + r * Math.sin((d * Math.PI) / 180))}`
  return `M${p(a)}A${f(r)},${f(r)} 0 0 1 ${p(b)}`
}
/** liniile caroiajului, întrerupte unde ar trece pe sub inel */
function grid(step: number, w: number, h: number, { x, y, r }: Dial) {
  let d = ''
  for (let gx = x % step; gx < w; gx += step) {
    const k = Math.abs(gx - x)
    const cut = k < r ? Math.sqrt(r * r - k * k) : 0
    d += cut ? `M${f(gx)},0V${f(y - cut)}M${f(gx)},${f(y + cut)}V${h}` : `M${f(gx)},0V${h}`
  }
  for (let gy = y % step; gy < h; gy += step) {
    const k = Math.abs(gy - y)
    const cut = k < r ? Math.sqrt(r * r - k * k) : 0
    d += cut ? `M0,${f(gy)}H${f(x - cut)}M${f(x + cut)},${f(gy)}H${w}` : `M0,${f(gy)}H${w}`
  }
  return d
}

/** Reperele de avion: arce întrerupte, gradații și săgeți în cele patru părți; scale verticale unde e loc. */
function Flight({ c, w, h, dial }: { c: OffroadTheme; w: number; h: number; dial: Dial }) {
  const { x, y, r } = dial
  const [k1, k2] = [r * 1.075, r * 1.15]
  let tick = ''
  // culcat, în dreapta busolei stau comenzile camerei
  const sides = h > w ? [0, 180] : [180]
  for (const base of sides)
    for (const o of [-12, -8, -4, 4, 8, 12]) {
      const t = ((base + o) * Math.PI) / 180
      tick += `M${f(x + k1 * Math.cos(t))},${f(y + k1 * Math.sin(t))}L${f(x + (k1 + r * 0.035) * Math.cos(t))},${f(y + (k1 + r * 0.035) * Math.sin(t))}`
    }
  const s = r * 0.045
  const arrows = `${h > w ? `M${f(x + k2)},${f(y - s)}L${f(x + k2)},${f(y + s)}L${f(x + k2 - s * 1.7)},${f(y)}Z` : ''}M${f(x - k2)},${f(y - s)}L${f(x - k2)},${f(y + s)}L${f(x - k2 + s * 1.7)},${f(y)}Z`
  // scalele stau doar unde rămâne loc lângă busolă
  const side = Math.min(x, w - x) - r
  let scales = ''
  const sy = y + r * 0.3 // sub cadranele din colțuri
  if (side > 58 && h > w)
    for (const [sx, dir] of [[x - r - side * 0.45, -1], [x + r + side * 0.45, 1]] as const) {
      scales += `M${f(sx + dir * 5)},${f(sy - r * 0.45)}H${f(sx)}V${f(sy + r * 0.45)}H${f(sx + dir * 5)}`
      for (let i = 1; i < 12; i++) scales += `M${f(sx)},${f(sy - r * 0.45 + (r * 0.9 * i) / 12)}h${dir * (i % 3 ? 5 : 11)}`
    }
  return (
    <>
      <Path d={grid(Math.max(26, r * 0.22), w, h, dial)} stroke={c.border} strokeWidth={0.7} opacity={0.32} fill="none" />
      <G stroke={c.ring.edge} fill="none">
        {[45, 135, 225, 315].map((a) => (
          <Path key={a} d={bow(dial, k2, a - 26, a + 26)} strokeWidth={1.3} opacity={0.85} />
        ))}
        <Path d={tick} strokeWidth={1.4} />
        <Path d={scales} strokeWidth={1.2} opacity={0.8} />
      </G>
      <Path d={arrows} fill={c.accent} opacity={0.9} />
    </>
  )
}

/** Tablă: zgârieturi și pete, îmbinări cu nituri, dungi de avertizare pe margini. */
function Plate({ c, w, h, dial }: { c: OffroadTheme; w: number; h: number; dial: Dial }) {
  const { x, y, r } = dial
  let scratch = ''
  let pits = ''
  const clear = (px: number, py: number, m: number) => Math.hypot(px - x, py - y) > dial.hole + m
  for (let i = 0; i < 90; i++) {
    const px = rnd(i) * w
    const py = rnd(i + 300) * h
    const len = 6 + 26 * rnd(i + 600)
    if (clear(px, py, 36)) scratch += `M${f(px)},${f(py)}l${f(len * (rnd(i + 900) - 0.5))},${f(len * 0.6)}`
    const qx = rnd(i + 1200) * w
    const qy = rnd(i + 1500) * h
    if (clear(qx, qy, 12)) pits += `M${f(qx)},${f(qy)}h1.6v1.4h-1.6Z`
  }
  const tall = Math.min(r * 1.05, h * 0.42)
  const wide = 11
  let bars = ''
  for (let k = -wide; k < tall; k += 17) bars += `M0,${f(k + 8 + wide)}L0,${f(k + wide)}L${wide},${f(k)}L${wide},${f(k + 8)}Z`
  const seam = w > h ? Math.min(w - 40, x + r + (w - x - r) * 0.26) : 0
  const bolts: [number, number][] = [[14, h - 14], [w - 14, h - 14], [14, 62], [w - 14, 62], ...(seam ? ([[seam - 9, 62], [seam - 9, h - 14]] as [number, number][]) : [])]
  const top = y - tall / 2
  return (
    <>
      <Path d={scratch} stroke="#fff3d6" strokeWidth={0.8} opacity={0.055} fill="none" />
      <Path d={pits} fill="#000" opacity={0.3} />
      {seam > 0 && (
        <>
          <Path d={`M${f(seam)},48V${h}`} stroke="#0f0e0b" strokeWidth={2} />
          <Path d={`M${f(seam + 1.6)},48V${h}`} stroke={c.edge} strokeWidth={0.8} opacity={0.6} />
        </>
      )}
      {(w > h ? [0] : [0, w - wide]).map((bx) => (
        <G key={bx} transform={`translate(${bx} ${f(top)})`}>
          <G clipPath="url(#haz)">
            <Rect width={wide} height={tall} fill="#1a1813" />
            <Path d={bars} fill="#a8752a" />
          </G>
        </G>
      ))}
      <Circle cx={x} cy={y} r={r * 1.06} fill="none" stroke="#000" strokeWidth={r * 0.1} opacity={0.22} />
      {bolts.map(([bx, by]) => (
        <G key={`${bx} ${by}`}>
          <Circle cx={bx} cy={by} r={4.5} fill="#55534a" stroke="#0f0e0b" strokeWidth={1.2} />
          <Path d={`M${bx - 2.5},${by - 1.5}l5,3`} stroke="#0f0e0b" strokeWidth={1.2} />
        </G>
      ))}
    </>
  )
}

function Art({ c, w, h, dial }: { c: OffroadTheme; w: number; h: number; dial: Dial }): ReactNode {
  const { x, y, r } = dial
  if (c.id === 'avionics') return <Flight c={c} w={w} h={h} dial={dial} />
  if (c.id === 'rugged') return <Plate c={c} w={w} h={h} dial={dial} />
  if (c.id === 'sunlight')
    return (
      <G stroke={c.ring.extra[1]} fill="none">
        {[[118, 160], [200, 244], [296, 340], [20, 62]].map(([a, b]) => (
          <Path key={a} d={bow(dial, r * 1.13, a, b)} strokeWidth={1.6} opacity={0.8} />
        ))}
      </G>
    )
  if (c.id === 'nightVision')
    return (
      <G stroke={c.ring.extra[0]} fill="none">
        {[45, 135, 225, 315].map((a) => (
          <Path key={a} d={bow(dial, r * 1.12, a - 24, a + 24)} strokeWidth={1.3} opacity={0.6} />
        ))}
      </G>
    )
  // umbra moale de sub busolă
  return [1.03, 1.06, 1.1].map((k, i) => <Circle key={k} cx={x} cy={y} r={r * k} fill="none" stroke="#000" strokeWidth={r * 0.05} opacity={0.24 - i * 0.07} />)
}

/**
 * Fundalul ecranului, în culorile temei. Cu `open`, are o gaură rotundă în mijlocul busolei, prin care se vede
 * camera; desenele temei nu trec niciodată peste ea.
 */
export const Backdrop = memo(function Backdrop({ w, h, lens, open, theme }: { w: number; h: number; /** mijlocul busolei; null până se măsoară */ lens: LensRect | null; open: boolean; theme: OffroadThemeId }) {
  const c = OFFROAD_THEMES[theme]
  // cu un pixel mai mică decât cercul busolei, ca marginea să fie acoperită de inel
  const hole = lens ? lens.size / 2 - 1 : 0
  const cx = lens ? lens.x + lens.size / 2 : 0
  const cy = lens ? lens.y + lens.size / 2 : 0
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={`back-${theme}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.bg[0]} />
          <Stop offset="1" stopColor={c.bg[1]} />
        </LinearGradient>
        <ClipPath id="haz">
          <Rect width={11} height={Math.min(((lens?.size ?? 0) / HOLE / 2) * 1.05, h * 0.42)} />
        </ClipPath>
      </Defs>
      <Path fillRule="evenodd" fill={`url(#back-${theme})`} d={`M0,0H${w}V${h}H0Z${open && lens ? `M${cx - hole},${cy}a${hole},${hole} 0 1 0 ${2 * hole},0a${hole},${hole} 0 1 0 ${-2 * hole},0Z` : ''}`} />
      {lens && <Art c={c} w={w} h={h} dial={{ x: cx, y: cy, r: lens.size / HOLE / 2, hole }} />}
    </Svg>
  )
})
