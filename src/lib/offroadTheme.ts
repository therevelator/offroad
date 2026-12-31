/**
 * Temele ecranului principal, după machetele lui Ionut (29 dec 2026): cea generală și încă patru.
 * Doar date, fără React, ca să le poată verifica tools/offroad/check_theme.mts (contrast, câmpuri lipsă).
 * Foile și meniurile rămân neutre: acolo se citește și se alege, nu se conduce.
 */
export type OffroadThemeId = 'slate' | 'avionics' | 'rugged' | 'sunlight' | 'nightVision'

export interface OffroadTheme {
  id: OffroadThemeId
  /** numele, în română (cheia de traducere) */
  name: string
  hint: string
  /** fundalul, de sus în jos */
  bg: [string, string]
  header: string
  /** linia de sub bara de sus și de deasupra celei de jos */
  rule: string
  card: string
  /** muchia de sus a cardurilor, luminată */
  edge: string
  chip: string
  border: string
  text: string
  muted: string
  /** scrisul direct pe fundal și în bara de sus */
  onBg: string
  onBgMuted: string
  onBgBad: string
  onHead: string
  /** culoarea temei: litera direcției, acele, cifrele cadranelor */
  accent: string
  /** butonul pornit („Telefon în suport”) */
  on: { bg: string; text: string; border: string; glow?: string }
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
  /** titlul din bara de sus */
  title: 'sans' | 'mono'
  radius: number
  /** nituri în colțurile cardurilor și muchii de metal */
  bolts?: boolean
  ring: {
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
  dial: { /** fundalul rotund */ face: [string, string]; /** pământul, de la linie în jos */ soil: [string, string]; ground: string; horizon: string; /** arcul cât e bine */ arc: string; /** mașina: în culoarea ei, din linii sau într-o singură nuanță */ car: 'own' | 'wire' | 'tone'; ink?: [string, string] }
  /** harta, cât culorile ei sunt pe Automat */
  map: 'slate' | 'avionics' | 'rugged' | 'paper' | 'red'
}

/** marchează textele de tradus, ca în i18n, dar fără să tragă React în verificările din Node */
const N_ = (s: string) => s

export const OFFROAD_THEMES: Record<OffroadThemeId, OffroadTheme> = {
  slate: {
    id: 'slate',
    name: N_('Overland'),
    hint: N_('Ardezie și coral: aspectul general'),
    bg: ['#151d24', '#0a0f14'],
    header: '#232c35',
    rule: '#3d4954',
    card: '#25303a',
    edge: '#4a5864',
    chip: '#2c3843',
    border: '#3b4852',
    text: '#f1f4f6',
    muted: '#a9b4bd',
    onBg: '#ffffff',
    onBgMuted: '#a9b4bd',
    onBgBad: '#ff6a60',
    onHead: '#eef2f5',
    accent: '#ff7369',
    on: { bg: '#fb6b62', text: '#2b0c0a', border: '#ff9a92', glow: 'rgba(251,107,98,0.45)' },
    ok: '#4fd58c',
    warn: '#ffb13d',
    bad: '#ff6a5f',
    onOk: '#0b1410',
    onWarn: '#1c1204',
    onBad: '#200504',
    way: '#5cc8f0',
    trail: '#ff9f43',
    hazard: '#ffd166',
    panel: 'rgba(21,28,35,0.93)',
    line: '#8fc1e0',
    roll: '#5cb8f0',
    pitch: '#ff8a6a',
    title: 'sans',
    radius: 9,
    ring: { band: '#1c252d', tick: '#8b98a3', tickMain: '#dfe6eb', numeral: '#a9b4bd', letter: '#f4f7f9', north: '#ff6a60', edge: '#55636f', extra: ['#2c3843', '#0b1015'], disc: '#121a20', pointer: '#ff4a40', pointerEdge: '#2b0c0a' },
    dial: { face: ['#161e25', '#1c262e'], soil: ['#7d3a38', '#2a2226'], ground: '#ff6a60', horizon: '#c9d2d9', arc: '#e0776f', car: 'own' },
    map: 'slate',
  },
  avionics: {
    id: 'avionics',
    name: N_('Avionics'),
    hint: N_('Bord de avion: verde pe negru, repere fine'),
    bg: ['#071617', '#03100f'],
    header: '#102d28',
    rule: '#2f6b57',
    card: '#0f2a25',
    edge: '#3d8068',
    chip: '#143730',
    border: '#2a5f4e',
    text: '#c6f5d2',
    muted: '#86c39d',
    onBg: '#b4efc4',
    onBgMuted: '#86c39d',
    onBgBad: '#ff6f5c',
    onHead: '#b4efc4',
    accent: '#8fe8ab',
    on: { bg: '#2b6a4c', text: '#e6ffec', border: '#a4f2bd', glow: 'rgba(125,232,160,0.25)' },
    ok: '#8fe8ab',
    warn: '#ffb24d',
    bad: '#ff6552',
    onOk: '#04140d',
    onWarn: '#1d1002',
    onBad: '#1f0503',
    way: '#6fd6ff',
    trail: '#ffb24d',
    hazard: '#ffa64a',
    panel: 'rgba(9,32,28,0.93)',
    line: '#8fe8ab',
    roll: '#6fd6ff',
    pitch: '#ffa64a',
    title: 'mono',
    radius: 7,
    ring: { band: '#0c2622', tick: '#4c9478', tickMain: '#9fe9b6', numeral: '#8fcfa5', letter: '#d3fbdc', north: '#ff6552', edge: '#4c9478', extra: ['#6fc191', '#ffa64a'], disc: '#071715', pointer: '#ff9a3f', pointerEdge: '#1d1002' },
    dial: { face: ['#0a221e', '#0c2b25'], soil: ['#2f8a5f', '#0c2b25'], ground: '#8fe8ab', horizon: '#8fe8ab', arc: '#6fc191', car: 'wire', ink: ['#0b2a22', '#8ff0b0'] },
    map: 'avionics',
  },
  rugged: {
    id: 'rugged',
    name: N_('Rough & Rugged'),
    hint: N_('Tablă vopsită, nituri și dungi de avertizare'),
    bg: ['#2b2a26', '#1b1a17'],
    header: '#2f2e29',
    rule: '#54524a',
    card: '#38372f',
    edge: '#646152',
    chip: '#403e35',
    border: '#1c1b17',
    text: '#f1e8d3',
    muted: '#c0b79f',
    onBg: '#f1e8d3',
    onBgMuted: '#c0b79f',
    onBgBad: '#ff6a50',
    onHead: '#f1e8d3',
    accent: '#ecb055',
    on: { bg: '#6b4c1a', text: '#fff0cf', border: '#d39a3f' },
    ok: '#9fd07a',
    warn: '#f2a93b',
    bad: '#ff7860',
    onOk: '#121a0c',
    onWarn: '#1c1204',
    onBad: '#200704',
    way: '#6cc4ea',
    trail: '#f2a93b',
    hazard: '#f2b33d',
    panel: 'rgba(42,41,36,0.94)',
    line: '#ecb055',
    roll: '#6cc4ea',
    pitch: '#f2953b',
    title: 'mono',
    radius: 6,
    bolts: true,
    ring: { band: '#24231f', tick: '#8b7a50', tickMain: '#d9cfb5', numeral: '#c0b79f', letter: '#f6eedb', north: '#ff6a50', edge: '#6d6a5e', extra: ['#4a4840', '#8a877a', '#d29a3d', '#15140f'], disc: '#4c5236', pointer: '#e2402a', pointerEdge: '#1c0a05' },
    dial: { face: ['#1f1e1a', '#2a2822'], soil: ['#7d5a22', '#2c2415'], ground: '#d29a3d', horizon: '#c0b79f', arc: '#a39c88', car: 'tone', ink: ['#121109', '#e3d7b4'] },
    map: 'rugged',
  },
  sunlight: {
    id: 'sunlight',
    name: N_('Sunlight'),
    hint: N_('Deschisă, contrast mare: pentru soare puternic'),
    bg: ['#f0f1f1', '#e9ecef'],
    header: '#f8f8f6',
    rule: '#c7ced6',
    card: '#ffffff',
    edge: '#c3cbd4',
    chip: '#f3f5f8',
    border: '#c3cbd4',
    text: '#14243a',
    muted: '#4d5d72',
    onBg: '#14243a',
    onBgMuted: '#4d5d72',
    onBgBad: '#c22b10',
    onHead: '#14243a',
    accent: '#cf3a0a',
    on: { bg: '#cf3a0a', text: '#ffffff', border: '#a82e06' },
    ok: '#17753a',
    warn: '#a34a00',
    bad: '#c8200f',
    onOk: '#ffffff',
    onWarn: '#ffffff',
    onBad: '#ffffff',
    way: '#0a66b0',
    trail: '#d2480c',
    hazard: '#cf3a0a',
    panel: 'rgba(255,255,255,0.95)',
    line: '#24507e',
    roll: '#0a66b0',
    pitch: '#cf3a0a',
    title: 'mono',
    radius: 7,
    ring: { band: '#ffffff', tick: '#7a899b', tickMain: '#1c3150', numeral: '#445469', letter: '#14243a', north: '#cf3a0a', edge: '#1c3150', extra: ['#1c3150', '#e8501a'], disc: '#e3e8ee', pointer: '#e8501a', pointerEdge: '#ffffff' },
    dial: { face: ['#ffffff', '#eef2f7'], soil: ['#c9d3de', '#f3f6f9'], ground: '#e8501a', horizon: '#5a6b80', arc: '#8a98a9', car: 'own' },
    map: 'paper',
  },
  nightVision: {
    id: 'nightVision',
    name: N_('Night Vision'),
    hint: N_('Roșu stins: ochii rămân obișnuiți cu întunericul'),
    bg: ['#170507', '#0a0203'],
    header: '#25080b',
    rule: '#5a1a1d',
    card: '#26090c',
    edge: '#5e1d20',
    chip: '#300c0f',
    border: '#4f1619',
    text: '#f7aca5',
    muted: '#cf736c',
    onBg: '#f7aca5',
    onBgMuted: '#cf736c',
    onBgBad: '#ff5347',
    onHead: '#f7aca5',
    accent: '#ff7a70',
    on: { bg: '#641a1d', text: '#ffd9d4', border: '#c04a46' },
    ok: '#eb8f88',
    warn: '#ff8a55',
    bad: '#ff4a3d',
    onOk: '#1c0506',
    onWarn: '#1c0703',
    onBad: '#1c0303',
    way: '#ffd3cd',
    trail: '#e8602f',
    hazard: '#ff9a80',
    panel: 'rgba(31,8,11,0.94)',
    line: '#ff7a70',
    roll: '#ffb3ab',
    pitch: '#e8503f',
    title: 'mono',
    radius: 7,
    ring: { band: '#1a0507', tick: '#8a2a2a', tickMain: '#e0605a', numeral: '#cf736c', letter: '#ffc4bd', north: '#ff5a4d', edge: '#7a2325', extra: ['#c03a36', '#5a1a1d'], disc: '#1a0608', pointer: '#ff4133', pointerEdge: '#1c0303' },
    dial: { face: ['#170507', '#230a0c'], soil: ['#8a2524', '#230a0c'], ground: '#e0443c', horizon: '#cf736c', arc: '#a83a37', car: 'tone', ink: ['#140304', '#f2645a'] },
    map: 'red',
  },
}

export const THEME_IDS = Object.keys(OFFROAD_THEMES) as OffroadThemeId[]

/** tema salvată; una necunoscută (scoasă sau dintr-o versiune mai nouă) = cea generală */
export const offroadTheme = (id: string | null | undefined): OffroadTheme => OFFROAD_THEMES[id as OffroadThemeId] ?? OFFROAD_THEMES.slate
