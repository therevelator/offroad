import { memo, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg'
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

/** curbe de nivel în jurul busolei: vârful e mașina */
function contours({ x, y, r }: Dial, w: number, h: number) {
  const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
  const lines: { d: string; main: boolean }[] = []
  for (let k = 0, base = r * 1.07; base < far * 1.1 && k < 26; k++, base *= 1.085) {
    const grow = Math.min(1, k / 7) * 0.13
    let d = ''
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * Math.PI
      const q = base * (1 + grow * (0.55 * Math.sin(2 * a + 0.7 + k * 0.05) + 0.5 * Math.sin(3 * a - 1.1 - k * 0.07) + 0.3 * Math.sin(5 * a + 2.2 + k * 0.11)))
      d += `${i ? 'L' : 'M'}${f(x + q * Math.cos(a))},${f(y + q * Math.sin(a))}`
    }
    lines.push({ d: `${d}Z`, main: k % 5 === 3 })
  }
  return lines
}

/** creastă de la o margine la alta; `flat` = mese cu pereți drepți, altfel vârfuri ascuțite */
function ridge(w: number, h: number, top: number, amp: number, seed: number, flat: boolean) {
  const step = flat ? Math.max(92, w / 6) : Math.max(46, w / 9)
  let d = `M0,${h}`
  const caps: string[] = []
  for (let i = 0, x = -step * rnd(seed); x < w + step; i++, x += step) {
    const up = top - amp * (0.25 + 0.75 * rnd(seed + i * 3.1))
    if (flat) {
      // grohotiș la bază, perete drept, platou; din loc în loc, un turn lângă el
      const foot = top - (top - up) * 0.42
      const b = x + step * (0.56 + 0.16 * rnd(seed + i))
      d += `L${f(x)},${f(top)}L${f(x + step * 0.15)},${f(foot)}L${f(x + step * 0.17)},${f(up)}H${f(b)}L${f(b + step * 0.02)},${f(foot)}`
      if (i % 2) d += `H${f(b + step * 0.07)}L${f(b + step * 0.08)},${f(up + (foot - up) * 0.25)}h${f(step * 0.06)}L${f(b + step * 0.15)},${f(foot)}`
      d += `L${f(x + step * 0.95)},${f(top)}`
    }
    else {
      const px = x + step * (0.4 + 0.2 * rnd(seed + i))
      d += `L${f(x)},${f(top)}L${f(px)},${f(up)}`
      const t = 0.34
      caps.push(`M${f(px)},${f(up)}L${f(px + (x - px) * t)},${f(up + (top - up) * t)}L${f(px - step * 0.05)},${f(up + (top - up) * t * 0.7)}L${f(px + step * 0.03)},${f(up + (top - up) * t * 1.05)}L${f(px + (x + step - px) * t)},${f(up + (top - up) * t)}Z`)
    }
  }
  return { d: `${d}L${f(w)},${f(top)}V${h}Z`, caps: caps.join('') }
}

/** Dungă înclinată la 45°, tăiată unde trece peste gaura camerei. `k` = x + y pe mijlocul ei. */
function stripe(k: number, half: number, w: number, h: number, dial: Dial, open: boolean) {
  const line = (x1: number, x2: number) => `M${f(x1)},${f(k - x1)}L${f(x2)},${f(k - x2)}`
  const from = Math.max(-40, k - h - 40)
  const to = Math.min(w + 40, k + 40)
  // capetele tăiate stau sub inel, între gaură și margine
  const r = (dial.hole + dial.r) / 2
  const off = Math.abs(k - dial.x - dial.y) / Math.SQRT2
  if (!open || off - half > r) return line(from, to)
  const mid = (k + dial.x - dial.y) / 2
  const cut = Math.sqrt(Math.max(0, r * r - Math.max(0, off - half) ** 2)) / Math.SQRT2
  return line(from, Math.max(from, mid - cut)) + line(Math.min(to, mid + cut), to)
}

/** Linii drepte pe tot ecranul (`k` = distanța de la mijlocul busolei), întrerupte unde ar trece pe sub inel. */
function rule(k: number, across: boolean, w: number, h: number, { x, y, r }: Dial) {
  const [at, mid, end] = across ? [y + k, x, w] : [x + k, y, h]
  const seg = (a: number, b: number) => (b <= a ? '' : across ? `M${f(a)},${f(at)}H${f(b)}` : `M${f(at)},${f(a)}V${f(b)}`)
  const cut = Math.abs(k) < r ? Math.sqrt(r * r - k * k) : 0
  return cut ? seg(0, mid - cut) + seg(mid + cut, end) : seg(0, end)
}

/** creste de dună: urcare lină, muchie, coborâre scurtă */
function dunes(w: number, h: number, top: number, amp: number, seed: number) {
  const step = Math.max(150, w / 2.6)
  let x = -step * rnd(seed)
  let d = `M${f(x)},${f(top)}`
  for (let i = 0; x < w; i++, x += step) {
    const up = top - amp * (0.45 + 0.55 * rnd(seed + i * 3.1))
    const px = x + step * (0.6 + 0.12 * rnd(seed + i))
    d += `C${f(x + step * 0.25)},${f(top)} ${f(px - step * 0.2)},${f(up + amp * 0.1)} ${f(px)},${f(up)}C${f(px + step * 0.06)},${f(up + (top - up) * 0.7)} ${f(px + step * 0.12)},${f(top)} ${f(x + step)},${f(top)}`
  }
  return `${d}V${h}H${f(-step)}Z`
}

/** lizieră de brazi: fiecare din trei etaje */
function pines(w: number, h: number, top: number, amp: number, seed: number) {
  let d = `M0,${h}V${f(top)}`
  for (let i = 0, x = -amp * 0.4 * rnd(seed); x < w; i++) {
    const tall = amp * (0.55 + 0.45 * rnd(seed + i * 2.3))
    const half = tall * 0.27
    const cx = x + half
    const y = (t: number) => f(top - tall * t)
    d += `L${f(cx - half)},${y(0)}L${f(cx - half * 0.45)},${y(0.36)}H${f(cx - half * 0.72)}L${f(cx - half * 0.28)},${y(0.68)}H${f(cx - half * 0.46)}L${f(cx)},${y(1)}L${f(cx + half * 0.46)},${y(0.68)}H${f(cx + half * 0.28)}L${f(cx + half * 0.72)},${y(0.36)}H${f(cx + half * 0.45)}L${f(cx + half)},${y(0)}`
    x += half * (1.5 + 0.7 * rnd(seed + i * 5.7))
  }
  return `${d}V${h}Z`
}

function Art({ c, w, h, dial, open }: { c: OffroadTheme; w: number; h: number; dial: Dial; open: boolean }): ReactNode {
  const { x, y, r } = dial
  const a = c.art
  // relieful de jos începe sub gaura camerei, ca niciodată să n-o acopere
  const top = y + dial.hole + 2
  const room = Math.max(24, Math.min(h - top, r * 0.9))
  if (a.kind === 'contours' || a.kind === 'pines')
    return (
      <>
        {contours(dial, w, h).map((l, i) => (
          <Path key={i} d={l.d} fill="none" stroke={a.ink} strokeWidth={l.main ? 1.6 : 0.8} opacity={l.main ? 0.6 : 0.42} />
        ))}
        {a.kind === 'pines' && a.layers.map((color, i) => <Path key={color} d={pines(w, h, top + room * (0.42 + 0.24 * i), room * (0.34 + 0.06 * i), 3 + i * 13)} fill={color} />)}
      </>
    )
  if (a.kind === 'grid') {
    // caroiaj de hartă: pătrate, cu fiecare a treia linie mai groasă și cruci la întâlnirea lor
    const s = r * 0.36
    const lines = (main: boolean) => {
      let d = ''
      const n = Math.ceil(Math.max(w, h) / s)
      for (let i = -n; i <= n; i++) if ((i % 3 === 0) === main) d += (x + i * s > 0 && x + i * s < w ? rule(i * s, false, w, h, dial) : '') + (y + i * s > 0 && y + i * s < h ? rule(i * s, true, w, h, dial) : '')
      return d
    }
    return (
      <G stroke={a.ink} fill="none">
        <Path d={lines(false)} strokeWidth={0.7} opacity={0.32} />
        <Path d={lines(true)} strokeWidth={1.2} opacity={0.55} />
        <Circle cx={x} cy={y} r={r * 1.09} strokeWidth={1.2} opacity={0.55} strokeDasharray="10 5" />
      </G>
    )
  }
  if (a.kind === 'scan') {
    let d = ''
    for (let k = -Math.floor(y / 5) * 5; y + k < h; k += 5) d += rule(k, true, w, h, dial)
    return (
      <G stroke={a.ink} fill="none">
        <Path d={d} strokeWidth={1} opacity={0.28} />
        <Circle cx={x} cy={y} r={r * 1.12} strokeWidth={1.4} opacity={0.75} strokeDasharray={`${f(r * 1.12 * 1.1)} ${f(r * 1.12 * (Math.PI / 2 - 1.1))}`} strokeDashoffset={f(-r * 1.12 * (Math.PI / 4 - 0.55))} />
      </G>
    )
  }
  if (a.kind === 'dunes')
    return (
      <>
        {a.glow.map((g, i) => (
          <Circle key={g} cx={x} cy={y} r={r * (1.05 + i * 0.12)} fill="none" stroke={g} strokeWidth={r * 0.14} opacity={0.3 - i * 0.12} />
        ))}
        {a.layers.map((color, i) => (
          <Path key={color} d={dunes(w, h, top + room * (0.4 + 0.24 * i), room * 0.3, 7 + i * 11)} fill={color} stroke="#c99a5a" strokeWidth={1} strokeOpacity={0.5} />
        ))}
      </>
    )
  if (a.kind === 'rhumb') {
    // rozeta hărților de navigație: 32 de linii care pleacă din busolă
    const far = Math.hypot(w, h)
    const rays = (keep: (i: number) => boolean) =>
      Array.from({ length: 32 }, (_, i) => i)
        .filter(keep)
        .map((i) => {
          const t = (i / 32) * 2 * Math.PI
          return `M${f(x + r * Math.cos(t))},${f(y + r * Math.sin(t))}L${f(x + far * Math.cos(t))},${f(y + far * Math.sin(t))}`
        })
        .join('')
    return (
      <G stroke={a.ink} fill="none">
        <Path d={rays((i) => i % 4 === 0)} strokeWidth={1.2} opacity={0.34} />
        <Path d={rays((i) => i % 4 !== 0)} strokeWidth={0.7} opacity={0.2} />
        <Circle cx={x} cy={y} r={r * 1.1} strokeWidth={0.8} opacity={0.4} />
        <Circle cx={x} cy={y} r={r * 1.13} strokeWidth={0.8} opacity={0.25} />
      </G>
    )
  }
  if (a.kind === 'radar') {
    const cross = [0, 90, 180, 270].map((deg) => {
      const t = (deg * Math.PI) / 180
      return `M${f(x + r * 1.04 * Math.cos(t))},${f(y + r * 1.04 * Math.sin(t))}L${f(x + 3000 * Math.cos(t))},${f(y + 3000 * Math.sin(t))}`
    })
    return (
      <G stroke={a.ink} fill="none">
        {[1.14, 1.5, 1.95, 2.5, 3.1].map((k, i) => (
          <Circle key={k} cx={x} cy={y} r={r * k} strokeWidth={1} opacity={0.5 - i * 0.07} />
        ))}
        <Path d={cross.join('')} strokeWidth={1} opacity={0.4} strokeDasharray="2 6" />
      </G>
    )
  }
  if (a.kind === 'stripes') {
    const mid = x + y
    return (
      <G fill="none">
        <Path d={stripe(mid - r * 0.62, r * 0.36, w, h, dial, open)} stroke={a.layers[0]} strokeWidth={r * 0.72} />
        <Path d={stripe(mid, r * 0.05, w, h, dial, open)} stroke={a.layers[1]} strokeWidth={r * 0.1} />
        <Path d={stripe(mid + r * 0.3, r * 0.09, w, h, dial, open)} stroke={a.layers[2]} strokeWidth={r * 0.18} />
      </G>
    )
  }
  if (a.kind === 'mesa' || a.kind === 'peaks') {
    const flat = a.kind === 'mesa'
    return (
      <>
        {a.glow.map((g, i) => (
          <Circle key={g} cx={x} cy={y} r={r * (1.05 + i * 0.11)} fill="none" stroke={g} strokeWidth={r * 0.13} opacity={flat ? 0.2 - i * 0.07 : 0.2 - i * 0.05} />
        ))}
        {a.layers.map((color, i) => {
          const amp = room * 0.3
          const m = ridge(w, h, top + amp + room * 0.24 * i, amp, 5 + i * 17, flat)
          return (
            <G key={color}>
              <Path d={m.d} fill={color} />
              {!flat && i === 0 && <Path d={m.caps} fill="#dff3fb" opacity={0.8} />}
              {flat && <Path d={m.d} fill="none" stroke={a.glow[0]} strokeWidth={1} opacity={0.35 - i * 0.1} />}
            </G>
          )
        })}
      </>
    )
  }
  return null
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
  const plain = c.bg[0] === c.bg[1]
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      {!plain && (
        <Defs>
          <LinearGradient id={`back-${theme}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.bg[0]} />
            <Stop offset={h > w ? 0.55 : 0.95} stopColor={c.bg[1]} />
          </LinearGradient>
        </Defs>
      )}
      <Path fillRule="evenodd" fill={plain ? c.bg[0] : `url(#back-${theme})`} d={`M0,0H${w}V${h}H0Z${open && lens ? `M${cx - hole},${cy}a${hole},${hole} 0 1 0 ${2 * hole},0a${hole},${hole} 0 1 0 ${-2 * hole},0Z` : ''}`} />
      {lens && <Art c={c} w={w} h={h} dial={{ x: cx, y: cy, r: lens.size / HOLE / 2, hole }} open={open} />}
    </Svg>
  )
})

/** dunga galben-negru de sub bara de sus */
export const HazardRule = memo(function HazardRule({ width }: { width: number }) {
  const H = 6
  return (
    <View style={{ height: H, backgroundColor: '#f7c600' }}>
    <Svg width={width} height={H}>
      <Path d={Array.from({ length: Math.ceil(width / 18) + 1 }, (_, i) => `M${i * 18},${H}L${i * 18 + 9},0H${i * 18 + 18}L${i * 18 + 9},${H}Z`).join('')} fill="#0a0b0c" />
    </Svg>
    </View>
  )
})
