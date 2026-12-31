import type { FilterSpecification, LayerSpecification, StyleSpecification } from '@maplibre/maplibre-react-native'

/**
 * Stilul hărții offroad, pentru mers: drumurile de pământ se văd mai tare decât străzile.
 * Același stil peste două feluri de date: fișierul nostru (tools/offroad-map, cu grade și curbe de
 * nivel) și OpenFreeMap, online. Fără importuri la rulare, ca să poată fi verificat în Node.
 */

export type MapTheme = 'day' | 'night' | 'hud' | 'slate' | 'avionics' | 'rugged' | 'paper' | 'red'
/** hartă deschisă la culoare: scrisul de peste ea e închis */
export const lightMap = (t: MapTheme) => t === 'day' || t === 'paper'
/** own = romania.pmtiles; omt = OpenMapTiles (OpenFreeMap): fără tracktype și fără curbe de nivel */
export type MapSchema = 'own' | 'omt'

interface Palette {
  land: string
  wood: string
  scrub: string
  grass: string
  rock: string
  sand: string
  wetland: string
  ice: string
  farmland: string
  military: string
  homes: string
  water: string
  waterLine: string
  waterText: string
  contour: string
  contourMain: string
  contourText: string
  building: string
  rail: string
  border: string
  park: string
  /** conturul drumurilor asfaltate și umplerea lor, de la stradă la autostradă */
  roadCase: string
  minor: string
  tertiary: string
  secondary: string
  primary: string
  motorway: string
  /** marginea drumurilor normale neasfaltate */
  unpaved: string
  /** forestiere: grade 1–2, fără grad, grade 3–5 */
  trackGood: string
  track: string
  trackHard: string
  path: string
  ford: string
  text: string
  roadText: string
  peakText: string
  halo: string
}

const DAY: Palette = {
  land: '#f4f1e6', wood: '#c9dfb2', scrub: '#d9e6bd', grass: '#e5edcb', rock: '#dcd7cd', sand: '#f0e4bd', wetland: '#cfe3d6', ice: '#eaf5fa', farmland: '#f2eed8', military: '#ecd9d3', homes: '#e6dfd6',
  water: '#9fcbe8', waterLine: '#4e9dd2', waterText: '#1a5f91',
  contour: '#b98a52', contourMain: '#9a6830', contourText: '#7d5220',
  building: '#c9beb2', rail: '#6f6a66', border: '#8a5a9e', park: '#4e9a4a',
  roadCase: '#8d8377', minor: '#ffffff', tertiary: '#fffbe0', secondary: '#ffe89a', primary: '#ffc46b', motorway: '#f2935c',
  unpaved: '#b5651d', trackGood: '#c05a00', track: '#7a4316', trackHard: '#d8121b', path: '#6d5a8c', ford: '#0f8fb3',
  text: '#26211c', roadText: '#4a4038', peakText: '#5b3a17', halo: '#fbf9f1',
}

const NIGHT: Palette = {
  land: '#16191d', wood: '#17251c', scrub: '#1b271c', grass: '#1c231c', rock: '#25262a', sand: '#2a271f', wetland: '#17262a', ice: '#26313a', farmland: '#1b1d1c', military: '#2a1c1c', homes: '#22252a',
  water: '#10344c', waterLine: '#2f7fae', waterText: '#7cc4ec',
  contour: '#5e4a33', contourMain: '#8a6a43', contourText: '#c39a68',
  building: '#33373e', rail: '#7b8089', border: '#a679bb', park: '#4f8a55',
  roadCase: '#0b0d0f', minor: '#6d747e', tertiary: '#8a8f96', secondary: '#b09a5c', primary: '#c48a43', motorway: '#d0703d',
  unpaved: '#d98a3d', trackGood: '#ffa033', track: '#d08a4e', trackHard: '#ff5148', path: '#a893cf', ford: '#37c3ea',
  text: '#f2f4f7', roadText: '#cfd4da', peakText: '#e8c08d', halo: '#0e1013',
}

/** pentru temele cu fundal negru: suprafețele dispar, rămân liniile */
const HUD: Palette = {
  ...NIGHT,
  land: '#000000', wood: '#06120a', scrub: '#070f08', grass: '#050a05', rock: '#0d0d0f', sand: '#0f0d08', wetland: '#04100f', ice: '#0e161b', farmland: '#030303', military: '#140707', homes: '#0b0c0e',
  water: '#04263a', waterLine: '#1c8ed0', building: '#1d2026', roadCase: '#000000', halo: '#000000',
  trackGood: '#ffb000', trackHard: '#ff3b30', path: '#b7a2e6',
}
/** hărțile temelor de pe ecranul principal, folosite cu culorile pe Automat */
const ROAD_TONES = { minor: '#66727d', tertiary: '#8a8f92', secondary: '#c0964a', primary: '#e8b055', motorway: '#ee9a4a' }
const SLATE: Palette = {
  ...NIGHT, ...ROAD_TONES,
  land: '#141b21', wood: '#15231f', scrub: '#18241f', grass: '#18211f', rock: '#20272d', sand: '#24241f', wetland: '#13242a', ice: '#223039', farmland: '#161d22', homes: '#1e262d', building: '#2c363f',
  contour: '#3f4d58', contourMain: '#667684', contourText: '#93a2ae', halo: '#0c1115',
}
const AVIONICS: Palette = {
  ...NIGHT, ...ROAD_TONES,
  land: '#061614', wood: '#082219', scrub: '#09211a', grass: '#081e18', rock: '#0f2522', sand: '#1a2115', wetland: '#07231f', ice: '#12302d', farmland: '#07191a', homes: '#0c2522', building: '#17372f', military: '#24160f',
  water: '#0a3346', contour: '#2a6650', contourMain: '#4d9c7a', contourText: '#86c9a2', minor: '#4d7a68', tertiary: '#6f9683', path: '#7fd6b0', park: '#4f9a6a',
  text: '#d9f8e0', roadText: '#cdeed6', peakText: '#ffc98a', halo: '#04100e',
}
const RUGGED: Palette = {
  ...NIGHT, ...ROAD_TONES,
  land: '#434a30', wood: '#36442a', scrub: '#3e4a2d', grass: '#485134', rock: '#4f4d42', sand: '#5a5238', wetland: '#36483a', ice: '#59635e', farmland: '#464c33', homes: '#4c4b3f', building: '#605c4c', military: '#4f3b2c',
  water: '#23475a', waterLine: '#5f9fbd', contour: '#262a19', contourMain: '#171a0e', contourText: '#e0d8b4', minor: '#a09a83', tertiary: '#b8b094', secondary: '#dfb35a', primary: '#f0b954', motorway: '#f29a43',
  roadCase: '#1a1b12', track: '#e0a566', path: '#d6c8f0', border: '#caa0dc', park: '#93c07a', text: '#fbf3dc', roadText: '#f1e8d0', peakText: '#ffdba4', halo: '#1f2214',
}
const PAPER: Palette = {
  ...DAY,
  land: '#e7ebf0', wood: '#d5e2d6', scrub: '#dce7da', grass: '#e2eae0', rock: '#d9dde2', sand: '#eee8d6', farmland: '#e9ecef', homes: '#dde2e8', building: '#c3cad3', contour: '#8696a9', contourMain: '#5d7089', contourText: '#3b4c62',
  roadCase: '#74849a', secondary: '#ffd884', primary: '#f7ab3e', motorway: '#ee7f35', text: '#14243a', roadText: '#33445a', halo: '#f8fafc',
}
/** doar roșu: nimic albastru sau alb care să strice vederea de noapte */
const RED: Palette = {
  ...NIGHT,
  land: '#170506', wood: '#1f0808', scrub: '#1e0808', grass: '#1b0707', rock: '#240c0c', sand: '#260e0a', wetland: '#1c0709', ice: '#2c1010', farmland: '#190606', military: '#2c0808', homes: '#220a0a',
  water: '#33090d', waterLine: '#8a2a2e', waterText: '#d9746e', contour: '#52191a', contourMain: '#812b2a', contourText: '#cf736c', building: '#341211', rail: '#8a4540', border: '#a04a48', park: '#8a3a34',
  roadCase: '#0a0203', minor: '#8a3d38', tertiary: '#a34a40', secondary: '#c25a3a', primary: '#e07038', motorway: '#f0803a', unpaved: '#d9683a', trackGood: '#ff8a4a', track: '#d06a48', trackHard: '#ff4a3d', path: '#c97a78', ford: '#f0a09a',
  text: '#ffc4bd', roadText: '#f2a69f', peakText: '#ffab8a', halo: '#0a0203',
}
export const PALETTES: Record<MapTheme, Palette> = { day: DAY, night: NIGHT, hud: HUD, slate: SLATE, avionics: AVIONICS, rugged: RUGGED, paper: PAPER, red: RED }

/** fontul și semnele puse pe telefon de assets.ts */
export const FONT = 'map'
export const VECTOR = 'map'

type Expr = readonly unknown[]
const ELE = 'ele' // i18n-ignore: cheie din date
const oneOf = (key: string, vals: readonly string[]): Expr => ['match', ['get', key], vals, true, false]
const eq = (key: string, v: string | number): Expr => ['==', ['get', key], v]
const all = (...f: (Expr | null)[]): Expr => ['all', ...f.filter((x) => x != null)]
/** grosime care crește cu zoomul: z, px, z, px… */
const width = (...stops: number[]): Expr => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops]
const linear = (...stops: (number | Expr)[]): Expr => ['interpolate', ['linear'], ['zoom'], ...stops]

/** curba e la o cotă rotundă: din 50 în 50, din 100 în 100 m */
const every = (n: number): Expr => ['==', ['%', ['get', ELE], n], 0]
/** Forestierele după tracktype: cu cât e mai slab, cu atât linia e mai ruptă, mai subțire și mai ștearsă. */
export const GRADES: { grade: 1 | 2 | 3 | 4 | 5; color: 'trackGood' | 'trackHard'; /** parte din grosimea întreagă */ w: number; opacity: number; dash?: [number, number] }[] = [
  { grade: 1, color: 'trackGood', w: 1.1, opacity: 1 },
  { grade: 2, color: 'trackGood', w: 0.95, opacity: 1, dash: [6, 0.8] },
  { grade: 3, color: 'trackHard', w: 0.95, opacity: 1, dash: [3.2, 1] },
  { grade: 4, color: 'trackHard', w: 0.82, opacity: 0.92, dash: [1.8, 1.1] },
  { grade: 5, color: 'trackHard', w: 0.7, opacity: 0.82, dash: [0.9, 1.1] },
]
const BAD: Expr = ['any', oneOf('surface', ['mud', 'sand']), oneOf('smoothness', ['horrible', 'very_horrible', 'impassable'])]

const ROADS: { id: 'minor' | 'tertiary' | 'secondary' | 'primary' | 'motorway'; own: string[]; omt: string[]; from: number; w: [number, number, number, number, number, number] }[] = [
  { id: 'minor', own: ['minor', 'service'], omt: ['minor', 'service', 'busway', 'raceway'], from: 11, w: [11, 0.6, 14, 3.4, 18, 15] },
  { id: 'tertiary', own: ['tertiary'], omt: ['tertiary'], from: 9, w: [9, 0.7, 14, 5, 18, 18] },
  { id: 'secondary', own: ['secondary'], omt: ['secondary'], from: 8, w: [8, 0.8, 14, 6, 18, 20] },
  { id: 'primary', own: ['primary'], omt: ['primary', 'trunk'], from: 6, w: [6, 0.8, 14, 7, 18, 23] },
  { id: 'motorway', own: ['motorway'], omt: ['motorway'], from: 5, w: [5, 0.9, 14, 8, 18, 25] },
]

/** Ce diferă între cele două feluri de date: numele straturilor și filtrele. */
function schemaOf(s: MapSchema) {
  const own = s === 'own'
  return {
    own,
    road: own ? 'road' : 'transportation',
    roadKind: (own_: string[], omt: string[]) => (own ? oneOf('kind', own_) : oneOf('class', omt)),
    track: own ? eq('kind', 'track') : eq('class', 'track'),
    path: own ? eq('kind', 'path') : eq('class', 'path'),
    unpaved: own ? eq('unpaved', 1) : eq('surface', 'unpaved'),
    ford: own ? eq('ford', 1) : eq('brunnel', 'ford'),
    closed: own ? eq('closed', 1) : oneOf('access', ['no']),
    name: (own ? ['get', 'name'] : ['coalesce', ['get', 'name:latin'], ['get', 'name']]) as Expr,
  }
}

const OMT_POI: [icon: string, filter: Expr][] = [
  ['water', oneOf('subclass', ['drinking_water', 'spring'])],
  ['hut', oneOf('subclass', ['alpine_hut', 'wilderness_hut', 'shelter'])],
  ['camp', oneOf('subclass', ['camp_site', 'picnic_site'])],
  ['view', eq('subclass', 'viewpoint')],
  ['fuel', eq('class', 'fuel')],
  ['hospital', eq('subclass', 'hospital')],
]

export interface MapStyleOptions {
  schema: MapSchema
  theme: MapTheme
  /** adresa datelor: TileJSON, pmtiles://… sau șablonul plăcilor unei zone descărcate */
  url?: string
  tiles?: string[]
  /** folderul cu fonturi și semne, fără / la sfârșit */
  assets: string
  /** cotele în picioare */
  feet?: boolean
  /** înălțimile terenului, pentru umbre; lipsesc = hartă fără relief */
  relief?: ReliefTiles | null
  /** harta înclinată: umbre mai tari și clădiri ridicate */
  raised?: boolean
}

/** plăci cu înălțimi, în codarea Terrarium */
export interface ReliefTiles {
  url?: string
  tiles?: string[]
  /** latura plăcii, puncte */
  size: number
  maxzoom: number
}
export const RELIEF = 'relief' // i18n-ignore: numele sursei

export function mapStyle({ schema, theme, url, tiles, assets, feet = false, relief = null, raised = false }: MapStyleOptions): StyleSpecification {
  const p = PALETTES[theme]
  const m = schemaOf(schema)
  const day = lightMap(theme)
  const layers: LayerSpecification[] = [{ id: 'land', type: 'background', paint: { 'background-color': p.land } }]
  /** un strat din sursa hărții */
  const add = (id: string, type: 'fill' | 'line' | 'symbol', layer: string, o: { min?: number; max?: number; filter?: Expr | null; paint?: object; layout?: object }) =>
    layers.push({
      id,
      type,
      source: VECTOR,
      'source-layer': layer,
      ...(o.min != null && { minzoom: o.min }),
      ...(o.max != null && { maxzoom: o.max }),
      ...(o.filter && { filter: o.filter as unknown as FilterSpecification }),
      paint: o.paint ?? {},
      layout: o.layout ?? {},
    } as LayerSpecification)
  const round = { 'line-cap': 'round', 'line-join': 'round' }
  const label = (size: number | Expr, more: object = {}) => ({ 'text-font': [FONT], 'text-size': size, 'text-max-width': 8, ...more })
  const halo = (color: string, w = 1.6) => ({ 'text-color': color, 'text-halo-color': p.halo, 'text-halo-width': w })
  const metres = (key: Expr): Expr => ['to-string', feet ? ['round', ['*', key, 3.28084]] : key]

  // ------------------------------------------------ terenul
  if (m.own) {
    add('landcover', 'fill', 'landcover', {
      paint: {
        'fill-antialias': false,
        'fill-color': ['match', ['get', 'kind'], 'wood', p.wood, 'scrub', p.scrub, 'grass', p.grass, 'rock', p.rock, 'sand', p.sand, 'wetland', p.wetland, 'ice', p.ice, 'farmland', p.farmland, 'military', p.military, p.homes],
      },
    })
  } else {
    add('landcover', 'fill', 'landcover', {
      paint: { 'fill-antialias': false, 'fill-color': ['match', ['get', 'class'], 'wood', p.wood, 'grass', p.grass, 'rock', p.rock, 'sand', p.sand, 'wetland', p.wetland, 'ice', p.ice, 'farmland', p.farmland, p.land] },
    })
    add('homes', 'fill', 'landuse', { filter: oneOf('class', ['residential', 'suburb', 'neighbourhood', 'industrial', 'commercial', 'quarry']), paint: { 'fill-color': p.homes } })
  }
  // umbrele dealurilor, sub curbe, ape și drumuri
  if (relief)
    layers.push({
      id: 'relief',
      type: 'hillshade',
      source: RELIEF,
      paint: {
        // cel mult 35% umbră: dă formă dealurilor fără să murdărească pădurile, curbele și drumurile
        'hillshade-exaggeration': raised ? 0.65 : 0.45,
        'hillshade-shadow-color': day ? 'rgba(70,52,34,0.35)' : 'rgba(0,0,0,0.35)',
        'hillshade-highlight-color': day ? 'rgba(255,255,255,0.35)' : theme === 'red' ? 'rgba(200,90,80,0.2)' : 'rgba(190,205,225,0.2)',
        'hillshade-accent-color': day ? 'rgba(90,72,50,0.2)' : 'rgba(0,0,0,0.2)',
        'hillshade-illumination-direction': 315,
        // umbra ține de nord, nu de cum e rotită harta: altfel dealurile și-ar schimba forma la fiecare viraj
        'hillshade-illumination-anchor': 'map',
      },
    } as LayerSpecification)

  if (m.own) {
    // harta topo le are la 10 m, cea veche la 20 m: treapta se citește din cotă, ca stilul să meargă pe amândouă
    const thin = { 'line-join': 'round' }
    add('contour', 'line', 'contour', { min: 12, filter: ['!', every(50)], layout: thin, paint: { 'line-color': p.contour, 'line-width': width(12, 0.4, 14, 0.6, 17, 1.1), 'line-opacity': linear(12, 0.4, 14, 0.5, 16, 0.75) } })
    add('contour-50', 'line', 'contour', { min: 11, filter: all(every(50), ['!', every(100)]), layout: thin, paint: { 'line-color': p.contour, 'line-width': width(11, 0.5, 14, 1, 17, 1.7), 'line-opacity': linear(11, 0.45, 13, 0.85) } })
    add('contour-main', 'line', 'contour', { min: 9, filter: every(100), layout: thin, paint: { 'line-color': p.contourMain, 'line-width': width(9, 0.5, 12, 1, 14, 1.5, 17, 2.4), 'line-opacity': linear(9, 0.45, 12, 0.85) } })
  }

  // ------------------------------------------------ apele
  add('water', 'fill', 'water', { filter: m.own ? null : ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'fill-color': p.water } })
  const flow = m.own ? 'kind' : 'class'
  const dry: Expr = m.own ? ['has', 'dry'] : eq('intermittent', 1)
  const flowWidth = ['interpolate', ['exponential', 1.5], ['zoom'], 7, ['match', ['get', flow], 'river', 0.7, 0.2], 12, ['match', ['get', flow], 'river', 2.2, 1], 17, ['match', ['get', flow], 'river', 8, 3.2]]
  const notPiped: Expr | null = m.own ? null : ['!=', ['get', 'brunnel'], 'tunnel']
  add('waterway', 'line', 'waterway', { filter: all(['!', dry], notPiped), layout: round, paint: { 'line-color': p.waterLine, 'line-width': flowWidth } })
  add('waterway-dry', 'line', 'waterway', { min: 12, filter: all(dry, notPiped), paint: { 'line-color': p.waterLine, 'line-width': flowWidth, 'line-dasharray': [4, 3] } })
  add('park', 'line', 'park', { paint: { 'line-color': p.park, 'line-width': 1.4, 'line-dasharray': [4, 2], 'line-opacity': 0.6 } })
  add('building', 'fill', 'building', { min: 13.5, paint: { 'fill-color': p.building } })

  // ------------------------------------------------ drumurile
  // potecile de la T3 în sus (sac_scale) nu se merg ca pe drum: puncte rare, nu liniuțe
  const steep: Expr = ['>=', ['coalesce', ['get', 'sac'], 0], 3]
  add('path', 'line', m.road, { min: 11, filter: m.own ? all(m.path, ['!', steep]) : m.path, paint: { 'line-color': p.path, 'line-width': width(11, 0.8, 13, 1.4, 16, 2.8), 'line-dasharray': [2.2, 1.3], 'line-opacity': linear(11, 0.7, 13, 1) } })
  if (m.own) add('path-steep', 'line', m.road, { min: 11, filter: all(m.path, steep), layout: { 'line-cap': 'round' }, paint: { 'line-color': p.path, 'line-width': width(11, 0.9, 13, 1.6, 16, 3), 'line-dasharray': [0.1, 2], 'line-opacity': linear(11, 0.7, 13, 1) } })
  for (const r of ROADS)
    add(`road-${r.id}-case`, 'line', m.road, {
      min: r.from,
      filter: m.roadKind(r.own, r.omt),
      layout: round,
      paint: { 'line-color': p.roadCase, 'line-width': width(r.w[0], r.w[1] + 0.6, r.w[2], r.w[3] + 1.8, r.w[4], r.w[5] + 3) },
    })
  for (const r of ROADS)
    add(`road-${r.id}`, 'line', m.road, { min: r.from, filter: m.roadKind(r.own, r.omt), layout: round, paint: { 'line-color': p[r.id], 'line-width': width(...r.w) } })
  // drum normal, dar neasfaltat: miez maro întrerupt, ca să nu semene nici cu strada, nici cu forestierul
  const UNPAVED_OWN = ['minor', 'service', 'tertiary', 'secondary', 'primary']
  add('road-unpaved', 'line', m.road, { min: 11, filter: all(m.unpaved, m.roadKind(UNPAVED_OWN, UNPAVED_OWN)), paint: { 'line-color': p.unpaved, 'line-width': width(11, 0.8, 14, 2, 18, 8), 'line-dasharray': [3, 1.5] } })

  // forestierele, scopul hărții: peste toate celelalte drumuri și vizibile de departe
  const TW = [10, 1.3, 13, 3.4, 15, 5.5, 18, 12]
  const tw = width(...TW)
  add('track-case', 'line', m.road, { min: 10, filter: m.track, layout: round, paint: { 'line-color': p.halo, 'line-width': width(10, 2.2, 13, 5.6, 15, 8.8, 18, 17), 'line-opacity': day ? 0.9 : 0.7 } })
  const faded = { 'line-opacity': ['case', m.closed, 0.5, 1] }
  add('track', 'line', m.road, { min: 10, filter: m.own ? all(m.track, ['!', ['has', 'grade']]) : m.track, layout: { 'line-join': 'round' }, paint: { 'line-color': p.track, 'line-width': tw, 'line-dasharray': [3.5, 1], ...faded } })
  if (m.own) {
    for (const g of GRADES)
      add(`track-${g.grade}`, 'line', m.road, {
        min: 10,
        filter: all(m.track, eq('grade', g.grade)),
        layout: g.dash ? { 'line-join': 'round' } : round,
        paint: { 'line-color': p[g.color], 'line-width': width(...TW.map((v, i) => (i % 2 ? +(v * g.w).toFixed(2) : v))), 'line-opacity': ['case', m.closed, g.opacity / 2, g.opacity], ...(g.dash && { 'line-dasharray': g.dash }) }, // i18n-ignore
      })
    // noroi, nisip sau aproape impracticabil, după surface și smoothness: puncte pe mijlocul drumului
    add('track-bad', 'line', m.road, { min: 13, filter: all(oneOf('kind', ['track', ...UNPAVED_OWN]), BAD), layout: { 'line-cap': 'round' }, paint: { 'line-color': p.halo, 'line-width': width(13, 1.4, 15, 2.2, 18, 5), 'line-dasharray': [0.1, 3] } })
  }
  add('ford', 'line', m.road, { min: 11, filter: all(m.ford, ['!', m.path]), layout: round, paint: { 'line-color': p.ford, 'line-width': width(11, 4, 16, 12), 'line-opacity': 0.75 } })
  add('rail', 'line', m.own ? 'rail' : m.road, { min: 9, filter: m.own ? null : oneOf('class', ['rail', 'transit']), paint: { 'line-color': p.rail, 'line-width': width(9, 0.7, 16, 2.5), 'line-dasharray': [5, 2] } })
  if (m.own)
    add('barrier', 'line', 'barrier', { min: 13, paint: { 'line-color': ['match', ['get', 'kind'], 'cliff', p.contourMain, 'ditch', p.waterLine, p.rail], 'line-width': ['match', ['get', 'kind'], 'cliff', 2.4, 'wall', 1.8, 1.2], 'line-opacity': 0.85, 'line-dasharray': [1, 1] } })
  add('border', 'line', m.own ? 'border' : 'boundary', {
    filter: m.own ? null : all(['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]),
    paint: { 'line-color': p.border, 'line-width': m.own ? ['match', ['to-string', ['get', 'level']], '2', 2, 0.9] : ['match', ['get', 'admin_level'], 2, 2, 0.9], 'line-dasharray': [5, 2], 'line-opacity': 0.7 },
  })

  // harta înclinată: clădirile se ridică din pământ, cât să se vadă că e în relief
  if (raised)
    layers.push({
      id: 'building-3d',
      type: 'fill-extrusion',
      source: VECTOR,
      'source-layer': 'building',
      minzoom: 15,
      // de aproape de pământ, un bloc la înălțimea lui adevărată ar acoperi drumul și mașina
      paint: { 'fill-extrusion-color': p.building, 'fill-extrusion-height': m.own ? 6 : ['min', 8, ['coalesce', ['get', 'render_height'], 6]], 'fill-extrusion-opacity': 0.6 },
    } as LayerSpecification)

  // ------------------------------------------------ numele și semnele
  if (m.own) {
    const cota = (size: number, spacing: number) => label(size, { 'symbol-placement': 'line', 'symbol-spacing': spacing, 'text-field': metres(['get', ELE]), 'text-padding': 14 })
    add('contour-label', 'symbol', 'contour', { min: 12, filter: every(100), layout: cota(11.5, 320), paint: halo(p.contourText, 1.4) })
    add('contour-label-50', 'symbol', 'contour', { min: 14, filter: all(every(50), ['!', every(100)]), layout: cota(10.5, 400), paint: halo(p.contourText, 1.3) })
  }
  add('waterway-label', 'symbol', 'waterway', { min: 12, layout: label(12.5, { 'symbol-placement': 'line', 'symbol-spacing': 400, 'text-field': m.name, 'text-letter-spacing': 0.04 }), paint: halo(p.waterText, 1.4) })
  add('water-label', 'symbol', m.own ? 'water' : 'water_name', { min: 10, layout: label(13, { 'text-field': m.name }), paint: halo(p.waterText, 1.4) })
  const roads = m.own ? 'road' : 'transportation_name'
  const TRACKS: Expr = m.own ? oneOf('kind', ['track', 'path']) : oneOf('class', ['track', 'path'])
  add('road-ref', 'symbol', roads, { min: 9, filter: all(['has', 'ref'], ['!', TRACKS]), layout: label(12.5, { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-field': ['get', 'ref'], 'text-rotation-alignment': 'viewport' }), paint: halo(p.roadText, 2.2) })
  add('road-label', 'symbol', roads, { min: 14, filter: all(['!', ['has', 'ref']], ['!', TRACKS]), layout: label(12.5, { 'symbol-placement': 'line', 'text-field': m.name }), paint: halo(p.roadText) })
  add('track-label', 'symbol', roads, { min: 12.5, filter: TRACKS, layout: label(13.5, { 'symbol-placement': 'line', 'symbol-spacing': 300, 'text-field': ['coalesce', m.name, ['get', 'ref'], ''], 'text-offset': [0, -1] }), paint: halo(p.trackGood, 2) })

  const sign = { 'icon-allow-overlap': false, 'icon-size': linear(12, 0.7, 14, 0.9, 16, 1.1), 'text-optional': true, 'text-anchor': 'top', 'text-offset': [0, 1] }
  // apa și adăposturile înaintea celorlalte, când nu încap toate
  const order = { 'symbol-sort-key': ['match', ['get', m.own ? 'kind' : 'subclass'], ['water', 'spring', 'drinking_water', 'hut', 'alpine_hut', 'wilderness_hut', 'shelter'], 0, 1] }
  const icon: Expr = m.own ? ['get', 'kind'] : ['case', ...OMT_POI.flatMap(([name, f]) => [f, name]), '']
  add('poi', 'symbol', 'poi', {
    min: 12,
    // vadurile sunt cu sutele în munți, multe pe poteci: întâi doar cele de pe drumuri, ca linie
    filter: m.own ? ['step', ['zoom'], ['!', oneOf('kind', ['gate', 'ford', 'block'])], 14, true] : ['any', ...OMT_POI.map(([, f]) => f)],
    layout: label(12, { ...sign, ...order, 'icon-image': icon, 'text-field': ['step', ['zoom'], '', 13, ['coalesce', m.name, '']] }),
    paint: halo(p.text, 1.8),
  })
  const pass: Expr = m.own ? eq('kind', 'pass') : eq('class', 'saddle')
  add('peak', 'symbol', m.own ? 'peak' : 'mountain_peak', {
    min: 9,
    layout: label(12.5, {
      ...sign,
      'symbol-sort-key': ['-', 0, ['coalesce', ['get', ELE], 0]],
      'icon-image': ['case', pass, 'pass', 'peak'],
      'text-field': ['concat', ['coalesce', m.name, ''], ['case', ['has', ELE], ['concat', '\n', metres(['get', ELE])], '']],
      'text-offset': [0, 0.8],
    }),
    paint: halo(p.peakText, 1.8),
  })
  const placeKind = m.own ? 'kind' : 'class'
  add('place-small', 'symbol', 'place', { min: 12, filter: oneOf(placeKind, ['hamlet', 'isolated_dwelling', ...(m.own ? ['locality'] : [])]), layout: label(13, { 'text-field': m.name }), paint: halo(p.text, 1.8) })
  add('place', 'symbol', 'place', {
    filter: oneOf(placeKind, ['city', 'town', 'village']),
    layout: label(['interpolate', ['linear'], ['zoom'], 6, ['match', ['get', placeKind], 'city', 15, 'town', 11, 10], 14, ['match', ['get', placeKind], 'city', 24, 'town', 20, 17]], {
      'text-field': m.name,
      'symbol-sort-key': m.own ? ['-', 0, ['coalesce', ['get', 'population'], 0]] : ['coalesce', ['get', 'rank'], 20],
    }),
    paint: halo(p.text, 2),
  })

  return {
    version: 8,
    name: `IronGate Overland ${theme}`,
    glyphs: `${assets}/{fontstack}/{range}.pbf`,
    sprite: `${assets}/sprite`,
    sources: {
      [VECTOR]: { type: 'vector', ...(tiles ? { tiles, minzoom: 0, maxzoom: 14 } : { url }) },
      ...(relief && { [RELIEF]: { type: 'raster-dem', encoding: 'terrarium', tileSize: relief.size, ...(relief.tiles ? { tiles: relief.tiles, minzoom: 0, maxzoom: relief.maxzoom } : { url: relief.url }) } }),
    },
    layers,
  } as StyleSpecification
}
