import { memo, type ReactNode } from 'react'
import { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg'
import { OFFROAD_THEMES, type OffroadTheme, type OffroadThemeId } from '../../lib/offroadTheme'
import { fontOf } from './theme'

/** desenăm într-un pătrat de 400, scalat la mărimea cerută */
export const C = 200
export const RIM = 192
export const MAP = 140
const MID = (RIM + MAP) / 2

const polar = (deg: number, r: number): [number, number] => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)]
const at = (deg: number, r: number) => polar(deg, r).map((v) => v.toFixed(1)).join(',')

/** liniuțe între două raze, din `step` în `step` grade, fără multiplii lui `skip` */
function ticks(step: number, skip: number, r1: number, r2: number) {
  let d = ''
  for (let a = 0; a < 360; a += step) if (!skip || a % skip) d += `M${at(a, r1)}L${at(a, r2)}`
  return d
}
/** bucăți de cerc, ca benzi: de la a la b grade */
const arc = (a: number, b: number, r: number) => `M${at(a, r)}A${r},${r} 0 0 1 ${at(b, r)}`

const mix = (a: string, b: string, t: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')

interface Dial {
  /** sub cifre */
  under: (c: OffroadTheme) => ReactNode
  /** raza de la care pornesc cifrele și literele, mărimile lor */
  num: { r: number; size: number }
  letter: { r: number; size: number; weight?: '400' | '700' | '800' }
  /** litera N are un fundal plin */
  badge?: (c: OffroadTheme) => ReactNode
}

const band = (c: OffroadTheme) => <Circle cx={C} cy={C} r={MID} fill="none" stroke={c.ring.band} strokeWidth={RIM - MAP} />

const DIALS: Record<OffroadThemeId, Dial> = {
  graphite: {
    num: { r: 152, size: 16 },
    letter: { r: 143, size: 31 },
    under: ({ ring }) => (
      <>
        <Circle cx={C} cy={C} r={RIM} fill="none" stroke={ring.edge} strokeWidth={2.5} />
        <Circle cx={C} cy={C} r={RIM - 5} fill="none" stroke="#000" strokeWidth={1.5} opacity={0.5} />
        <Path d={ticks(5, 10, 188, 180)} stroke={ring.tick} strokeWidth={1.5} />
        <Path d={ticks(10, 30, 188, 175)} stroke={ring.tickMain} strokeWidth={2} />
        <Path d={ticks(30, 90, 188, 172)} stroke={ring.letter} strokeWidth={3} />
        <Path d={ticks(90, 360, 188, 172)} stroke={ring.letter} strokeWidth={5} />
        <Path d={`M${at(0, 188)}L${at(0, 172)}`} stroke={ring.north} strokeWidth={5} />
      </>
    ),
  },
  // cadran de busolă veche: hârtie, gradații fine, vârfuri de stea pe jumătate umbrite între punctele cardinale
  expedition: {
    num: { r: 158, size: 16 },
    letter: { r: 146, size: 30, weight: '700' },
    under: ({ ring }) => (
      <>
        <Path d={ticks(2, 10, 181, 176)} stroke={ring.tick} strokeWidth={0.9} />
        <Path d={ticks(10, 0, 181, 173)} stroke={ring.tickMain} strokeWidth={1.6} />
        <Circle cx={C} cy={C} r={181} fill="none" stroke={ring.tickMain} strokeWidth={1} />
        <Circle cx={C} cy={C} r={176} fill="none" stroke={ring.tick} strokeWidth={0.6} />
        {[45, 135, 225, 315].map((a) => (
          <G key={a}>
            <Path d={`M${at(a, 172)}L${at(a - 4.5, 148)}L${at(a, 142)}Z`} fill={ring.tickMain} />
            <Path d={`M${at(a, 172)}L${at(a + 4.5, 148)}L${at(a, 142)}Z`} fill={ring.extra[1]} stroke={ring.tickMain} strokeWidth={0.7} strokeLinejoin="round" />
          </G>
        ))}
        {/* vârf mic la nord, deasupra literei */}
        <Path d={`M${at(0, 185)}L${at(-2.6, 172)}L${at(0, 175)}L${at(2.6, 172)}Z`} fill={ring.north} />
      </>
    ),
  },
  // straturi de rocă pe margine și raze de soare spre interior
  canyon: {
    num: { r: 149, size: 15 },
    letter: { r: 144, size: 28 },
    under: ({ ring }) => (
      <>
        <Circle cx={C} cy={C} r={189} fill="none" stroke={ring.edge} strokeWidth={6} />
        <Circle cx={C} cy={C} r={183.5} fill="none" stroke={ring.extra[0]} strokeWidth={5} />
        <Circle cx={C} cy={C} r={179} fill="none" stroke={ring.extra[1]} strokeWidth={4} />
        <Path d={Array.from({ length: 36 }, (_, i) => i * 10).filter((a) => a % 30).map((a) => `M${at(a, 177)}L${at(a - 2.1, 168)}L${at(a + 2.1, 168)}Z`).join('')} fill={ring.tick} />
        <Path d={ticks(30, 90, 177, 166)} stroke={ring.tickMain} strokeWidth={4} strokeLinecap="round" />
        <Path d={ticks(90, 360, 177, 171)} stroke={ring.letter} strokeWidth={5} strokeLinecap="round" />
      </>
    ),
    badge: ({ ring }) => <Circle cx={C} cy={C - 154} r={17.5} fill={ring.extra[2]} />,
  },
  // busolă de orientare: gradații din 2 în 2, săgeata dublă de nord
  topo: {
    num: { r: 156, size: 16 },
    letter: { r: 145, size: 29 },
    under: ({ ring }) => (
      <>
        <Circle cx={C} cy={C} r={RIM - 1.5} fill="none" stroke={ring.edge} strokeWidth={4} />
        <Path d={ticks(2, 10, 189, 183)} stroke={ring.tick} strokeWidth={1.1} />
        <Path d={ticks(10, 30, 189, 178)} stroke={ring.tickMain} strokeWidth={1.8} />
        <Path d={ticks(30, 0, 189, 174)} stroke={ring.tickMain} strokeWidth={3} />
        <Path d={`${arc(-9, 9, 184)}`} stroke={ring.extra[0]} strokeWidth={11} fill="none" />
      </>
    ),
  },
  // rama în carouri și blocuri late
  rally: {
    num: { r: 149, size: 20 },
    letter: { r: 144, size: 31 },
    under: ({ ring }) => (
      <>
        <Circle cx={C} cy={C} r={188} fill="none" stroke={ring.band} strokeWidth={9} />
        <Path d={Array.from({ length: 36 }, (_, i) => arc(i * 10, i * 10 + 5, 190)).join('')} stroke={ring.extra[0]} strokeWidth={4.5} fill="none" />
        <Path d={Array.from({ length: 36 }, (_, i) => arc(i * 10 + 5, i * 10 + 10, 185.5)).join('')} stroke={ring.extra[0]} strokeWidth={4.5} fill="none" />
        <Path d={ticks(10, 30, 181, 173)} stroke={ring.tick} strokeWidth={4} />
        <Path d={ticks(30, 360, 181, 171)} stroke={ring.tickMain} strokeWidth={7} />
      </>
    ),
    badge: ({ ring }) => <Path d={`M${C - 15},${C - 171}H${C + 21}L${C + 15},${C - 140}H${C - 21}Z`} fill={ring.extra[1]} />,
  },
  // aurora merge în jurul ramei; restul e subțire, ca pe gheață
  polar: {
    num: { r: 154, size: 14 },
    letter: { r: 145, size: 27, weight: '700' },
    under: ({ ring }) => {
      const [a, b, c] = ring.extra
      const hue = (t: number) => (t < 1 / 3 ? mix(a, b, t * 3) : t < 2 / 3 ? mix(b, c, t * 3 - 1) : mix(c, a, t * 3 - 2))
      return (
        <>
          {Array.from({ length: 60 }, (_, i) => (
            <G key={i}>
              <Path d={arc(i * 6 - 0.3, i * 6 + 6.3, 189)} stroke={hue(i / 60)} strokeWidth={5} fill="none" />
              <Path d={arc(i * 6, i * 6 + 6, 181)} stroke={hue(i / 60)} strokeWidth={11} opacity={0.16} fill="none" />
            </G>
          ))}
          <Path d={ticks(5, 10, 184, 179)} stroke={ring.tick} strokeWidth={1.2} />
          <Path d={ticks(10, 30, 184, 176)} stroke={ring.tickMain} strokeWidth={1.4} />
          <Path d={ticks(30, 0, 184, 171)} stroke={ring.letter} strokeWidth={2.4} strokeLinecap="round" />
        </>
      )
    },
  },
  // doar linii subțiri, cât mai puțină lumină
  nightwatch: {
    num: { r: 153, size: 14 },
    letter: { r: 145, size: 28 },
    under: ({ ring }) => (
      <>
        <Circle cx={C} cy={C} r={RIM - 1} fill="none" stroke={ring.edge} strokeWidth={1.4} />
        <Circle cx={C} cy={C} r={172} fill="none" stroke={ring.extra[0]} strokeWidth={1} />
        <Path d={ticks(5, 10, 189, 183)} stroke={ring.tick} strokeWidth={1.4} />
        <Path d={ticks(10, 30, 189, 179)} stroke={ring.tickMain} strokeWidth={1.6} />
        <Path d={ticks(30, 0, 189, 173)} stroke={ring.letter} strokeWidth={3} />
      </>
    ),
  },
  // inel din segmente de oțel; cele patru de la punctele cardinale sunt portocalii
  tacticalDark: {
    num: { r: 151, size: 17 },
    letter: { r: 145, size: 29 },
    under: ({ ring }) => (
      <>
        <Path d={Array.from({ length: 12 }, (_, i) => i * 30).filter((a) => a % 90).map((a) => arc(a - 13.5, a + 13.5, 187)).join('')} stroke={ring.extra[0]} strokeWidth={9} fill="none" />
        <Path d={[0, 90, 180, 270].map((a) => arc(a - 13.5, a + 13.5, 187)).join('')} stroke={ring.extra[1]} strokeWidth={9} fill="none" />
        <Path d={ticks(3, 15, 180, 176)} stroke={ring.tick} strokeWidth={1.2} />
        <Path d={ticks(15, 30, 180, 173)} stroke={ring.tickMain} strokeWidth={1.8} />
        <Path d={ticks(30, 0, 180, 170)} stroke={ring.letter} strokeWidth={2.6} />
      </>
    ),
  },
  // profil de anvelopă: crampoane late, pe rând lungi și scurte
  bajaDaylight: {
    num: { r: 150, size: 16 },
    letter: { r: 144, size: 29 },
    under: ({ ring }) => {
      const lug = (a: number, low: number) => `M${at(a - 3.6, 192)}L${at(a + 2.4, 192)}L${at(a + 3.8, low)}L${at(a - 1.6, low)}Z`
      const all = Array.from({ length: 36 }, (_, i) => i * 10)
      return (
        <>
          <Path d={all.filter((a) => a % 90).map((a) => lug(a, a % 20 ? 181 : 175)).join('')} fill={ring.extra[0]} />
          <Path d={all.filter((a) => a % 90 === 0).map((a) => lug(a, 173)).join('')} fill={ring.extra[1]} />
          <Path d={ticks(10, 30, 172, 169)} stroke={ring.tick} strokeWidth={1.6} />
        </>
      )
    },
  },
  // felie de trunchi: scoarță, inele de creștere, ace de brad la gradații
  forestTopo: {
    num: { r: 150, size: 15 },
    letter: { r: 144, size: 28 },
    under: ({ ring }) => {
      const grown = (r: number, k: number) =>
        `${Array.from({ length: 120 }, (_, i) => `${i ? 'L' : 'M'}${at(i * 3, r + 0.9 * Math.sin((i * 3 * Math.PI * 5) / 180 + k) + 0.7 * Math.sin((i * 3 * Math.PI * 9) / 180 - k * 2))}`).join('')}Z`
      return (
        <>
          <Circle cx={C} cy={C} r={189} fill="none" stroke={ring.edge} strokeWidth={5} />
          <Path d={[184, 180.5, 176].map(grown).join('')} fill="none" stroke={ring.extra[0]} strokeWidth={1.1} />
          <Path d={[171, 164, 156, 148].map(grown).join('')} fill="none" stroke={ring.extra[1]} strokeWidth={0.9} />
          <Path d={Array.from({ length: 36 }, (_, i) => i * 10).filter((a) => a % 30).map((a) => `M${at(a, 185)}L${at(a, 173)}M${at(a - 1.8, 181)}L${at(a, 177)}L${at(a + 1.8, 181)}`).join('')} fill="none" stroke={ring.tick} strokeWidth={1.4} />
          <Path d={ticks(30, 360, 186, 170)} stroke={ring.tickMain} strokeWidth={3} strokeLinecap="round" />
          <Path d={`M${at(0, 190)}L${at(-3.2, 170)}L${at(3.2, 170)}Z`} fill={ring.north} />
        </>
      )
    },
  },
  // ca prin ocular: linie groasă întreruptă și repere scurte
  nightVision: {
    num: { r: 152, size: 14 },
    letter: { r: 144, size: 28 },
    under: ({ ring }) => (
      <>
        <Path d={Array.from({ length: 36 }, (_, i) => arc(i * 10 + 1.6, i * 10 + 8.4, 189)).join('')} stroke={ring.extra[0]} strokeWidth={4} fill="none" />
        <Path d={ticks(10, 30, 191, 180)} stroke={ring.tick} strokeWidth={1.6} />
        <Path d={ticks(30, 90, 191, 174)} stroke={ring.tickMain} strokeWidth={2.4} />
        <Path d={ticks(90, 0, 191, 172)} stroke={ring.letter} strokeWidth={6} />
      </>
    ),
  },
}

/** Cadranul care se rotește: gradații, cifre, punctele cardinale. Se desenează o dată pentru fiecare temă. */
export const Rose = memo(function Rose({ letters, hole, theme }: { letters: string; hole: boolean; theme: OffroadThemeId }) {
  const names = letters.split(' ')
  const c = OFFROAD_THEMES[theme]
  const { ring } = c
  const d = DIALS[theme]
  const font = fontOf(c.num)
  return (
    <G>
      {/* inel, nu disc: prin mijloc se vede camera */}
      {band(c)}
      {d.under(c)}
      {d.badge?.(c)}
      {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => {
        const main = a % 90 === 0
        const p = main ? d.letter : d.num
        return (
          <G key={a} transform={`rotate(${a} ${C} ${C})`}>
            <SvgText x={C} y={C - p.r} fill={a === 0 ? ring.north : main ? ring.letter : ring.numeral} fontSize={p.size} fontWeight={main ? (d.letter.weight ?? '800') : '700'} fontStyle={c.italic ? 'italic' : 'normal'} fontFamily={font} textAnchor="middle">
              {main ? names[a / 90] : String(a)}
            </SvgText>
          </G>
        )
      })}
      <Circle cx={C} cy={C} r={MAP} fill={hole ? 'none' : ring.disc} stroke={ring.edge} strokeWidth={theme === 'expedition' || theme === 'rally' ? 3.5 : 2} />
    </G>
  )
})

/** Ce nu se rotește: rama de alamă, cu lumina mereu de sus, și reperul direcției. */
export const Bezel = memo(function Bezel({ theme }: { theme: OffroadThemeId }) {
  const { ring } = OFFROAD_THEMES[theme]
  const [a, b, e] = ring.extra
  return (
    <>
      {theme === 'expedition' && (
        <>
          <Defs>
            <LinearGradient id="brass" x1="0" y1="0" x2="0.35" y2="1">
              <Stop offset="0" stopColor={a} />
              <Stop offset="0.45" stopColor={b} />
              <Stop offset="0.8" stopColor={e} />
              <Stop offset="1" stopColor={b} />
            </LinearGradient>
          </Defs>
          <Circle cx={C} cy={C} r={188} fill="none" stroke="url(#brass)" strokeWidth={12} />
          <Circle cx={C} cy={C} r={194} fill="none" stroke={e} strokeWidth={1.2} />
          <Circle cx={C} cy={C} r={182} fill="none" stroke={e} strokeWidth={1.2} />
          {[45, 135, 225, 315].map((x) => (
            <Circle key={x} cx={polar(x, 188)[0]} cy={polar(x, 188)[1]} r={3} fill={b} stroke={e} strokeWidth={1.2} />
          ))}
        </>
      )}
      {theme === 'nightwatch' && <Rect x={C - 1} y={C - MAP} width={2} height={9} fill={ring.pointer} />}
      <Path d={`M${C},${C - RIM + 14}L${C - 12},${C - RIM - 8}L${C + 12},${C - RIM - 8}Z`} fill={ring.pointer} stroke={ring.pointerEdge} strokeWidth={2} strokeLinejoin="round" />
    </>
  )
})
