import { memo, type ReactNode } from 'react'
import { Circle, Defs, G, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg'
import { OFFROAD_THEMES, type OffroadTheme, type OffroadThemeId } from '../../lib/offroadTheme'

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
/** cerc din liniuțe: una la `step` grade, cu `gap` grade între ele */
const dashes = (step: number, gap: number, r: number) => Array.from({ length: 360 / step }, (_, i) => arc(i * step + gap / 2, (i + 1) * step - gap / 2, r)).join('')
const CARDINAL = `M${at(90, 189)}L${at(90, 172)}M${at(180, 189)}L${at(180, 172)}M${at(270, 189)}L${at(270, 172)}`

interface Dial {
  under: (c: OffroadTheme) => ReactNode
  /** raza de la care pornesc cifrele și literele, mărimile lor */
  num: { r: number; size: number }
  letter: { r: number; size: number }
}

const DIALS: Record<OffroadThemeId, Dial> = {
  // gradații fine, ca pe un instrument
  slate: {
    num: { r: 152, size: 16 },
    letter: { r: 144, size: 28 },
    under: ({ ring }) => (
      <>
        <Circle cx={C} cy={C} r={RIM} fill="none" stroke={ring.edge} strokeWidth={3} />
        <Circle cx={C} cy={C} r={RIM - 3.5} fill="none" stroke={ring.extra[1]} strokeWidth={1.5} />
        <Path d={ticks(2, 10, 187, 180)} stroke={ring.tick} strokeWidth={1.1} opacity={0.75} />
        <Path d={ticks(10, 30, 187, 177)} stroke={ring.tickMain} strokeWidth={1.6} />
        <Path d={ticks(30, 90, 187, 172)} stroke={ring.tickMain} strokeWidth={2.4} />
        <Path d={CARDINAL} stroke={ring.letter} strokeWidth={4} />
      </>
    ),
  },
  // cerc din segmente verzi, cu reperele lungi peste ele
  avionics: {
    num: { r: 152, size: 15 },
    letter: { r: 144, size: 27 },
    under: ({ ring }) => (
      <>
        <Path d={dashes(10, 2.6, 188)} stroke={ring.extra[0]} strokeWidth={5} fill="none" />
        <Path d={ticks(5, 10, 182, 177)} stroke={ring.tick} strokeWidth={1.2} />
        <Path d={ticks(10, 30, 182, 176)} stroke={ring.tick} strokeWidth={1.6} />
        <Path d={ticks(30, 90, 189, 172)} stroke={ring.tickMain} strokeWidth={2.2} />
        <Path d={CARDINAL} stroke={ring.letter} strokeWidth={5} />
      </>
    ),
  },
  // cadran închis cu liniuțe ocru; rama de metal nu se rotește, e în Bezel
  rugged: {
    num: { r: 149, size: 15 },
    letter: { r: 143, size: 27 },
    under: ({ ring }) => (
      <>
        <Path d={dashes(10, 3, 176)} stroke={ring.extra[2]} strokeWidth={2.4} fill="none" opacity={0.85} />
        <Path d={ticks(10, 30, 179, 170)} stroke={ring.tick} strokeWidth={1.6} />
        <Path d={ticks(30, 90, 179, 167)} stroke={ring.tickMain} strokeWidth={2.4} />
        <Path d={`M${at(90, 179)}L${at(90, 168)}M${at(180, 179)}L${at(180, 168)}M${at(270, 179)}L${at(270, 168)}`} stroke={ring.letter} strokeWidth={4.5} />
      </>
    ),
  },
  // cerc bleumarin gros, gradații închise pe alb
  sunlight: {
    num: { r: 151, size: 15.5 },
    letter: { r: 144, size: 27 },
    under: ({ ring }) => (
      <>
        <Circle cx={C} cy={C} r={RIM - 3} fill="none" stroke={ring.edge} strokeWidth={6} />
        <Path d={ticks(5, 10, 184, 179)} stroke={ring.tick} strokeWidth={1.2} />
        <Path d={ticks(10, 30, 184, 176)} stroke={ring.tickMain} strokeWidth={1.5} />
        <Path d={ticks(30, 90, 184, 172)} stroke={ring.tickMain} strokeWidth={2.4} />
        <Path d={CARDINAL} stroke={ring.edge} strokeWidth={5} />
      </>
    ),
  },
  nightVision: {
    num: { r: 152, size: 15 },
    letter: { r: 144, size: 27 },
    under: ({ ring }) => (
      <>
        <Path d={dashes(10, 2, 188)} stroke={ring.extra[0]} strokeWidth={4.5} fill="none" />
        <Path d={ticks(5, 10, 183, 178)} stroke={ring.tick} strokeWidth={1.2} />
        <Path d={ticks(10, 30, 183, 176)} stroke={ring.tick} strokeWidth={1.8} />
        <Path d={ticks(30, 90, 189, 172)} stroke={ring.tickMain} strokeWidth={2.4} />
        <Path d={CARDINAL} stroke={ring.letter} strokeWidth={5} />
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
  return (
    <G>
      {/* inel, nu disc: prin mijloc se vede camera */}
      <Circle cx={C} cy={C} r={MID} fill="none" stroke={ring.band} strokeWidth={RIM - MAP} />
      {d.under(c)}
      <Path d={`M${at(0, theme === 'rugged' ? 179 : 189)}L${at(0, theme === 'rugged' ? 167 : 171)}`} stroke={ring.north} strokeWidth={5.5} />
      {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => {
        const main = a % 90 === 0
        const p = main ? d.letter : d.num
        return (
          <G key={a} transform={`rotate(${a} ${C} ${C})`}>
            <SvgText x={C} y={C - p.r} fill={a === 0 ? ring.north : main ? ring.letter : ring.numeral} fontSize={p.size} fontWeight={main ? '800' : '600'} textAnchor="middle">
              {main ? names[a / 90] : String(a)}
            </SvgText>
          </G>
        )
      })}
      <Circle cx={C} cy={C} r={MAP} fill={hole ? 'none' : ring.disc} stroke={ring.edge} strokeWidth={theme === 'sunlight' ? 1.5 : 2} />
    </G>
  )
})

/** Ce nu se rotește: rama de metal, cu lumina mereu de sus, crucea de vizare și reperul direcției. */
export const Bezel = memo(function Bezel({ theme }: { theme: OffroadThemeId }) {
  const { ring } = OFFROAD_THEMES[theme]
  const lugs = [0, 45, 90, 135, 180, 225, 270, 315]
  return (
    <>
      {theme === 'rugged' && (
        <>
          <Defs>
            <LinearGradient id="steel" x1="0" y1="0" x2="0.4" y2="1">
              <Stop offset="0" stopColor={ring.extra[1]} />
              <Stop offset="0.4" stopColor={ring.extra[0]} />
              <Stop offset="0.75" stopColor="#2e2d27" />
              <Stop offset="1" stopColor={ring.edge} />
            </LinearGradient>
          </Defs>
          <Path d={lugs.map((a) => `M${at(a - 6, 186)}L${at(a - 5, 199)}L${at(a + 5, 199)}L${at(a + 6, 186)}Z`).join('')} fill={ring.extra[0]} stroke={ring.extra[3]} strokeWidth={1.2} />
          <Circle cx={C} cy={C} r={187} fill="none" stroke="url(#steel)" strokeWidth={13} />
          <Circle cx={C} cy={C} r={193.5} fill="none" stroke={ring.extra[3]} strokeWidth={1.2} />
          <Circle cx={C} cy={C} r={180.5} fill="none" stroke={ring.extra[3]} strokeWidth={1.6} />
          {lugs.map((a) => {
            const [x, y] = polar(a, 190)
            return (
              <G key={a}>
                <Circle cx={x} cy={y} r={4} fill={ring.extra[1]} stroke={ring.extra[3]} strokeWidth={1.1} />
                <Path d={`M${x - 2.2},${y - 1.6}L${x + 2.2},${y + 1.6}`} stroke={ring.extra[3]} strokeWidth={1.1} />
              </G>
            )
          })}
        </>
      )}
      {theme === 'avionics' && (
        <G stroke={ring.tickMain} fill="none" opacity={0.55}>
          <Circle cx={C} cy={C} r={70} strokeWidth={1.3} />
          <Path d={`M${C - 122},${C}H${C - 24}M${C + 24},${C}H${C + 122}M${C},${C - 122}V${C - 24}M${C},${C + 24}V${C + 122}`} strokeWidth={1.1} />
        </G>
      )}
      <Path d={`M${C},${C - RIM + 14}L${C - 12},${C - RIM - 8}L${C + 12},${C - RIM - 8}Z`} fill={ring.pointer} stroke={ring.pointerEdge} strokeWidth={2} strokeLinejoin="round" />
    </>
  )
})
