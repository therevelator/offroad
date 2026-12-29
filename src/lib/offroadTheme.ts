/**
 * Temele ecranului principal: culori, scris, forma butoanelor și felul în care e desenat cadranul.
 * Doar date, fără React, ca să le poată verifica tools/offroad/check_theme.mts (contrast, câmpuri lipsă).
 * Foile și meniurile rămân neutre: acolo se citește și se alege, nu se conduce.
 */
export type OffroadThemeId = 'graphite' | 'expedition' | 'canyon' | 'topo' | 'rally' | 'polar' | 'nightwatch'

export interface OffroadTheme {
  id: OffroadThemeId
  /** numele, în română (cheia de traducere) */
  name: string
  hint: string
  /** fundalul, de sus în jos */
  bg: [string, string]
  /** desenul de pe fundal, în jurul busolei */
  art: { kind: 'none' } | { kind: 'rhumb' | 'contours' | 'radar'; ink: string } | { kind: 'mesa' | 'peaks'; layers: string[]; glow: string[] } | { kind: 'stripes'; layers: string[] }
  header: string
  /** linia de sub bara de sus; `hazard` = dungi galben-negru */
  rule: string | 'hazard'
  card: string
  chip: string
  border: string
  text: string
  muted: string
  /** scrisul direct pe fundal și în bara de sus: la temele cu carduri deschise e altul decât pe carduri */
  onBg: string
  onBgMuted: string
  onBgBad: string
  onHead: string
  ok: string
  warn: string
  bad: string
  /** scrisul peste un fond plin de culoarea respectivă */
  onOk: string
  onWarn: string
  onBad: string
  /** drumul de urmat și drumul făcut */
  way: string
  trail: string
  /** butonul de obstacol */
  hazard: string
  /** panourile peste harta mare și peste cameră */
  panel: string
  /** linia graficelor; ruliul și tangajul trebuie să se deosebească între ele */
  line: string
  roll: string
  pitch: string
  /** cifrele mari și titlurile */
  num: 'sans' | 'serif' | 'condensed' | 'mono'
  /** restul scrisului */
  body: 'sans' | 'serif' | 'condensed'
  italic?: boolean
  /** titlurile cu majuscule rărite */
  caps?: boolean
  radius: number
  /** butoanele rotunde: 1 = cerc, 0 = pătrat */
  round: number
  /** latura îngroșată a cardurilor */
  edge?: { side: 'left' | 'bottom'; color: string }
  /** ornamentul cardurilor: linie dublă sau colțare */
  decor?: { kind: 'inner' | 'brackets'; color: string }
  ring: {
    kind: OffroadThemeId
    band: string
    tick: string
    tickMain: string
    numeral: string
    letter: string
    north: string
    /** marginile inelului */
    edge: string
    /** ce culori mai are desenul inelului */
    extra: string[]
    /** mijlocul, cât nu se vede camera */
    disc: string
    /** reperul fix de sus și mașina din mijloc */
    pointer: string
    pointerEdge: string
  }
  dial: { sky: [string, string]; soil: [string, string, string]; ground: string; horizon: string; arcW: number; dash?: string }
}

/** marchează textele de tradus, ca în i18n, dar fără să tragă React în verificările din Node */
const N_ = (s: string) => s

export const OFFROAD_THEMES: Record<OffroadThemeId, OffroadTheme> = {
  graphite: {
    id: 'graphite',
    name: N_('Grafit'),
    hint: N_('Gri închis, simplu'),
    bg: ['#24272c', '#24272c'],
    art: { kind: 'none' },
    header: '#202328',
    rule: '#202328',
    card: '#2c2f35',
    chip: '#34383f',
    border: '#3a3e45',
    text: '#f2f4f7',
    muted: '#9aa0a8',
    onBg: '#f2f4f7',
    onBgMuted: '#9aa0a8',
    onBgBad: '#ff5a4f',
    onHead: '#f2f4f7',
    ok: '#3ccf6e',
    warn: '#f5a524',
    bad: '#ff5a4f',
    onOk: '#10140f',
    onWarn: '#202328',
    onBad: '#ffffff',
    way: '#37d5ff',
    trail: '#ff9f1c',
    hazard: '#ffd23f',
    panel: 'rgba(24,26,30,0.92)',
    line: '#8fb8de',
    roll: '#3b8eea',
    pitch: '#d9772b',
    num: 'sans',
    body: 'sans',
    radius: 12,
    round: 1,
    ring: { kind: 'graphite', band: '#15181c', tick: '#5d636c', tickMain: '#aab0b8', numeral: '#9aa0a8', letter: '#ffffff', north: '#ff5a4f', edge: '#5d636c', extra: [], disc: '#0e1013', pointer: '#ffffff', pointerEdge: '#0e1013' },
    dial: { sky: ['#1b2129', '#3a4653'], soil: ['#8a6238', '#4d3822', '#241b12'], ground: '#b98a55', horizon: '#ffffff', arcW: 6 },
  },
  expedition: {
    id: 'expedition',
    name: N_('Expediție'),
    hint: N_('Alamă, hârtie veche și cerneală'),
    bg: ['#2b2117', '#1b140d'],
    art: { kind: 'rhumb', ink: '#c79a4b' },
    header: '#1d150d',
    rule: '#a87a2c',
    card: '#efe2c0',
    chip: '#e3d2a6',
    border: '#a87a2c',
    text: '#2d1f10',
    muted: '#6a5234',
    onBg: '#f4e6c2',
    onBgMuted: '#cdb588',
    onBgBad: '#ff8a73',
    onHead: '#f4e6c2',
    ok: '#3f6b2a',
    warn: '#9a4a00',
    bad: '#a3201a',
    onOk: '#fff8e4',
    onWarn: '#fff8e4',
    onBad: '#fff8e4',
    way: '#0f5f78',
    trail: '#9c3d12',
    hazard: '#8a5200',
    panel: 'rgba(239,226,192,0.95)',
    line: '#7a4a1c',
    roll: '#1f5f8a',
    pitch: '#a8481a',
    num: 'serif',
    body: 'serif',
    radius: 5,
    round: 1,
    decor: { kind: 'inner', color: '#c9a967' },
    ring: { kind: 'expedition', band: '#efe2c0', tick: '#8a6a3c', tickMain: '#3a2814', numeral: '#5a4224', letter: '#2d1f10', north: '#a3201a', edge: '#6b4a17', extra: ['#f6e2a4', '#b98a3a', '#5f4114'], disc: '#f4ead0', pointer: '#a3201a', pointerEdge: '#f6e2a4' },
    dial: { sky: ['#cfe0dc', '#f4e6c2'], soil: ['#a87a45', '#7a5530', '#4a331c'], ground: '#5f4114', horizon: '#5a4224', arcW: 4 },
  },
  canyon: {
    id: 'canyon',
    name: N_('Canion'),
    hint: N_('Apus peste stânci roșii'),
    bg: ['#2a1326', '#7c3222'],
    art: { kind: 'mesa', layers: ['#642a22', '#4a1f20', '#2f151b'], glow: ['#f08a4b', '#c4553a'] },
    header: '#220f20',
    rule: '#e8894a',
    card: '#43202a',
    chip: '#572a30',
    border: '#6d3638',
    text: '#ffeedd',
    muted: '#e0b094',
    onBg: '#ffeedd',
    onBgMuted: '#f0c6ac',
    onBgBad: '#ff9a90',
    onHead: '#ffeedd',
    ok: '#58d3b4',
    warn: '#ffb648',
    bad: '#ff6257',
    onOk: '#1f1016',
    onWarn: '#2a1320',
    onBad: '#260a0a',
    way: '#5fe0e6',
    trail: '#ffb648',
    hazard: '#ffd27a',
    panel: 'rgba(47,21,27,0.93)',
    line: '#f7a56b',
    roll: '#5fc3e0',
    pitch: '#f2924a',
    num: 'sans',
    body: 'sans',
    radius: 18,
    round: 1,
    edge: { side: 'bottom', color: '#c4553a' },
    ring: { kind: 'canyon', band: '#38191f', tick: '#a8604a', tickMain: '#f2b184', numeral: '#e0b094', letter: '#ffeedd', north: '#38191f', edge: '#e8894a', extra: ['#c4553a', '#8a3a30', '#ffd27a'], disc: '#241016', pointer: '#ffd27a', pointerEdge: '#2a1326' },
    dial: { sky: ['#4a2340', '#d9744a'], soil: ['#a8492f', '#6d2c25', '#33161a'], ground: '#ffb98a', horizon: '#ffeedd', arcW: 7 },
  },
  topo: {
    id: 'topo',
    name: N_('Topo'),
    hint: N_('Hartă pe hârtie, deschisă: pentru soare puternic'),
    bg: ['#eef0dc', '#e4e8cf'],
    art: { kind: 'contours', ink: '#b98a55' },
    header: '#1f4a35',
    rule: '#e2571e',
    card: '#fffef7',
    chip: '#fffef7',
    border: '#7d9479',
    text: '#14261c',
    muted: '#4a5c4e',
    onBg: '#14261c',
    onBgMuted: '#47594b',
    onBgBad: '#b81d19',
    onHead: '#f7f7e6',
    ok: '#1d7a3e',
    warn: '#a84300',
    bad: '#c0201c',
    onOk: '#ffffff',
    onWarn: '#ffffff',
    onBad: '#ffffff',
    way: '#0063a6',
    trail: '#d9480f',
    hazard: '#a35a00',
    panel: 'rgba(255,254,247,0.95)',
    line: '#1f6a47',
    roll: '#0063a6',
    pitch: '#c2500f',
    num: 'condensed',
    body: 'sans',
    radius: 4,
    round: 0.36,
    edge: { side: 'left', color: '#1f6a47' },
    ring: { kind: 'topo', band: '#fffef7', tick: '#6d8a74', tickMain: '#14402b', numeral: '#33523f', letter: '#14402b', north: '#d1410c', edge: '#14402b', extra: ['#d1410c', '#dfe6cc'], disc: '#f7f7e6', pointer: '#d1410c', pointerEdge: '#fffef7' },
    dial: { sky: ['#b9dcec', '#e8f3ee'], soil: ['#b58a58', '#8f6a40', '#6b4c2c'], ground: '#4a3218', horizon: '#14402b', arcW: 6 },
  },
  rally: {
    id: 'rally',
    name: N_('Raliu'),
    hint: N_('Negru, galben, cifre late: se citește dintr-o privire'),
    bg: ['#0f1012', '#0f1012'],
    art: { kind: 'stripes', layers: ['#1c1e22', '#f7c600', '#26292f'] },
    header: '#0a0b0c',
    rule: 'hazard',
    card: '#1b1d21',
    chip: '#26292f',
    border: '#34383f',
    text: '#ffffff',
    muted: '#b4bac2',
    onBg: '#ffffff',
    onBgMuted: '#b4bac2',
    onBgBad: '#ff4438',
    onHead: '#ffffff',
    ok: '#5fe36a',
    warn: '#ff9a1f',
    bad: '#ff4438',
    onOk: '#0a0b0c',
    onWarn: '#0a0b0c',
    onBad: '#0a0b0c',
    way: '#4cc9ff',
    trail: '#ff9a1f',
    hazard: '#f7c600',
    panel: 'rgba(12,13,15,0.93)',
    line: '#f7c600',
    roll: '#4cb4ff',
    pitch: '#ff8a3c',
    num: 'condensed',
    body: 'condensed',
    italic: true,
    caps: true,
    radius: 3,
    round: 0.2,
    edge: { side: 'left', color: '#f7c600' },
    ring: { kind: 'rally', band: '#0a0b0c', tick: '#6d737c', tickMain: '#f7c600', numeral: '#d6dae0', letter: '#ffffff', north: '#0a0b0c', edge: '#ffffff', extra: ['#ffffff', '#f7c600'], disc: '#0a0b0c', pointer: '#f7c600', pointerEdge: '#0a0b0c' },
    dial: { sky: ['#15171a', '#30343b'], soil: ['#6b6f76', '#3a3d43', '#1a1c1f'], ground: '#f7c600', horizon: '#ffffff', arcW: 9, dash: '6 2.5' },
  },
  polar: {
    id: 'polar',
    name: N_('Polar'),
    hint: N_('Gheață și auroră boreală'),
    bg: ['#06101f', '#123450'],
    art: { kind: 'peaks', layers: ['#1a4260', '#12314b', '#0b2136'], glow: ['#3df0a8', '#36c6e8', '#8d6bff'] },
    header: '#050d1a',
    rule: '#36c6a8',
    card: '#12304a',
    chip: '#193d5a',
    border: '#2f6486',
    text: '#eefaff',
    muted: '#a5c8db',
    onBg: '#eefaff',
    onBgMuted: '#a5c8db',
    onBgBad: '#ff8086',
    onHead: '#eefaff',
    ok: '#4fe8a5',
    warn: '#ffc45c',
    bad: '#ff6f76',
    onOk: '#06121c',
    onWarn: '#06121c',
    onBad: '#1c060a',
    way: '#6fe3ff',
    trail: '#ffb35c',
    hazard: '#ffe08a',
    panel: 'rgba(8,24,40,0.92)',
    line: '#5fe8c4',
    roll: '#6cb8ff',
    pitch: '#ffa25e',
    num: 'sans',
    body: 'sans',
    radius: 20,
    round: 1,
    ring: { kind: 'polar', band: '#081a2e', tick: '#3f7393', tickMain: '#bfeaff', numeral: '#a5c8db', letter: '#eefaff', north: '#4fe8a5', edge: '#2f6486', extra: ['#3df0a8', '#36c6e8', '#8d6bff'], disc: '#06121f', pointer: '#eefaff', pointerEdge: '#06101f' },
    dial: { sky: ['#071a30', '#2b6e8c'], soil: ['#e6f4fb', '#9fc4d8', '#4f7a94'], ground: '#ffffff', horizon: '#eefaff', arcW: 4 },
  },
  nightwatch: {
    id: 'nightwatch',
    name: N_('Nocturn'),
    hint: N_('Negru cu chihlimbar: nu te orbește noaptea'),
    bg: ['#000000', '#000000'],
    art: { kind: 'radar', ink: '#7a4a12' },
    header: '#000000',
    rule: '#5c3a10',
    card: '#0a0703',
    chip: '#140d05',
    border: '#4a300e',
    text: '#ffb648',
    muted: '#c08438',
    onBg: '#ffb648',
    onBgMuted: '#c08438',
    onBgBad: '#ff4436',
    onHead: '#ffb648',
    ok: '#d9a441',
    warn: '#ff7d26',
    bad: '#ff4436',
    onOk: '#0a0703',
    onWarn: '#0a0703',
    onBad: '#0a0703',
    way: '#ffe9b0',
    trail: '#c9822c',
    hazard: '#ffcf6a',
    panel: 'rgba(6,4,2,0.93)',
    line: '#e39a35',
    roll: '#ffd98a',
    pitch: '#e06a28',
    num: 'mono',
    body: 'sans',
    radius: 2,
    round: 1,
    decor: { kind: 'brackets', color: '#c08438' },
    ring: { kind: 'nightwatch', band: '#000000', tick: '#7a4f1a', tickMain: '#d18f36', numeral: '#c08438', letter: '#ffb648', north: '#ffe9b0', edge: '#7a4f1a', extra: ['#3a250a'], disc: '#000000', pointer: '#ffe9b0', pointerEdge: '#000000' },
    dial: { sky: ['#000000', '#120b03'], soil: ['#4a2f0f', '#2a1a08', '#0d0803'], ground: '#d18f36', horizon: '#c08438', arcW: 3, dash: '2 2.5' },
  },
}

export const THEME_IDS = Object.keys(OFFROAD_THEMES) as OffroadThemeId[]

/** tema salvată; una necunoscută (setări dintr-o versiune mai nouă) = cea implicită */
export const offroadTheme = (id: string | null | undefined): OffroadTheme => OFFROAD_THEMES[id as OffroadThemeId] ?? OFFROAD_THEMES.graphite
