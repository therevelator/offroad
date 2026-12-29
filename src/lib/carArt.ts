import type { Car, Shape } from './offroadCar'

/**
 * Desenul mașinii, din lateral și din spate, făcut din cotele modelului și din trăsăturile lui (`LOOKS`): cât de drept
 * stă parbrizul, unde urcă linia geamurilor, forma stopurilor, aripile. Un model fără trăsături proprii ia doar forma
 * lui generală. Fără importuri la rulare: se verifică în Node (tools/offroad/check_car.mts).
 *
 * Tot ce e aici e în mm: x de la spate (0) spre bot, y de la pământ în sus.
 */

/** o bucată din desen; `fill` și `stroke` sunt o culoare sau numele unui degradeu / unei nuanțe din `Paint` */
export interface Bit {
  d: string
  fill?: string
  stroke?: string
  sw?: number
  op?: number
}

type P = [x: number, y: number, r?: number]
type Wheel = 'five' | 'multi' | 'steel' | 'six'

/** Trăsăturile din care iese desenul. Fracțiunile (y) sunt din înălțimea mașinii. */
export interface Look {
  /** baza parbrizului: cât în spatele axei din față (mm) și la ce înălțime */
  cowl: number
  cowlY: number
  /** cât se lasă parbrizul pe spate (mm) */
  rake: number
  /** capătul din față al plafonului și cel din spate */
  roofF: number
  roofR: [x: number, y: number]
  /** rotunjirea plafonului */
  round: number
  /** baza lunetei */
  back: [x: number, y: number]
  /** portbagajul, la sedan: cât de lung */
  deck?: number
  /** botul: înălțimea muchiei capotei, cât e trasă în spate, cât e de rotunjită */
  nose: [y: number, inset: number, r: number]
  /** linia geamurilor: în față, în spate */
  belt: [front: number, rear: number]
  /** stâlpul din spate: cât e de gros la bază și sus (mm) */
  pillar: [base: number, top: number]
  /** cât urcă geamul mic din spate față de linia geamurilor (mm) */
  kick?: number
  /** geam mic după ușa din spate */
  quarter?: boolean
  /** stâlpii dintre uși sunt negri */
  black?: boolean
  arch: 'round' | 'square'
  /** aripi și praguri din plastic negru; `flare` = aripi ieșite, în culoarea mașinii */
  clad?: 'black' | 'flare'
  sills?: number
  wheel: Wheel
  rails?: 'black' | 'silver'
  /** plafon de altă culoare */
  top?: string
  bumper: 'body' | 'black' | 'steel'
  headlamp: 'swept' | 'slim' | 'box' | 'round'
  /** stopul din lateral și din spate, pe jumătatea din dreapta: contururi [distanța de la centru ca parte din jumătatea lățimii, y] */
  tail: [number, number][][]
  /** lumina din stop, ca semnătură */
  glow?: [number, number][][]
  /** jumătatea din dreapta a conturului din spate, de sus în jos: [parte din lățime, y, r] */
  rear: [number, number, number][]
  /** geamul din spate: lățimea sus, jos; înălțimea sus, jos */
  window: [top: number, bottom: number, y1: number, y0: number]
  /** numărul: în hayon (y), în bară sau lângă roată */
  plate: number
  /** bandă între stopuri */
  strip?: 'red' | 'black' | 'chrome'
  /** ușă de spate care se deschide lateral, cu balamale */
  hinge?: boolean
  spareY?: number
  /** numărul la mijloc, sub roată, nu lângă ea */
  plateMid?: boolean
  /** scara de urcat */
  steps?: boolean
  snorkel?: boolean
  /** ornamentul negru de pe aripa din față */
  vent?: boolean
  /** nervuri în tablă */
  ribs?: boolean
  /** linia de pe lateral, în culoarea asta */
  stripe?: string
  /** botul lat, cu aripi separate de capotă */
  fenders?: boolean
}

const TAIL_V: [number, number][][] = [[[0.8, 0.64], [0.97, 0.63], [1, 0.47], [0.86, 0.46]]]
const TAIL_H: [number, number][][] = [[[0.5, 0.6], [0.95, 0.61], [1, 0.53], [0.94, 0.5], [0.52, 0.53]]]
const TAIL_BOX: [number, number][][] = [[[0.84, 0.56], [0.97, 0.56], [0.98, 0.4], [0.85, 0.4]]]

const BASE: Record<Shape, Look> = {
  hatch: {
    cowl: 340, cowlY: 0.665, rake: 860, roofF: 0.955, roofR: [430, 0.915], round: 700, back: [110, 0.655], nose: [0.545, 150, 210],
    belt: [0.65, 0.69], pillar: [430, 330], quarter: false, black: true, arch: 'round', wheel: 'five', bumper: 'body', headlamp: 'swept',
    tail: TAIL_H, rear: [[0.62, 1, 420], [0.76, 0.93, 260], [0.93, 0.63, 260], [1, 0.5, 260], [0.985, 0.24, 90], [0.93, 0.17, 60]], window: [0.63, 0.8, 0.915, 0.665], plate: 0.42,
  },
  saloon: {
    cowl: 360, cowlY: 0.665, rake: 820, roofF: 0.955, roofR: [1420, 0.955], round: 900, back: [640, 0.7], deck: 640, nose: [0.55, 160, 210],
    belt: [0.65, 0.69], pillar: [330, 230], quarter: false, black: true, arch: 'round', wheel: 'multi', bumper: 'body', headlamp: 'swept',
    tail: TAIL_H, rear: [[0.56, 1, 420], [0.7, 0.93, 260], [0.87, 0.69, 160], [0.98, 0.62, 240], [1, 0.5, 260], [0.985, 0.24, 90], [0.93, 0.17, 60]], window: [0.6, 0.76, 0.925, 0.71], plate: 0.45, strip: 'chrome',
  },
  suv: {
    cowl: 420, cowlY: 0.67, rake: 740, roofF: 0.95, roofR: [360, 0.915], round: 700, back: [105, 0.665], nose: [0.59, 120, 170],
    belt: [0.655, 0.69], pillar: [420, 330], quarter: true, black: true, arch: 'round', clad: 'black', sills: 0.055, wheel: 'five', bumper: 'body', headlamp: 'slim',
    tail: TAIL_H, rear: [[0.64, 1, 400], [0.77, 0.93, 240], [0.93, 0.64, 240], [1, 0.52, 260], [0.99, 0.27, 90], [0.93, 0.2, 60]], window: [0.65, 0.81, 0.915, 0.675], plate: 0.45,
  },
  box: {
    cowl: 420, cowlY: 0.64, rake: 330, roofF: 0.965, roofR: [90, 0.965], round: 130, back: [25, 0.62], nose: [0.585, 70, 90],
    belt: [0.625, 0.63], pillar: [230, 190], quarter: true, black: false, arch: 'square', clad: 'black', sills: 0.045, wheel: 'six', bumper: 'black', headlamp: 'box',
    tail: TAIL_BOX, rear: [[0.83, 1, 130], [0.93, 0.63, 60], [0.98, 0.55, 60], [1, 0.3, 40], [0.96, 0.24, 30]], window: [0.74, 0.8, 0.925, 0.66], plate: 0.36, hinge: true,
  },
  van: {
    cowl: -60, cowlY: 0.6, rake: 820, roofF: 0.955, roofR: [150, 0.975], round: 330, back: [35, 0.56], nose: [0.46, 170, 220],
    belt: [0.565, 0.575], pillar: [230, 210], quarter: true, black: false, arch: 'round', sills: 0.03, wheel: 'steel', bumper: 'black', headlamp: 'swept',
    tail: [[[0.88, 0.6], [0.985, 0.6], [1, 0.36], [0.89, 0.36]]], rear: [[0.84, 1, 220], [0.95, 0.6, 200], [1, 0.45, 200], [0.99, 0.2, 70], [0.95, 0.14, 50]], window: [0.72, 0.8, 0.92, 0.61], plate: 0.42,
  },
  pickup: {
    cowl: 390, cowlY: 0.66, rake: 720, roofF: 0.955, roofR: [2060, 0.96], round: 420, back: [1890, 0.66], nose: [0.61, 80, 120],
    belt: [0.64, 0.665], pillar: [170, 170], quarter: false, black: true, arch: 'round', clad: 'black', sills: 0.04, wheel: 'six', bumper: 'steel', headlamp: 'slim', steps: true,
    tail: [[[0.85, 0.61], [0.975, 0.61], [0.985, 0.42], [0.86, 0.42]]], rear: [[0.7, 1, 220], [0.84, 0.64, 60]], window: [0.68, 0.78, 0.92, 0.67], plate: 0.31,
  },
}

const box4 = (a: number, b: number, y1: number, y0: number): [number, number][] => [[a, y1], [b, y1], [b, y0], [a, y0]]

/** Trăsăturile fiecărui model lucrat separat. Ce lipsește vine din forma generală. */
export const LOOKS: Record<string, Partial<Look>> = {
  // Dacia
  'dacia-duster-1': {
    cowl: 520, cowlY: 0.665, rake: 640, roofF: 0.96, roofR: [235, 0.945], back: [55, 0.655], nose: [0.62, 70, 110], belt: [0.635, 0.655], pillar: [370, 330], kick: 50, round: 430,
    rails: 'silver', headlamp: 'box', wheel: 'five', clad: 'flare', bumper: 'body', tail: [box4(0.83, 0.97, 0.625, 0.44)], glow: [box4(0.85, 0.95, 0.56, 0.5)], window: [0.7, 0.83, 0.91, 0.665], plate: 0.5, rear: [[0.7, 1, 300], [0.825, 0.93, 200], [0.95, 0.64, 220], [1, 0.52, 240], [0.99, 0.24, 90], [0.94, 0.165, 60]], strip: 'chrome',
  },
  'dacia-duster-2': {
    cowl: 510, cowlY: 0.675, rake: 670, roofF: 0.96, roofR: [240, 0.945], back: [50, 0.665], nose: [0.635, 60, 100], belt: [0.645, 0.67], pillar: [380, 340], kick: 80, round: 430,
    rails: 'silver', headlamp: 'box', wheel: 'five', clad: 'black', sills: 0.07, vent: true, tail: [box4(0.76, 0.965, 0.6, 0.445)], glow: [box4(0.785, 0.85, 0.585, 0.53), box4(0.875, 0.94, 0.585, 0.53), box4(0.785, 0.85, 0.515, 0.46), box4(0.875, 0.94, 0.515, 0.46)],
    window: [0.69, 0.82, 0.91, 0.675], plate: 0.52, rear: [[0.7, 1, 300], [0.825, 0.93, 200], [0.95, 0.64, 220], [1, 0.52, 240], [0.99, 0.24, 90], [0.94, 0.165, 60]], strip: 'black',
  },
  'dacia-duster-3': {
    cowl: 500, cowlY: 0.685, rake: 660, roofF: 0.96, roofR: [240, 0.94], back: [40, 0.69], nose: [0.65, 40, 70], belt: [0.655, 0.685], pillar: [450, 330], kick: 120, round: 380,
    rails: 'black', headlamp: 'slim', wheel: 'multi', arch: 'square', clad: 'black', sills: 0.1, tail: [[[0.6, 0.625], [0.96, 0.635], [0.99, 0.46], [0.9, 0.46], [0.84, 0.56], [0.62, 0.575]]], glow: [[[0.63, 0.61], [0.86, 0.615], [0.93, 0.48], [0.95, 0.48], [0.9, 0.625], [0.63, 0.62]]],
    window: [0.68, 0.82, 0.91, 0.69], plate: 0.45, rear: [[0.7, 1, 300], [0.825, 0.93, 200], [0.95, 0.64, 220], [1, 0.52, 240], [0.99, 0.24, 90], [0.94, 0.165, 60]], strip: 'black',
  },
  'dacia-bigster': {
    cowl: 500, cowlY: 0.68, rake: 680, roofR: [220, 0.945], back: [40, 0.68], nose: [0.65, 40, 70], belt: [0.665, 0.7], pillar: [400, 300], kick: 60, round: 460,
    rails: 'black', headlamp: 'slim', wheel: 'multi', arch: 'square', clad: 'black', sills: 0.095, tail: [[[0.6, 0.625], [0.96, 0.635], [0.99, 0.46], [0.9, 0.46], [0.84, 0.56], [0.62, 0.575]]], strip: 'black',
  },
  'dacia-sandero': { cowlY: 0.665, rake: 860, roofR: [420, 0.925], back: [120, 0.67], nose: [0.55, 170, 200], belt: [0.65, 0.7], pillar: [480, 380], headlamp: 'swept', wheel: 'five', tail: [[[0.8, 0.68], [0.95, 0.66], [0.99, 0.5], [0.84, 0.49]]], plate: 0.45 },
  'dacia-sandero-stepway': { cowlY: 0.67, rake: 860, roofR: [420, 0.92], back: [120, 0.67], nose: [0.565, 170, 200], belt: [0.655, 0.705], pillar: [480, 380], headlamp: 'swept', wheel: 'five', clad: 'black', sills: 0.06, rails: 'silver', tail: [[[0.8, 0.68], [0.95, 0.66], [0.99, 0.5], [0.84, 0.49]]], plate: 0.45, strip: 'black' },
  'dacia-logan-2004-2012': { cowlY: 0.635, rake: 700, roofR: [1200, 0.965], back: [560, 0.685], deck: 560, nose: [0.525, 170, 170], belt: [0.62, 0.65], pillar: [300, 210], black: false, round: 420, headlamp: 'box', wheel: 'steel', tail: [[[0.82, 0.62], [0.97, 0.61], [0.99, 0.45], [0.84, 0.45]]], strip: undefined, window: [0.62, 0.77, 0.93, 0.69] },
  'dacia-logan-2013': { cowlY: 0.65, rake: 800, roofR: [1290, 0.96], back: [600, 0.695], deck: 600, nose: [0.545, 180, 190], belt: [0.64, 0.67], pillar: [310, 210], headlamp: 'swept', wheel: 'steel', tail: [[[0.78, 0.63], [0.97, 0.62], [0.99, 0.47], [0.8, 0.48]]] },
  'dacia-logan-mcv': { cowlY: 0.65, rake: 800, roofR: [330, 0.95], back: [95, 0.65], nose: [0.54, 180, 190], belt: [0.635, 0.66], pillar: [300, 240], quarter: true, black: false, rails: 'black', wheel: 'steel', tail: [box4(0.84, 0.98, 0.74, 0.47)] },
  'dacia-jogger': { cowl: 300, cowlY: 0.655, rake: 820, roofR: [280, 0.95], back: [70, 0.65], nose: [0.565, 150, 180], belt: [0.635, 0.665], pillar: [270, 220], quarter: true, kick: 30, rails: 'silver', clad: 'black', sills: 0.06, headlamp: 'slim', tail: [box4(0.87, 0.985, 0.75, 0.46)], wheel: 'five' },
  'dacia-spring': { cowl: 250, cowlY: 0.66, rake: 680, roofR: [330, 0.93], back: [85, 0.66], nose: [0.585, 100, 130], belt: [0.645, 0.685], pillar: [330, 270], rails: 'black', clad: 'black', sills: 0.06, headlamp: 'slim', wheel: 'steel', tail: [[[0.55, 0.62], [0.95, 0.63], [0.98, 0.47], [0.86, 0.47], [0.8, 0.56], [0.55, 0.57]]] },
  'dacia-1310': { cowl: 250, cowlY: 0.64, rake: 520, roofR: [1380, 0.965], back: [830, 0.67], deck: 830, nose: [0.56, 90, 60], belt: [0.63, 0.64], pillar: [250, 150], black: false, round: 200, headlamp: 'round', bumper: 'steel', wheel: 'steel', tail: [box4(0.66, 0.96, 0.57, 0.46)], strip: 'chrome', rear: [[0.6, 1, 200], [0.7, 0.95, 160], [0.88, 0.66, 80], [0.98, 0.6, 90], [1, 0.45, 120], [0.96, 0.24, 60]], window: [0.62, 0.78, 0.93, 0.69] },
  // Suzuki
  'suzuki-jimny': {
    cowl: 450, cowlY: 0.665, rake: 210, roofF: 0.965, roofR: [285, 0.965], round: 60, back: [235, 0.63], nose: [0.61, 25, 50], belt: [0.635, 0.635], pillar: [250, 230], arch: 'square', clad: 'black', sills: 0.05, headlamp: 'round', wheel: 'five', top: '#1d2024',
    tail: [box4(0.5, 0.86, 0.335, 0.285)], rear: [[0.82, 1, 60], [0.86, 0.94, 30], [0.9, 0.64, 30], [0.92, 0.55, 30], [0.92, 0.3, 30]], window: [0.72, 0.76, 0.92, 0.66], spareY: 0.52, plate: 0.285, plateMid: true, fenders: true,
  },
  'suzuki-jimny-old': { cowl: 470, cowlY: 0.655, rake: 420, roofF: 0.96, roofR: [330, 0.955], round: 190, back: [240, 0.65], nose: [0.58, 90, 130], belt: [0.64, 0.65], pillar: [260, 230], quarter: false, clad: 'black', sills: 0.05, headlamp: 'box', wheel: 'five', bumper: 'body', rails: undefined, tail: [box4(0.55, 0.86, 0.34, 0.285)], window: [0.7, 0.78, 0.92, 0.67], spareY: 0.52, plate: 0.285, plateMid: true, black: false, rear: [[0.78, 1, 150], [0.9, 0.65, 90], [0.93, 0.55, 90], [0.93, 0.28, 50]], hinge: true, strip: undefined },
  'suzuki-samurai': { cowl: 440, cowlY: 0.64, rake: 200, roofR: [260, 0.97], round: 80, back: [235, 0.62], nose: [0.6, 20, 40], belt: [0.62, 0.62], pillar: [170, 170], headlamp: 'round', wheel: 'steel', top: '#1d2024', clad: 'black', tail: [box4(0.5, 0.86, 0.34, 0.285)], spareY: 0.5, plate: 0.285, plateMid: true, fenders: true },
  'suzuki-grand-vitara': { cowl: 420, cowlY: 0.665, rake: 640, roofR: [420, 0.945], back: [270, 0.66], nose: [0.6, 90, 130], belt: [0.65, 0.67], pillar: [330, 280], round: 330, clad: 'flare', rails: 'black', headlamp: 'box', tail: [box4(0.84, 0.975, 0.66, 0.42)], spareY: 0.5, plate: 0.31, hinge: true },
  'suzuki-vitara': { cowl: 390, cowlY: 0.675, rake: 730, roofR: [350, 0.93], back: [75, 0.68], nose: [0.61, 80, 110], belt: [0.66, 0.69], pillar: [420, 300], round: 420, headlamp: 'box', tail: [box4(0.7, 0.965, 0.61, 0.49)] },
  // Jeep
  'jeep-wrangler-2': {
    cowl: 640, cowlY: 0.655, rake: 230, roofF: 0.965, roofR: [330, 0.965], round: 70, back: [250, 0.62], nose: [0.6, 60, 70], belt: [0.62, 0.62], pillar: [150, 150], arch: 'square', clad: 'black', sills: 0.03, headlamp: 'round', wheel: 'six', top: '#1b1d21', steps: true,
    tail: [box4(0.76, 0.9, 0.53, 0.42)], glow: [box4(0.79, 0.87, 0.5, 0.45)], rear: [[0.72, 1, 70], [0.78, 0.63, 20], [0.8, 0.6, 20], [0.8, 0.3, 30]], window: [0.62, 0.66, 0.93, 0.66], spareY: 0.52, plate: 0.37, fenders: true,
  },
  'jeep-wrangler-4': {
    cowl: 640, cowlY: 0.655, rake: 230, roofF: 0.965, roofR: [330, 0.965], round: 70, back: [250, 0.62], nose: [0.6, 60, 70], belt: [0.62, 0.62], pillar: [150, 150], arch: 'square', clad: 'black', sills: 0.03, headlamp: 'round', wheel: 'six', top: '#1b1d21', steps: true,
    tail: [box4(0.76, 0.9, 0.53, 0.42)], glow: [box4(0.79, 0.87, 0.5, 0.45)], rear: [[0.72, 1, 70], [0.78, 0.63, 20], [0.8, 0.6, 20], [0.8, 0.3, 30]], window: [0.62, 0.66, 0.93, 0.66], spareY: 0.52, plate: 0.37, fenders: true,
  },
  'jeep-renegade': { cowl: 400, cowlY: 0.68, rake: 460, roofR: [180, 0.95], round: 170, back: [50, 0.67], nose: [0.625, 40, 80], belt: [0.665, 0.69], pillar: [380, 330], arch: 'square', black: true, headlamp: 'round', bumper: 'black', rails: 'black', wheel: 'five', sills: 0.075, tail: [box4(0.78, 0.96, 0.6, 0.47)], glow: [[[0.8, 0.585], [0.94, 0.485], [0.92, 0.48], [0.79, 0.575]], [[0.94, 0.585], [0.8, 0.485], [0.79, 0.495], [0.93, 0.59]]], hinge: false, plate: 0.43 },
  'jeep-cherokee-xj': { cowl: 470, cowlY: 0.665, rake: 430, roofR: [250, 0.96], round: 130, back: [50, 0.655], nose: [0.61, 40, 40], belt: [0.65, 0.65], pillar: [170, 150], black: true, headlamp: 'box', rails: 'black', wheel: 'five', tail: [box4(0.83, 0.98, 0.64, 0.42)], hinge: false, plate: 0.5 },
  // Land Rover
  'lr-defender-110': {
    cowl: 520, cowlY: 0.605, rake: 130, roofF: 0.955, roofR: [250, 0.965], round: 90, back: [235, 0.58], nose: [0.565, 25, 30], belt: [0.59, 0.59], pillar: [130, 130], arch: 'round', clad: 'black', sills: 0.02, headlamp: 'round', wheel: 'steel', top: '#eceff1', ribs: true, steps: true,
    tail: [box4(0.88, 0.95, 0.5, 0.465), box4(0.88, 0.95, 0.45, 0.415), box4(0.88, 0.95, 0.4, 0.365)], rear: [[0.78, 1, 70], [0.88, 0.6, 20], [0.95, 0.58, 20], [0.97, 0.29, 20]], window: [0.4, 0.42, 0.89, 0.62], spareY: 0.47, plate: 0.31, snorkel: true, fenders: true,
  },
  'lr-defender-90': {
    cowl: 520, cowlY: 0.605, rake: 130, roofF: 0.955, roofR: [250, 0.965], round: 90, back: [235, 0.58], nose: [0.565, 25, 30], belt: [0.59, 0.59], pillar: [130, 130], arch: 'round', clad: 'black', sills: 0.02, headlamp: 'round', wheel: 'steel', top: '#eceff1', ribs: true, steps: true,
    tail: [box4(0.88, 0.95, 0.5, 0.465), box4(0.88, 0.95, 0.45, 0.415), box4(0.88, 0.95, 0.4, 0.365)], rear: [[0.78, 1, 70], [0.88, 0.6, 20], [0.95, 0.58, 20], [0.97, 0.29, 20]], window: [0.4, 0.42, 0.89, 0.62], spareY: 0.47, plate: 0.31, snorkel: true, fenders: true,
  },
  'lr-defender-new': {
    cowl: 520, cowlY: 0.68, rake: 460, roofF: 0.955, roofR: [310, 0.965], round: 150, back: [240, 0.65], nose: [0.625, 60, 130], belt: [0.655, 0.655], pillar: [420, 400], quarter: true, black: true, arch: 'round', clad: 'flare', headlamp: 'box', wheel: 'five', top: '#1d2024', bumper: 'body',
    tail: [box4(0.88, 0.95, 0.63, 0.58), box4(0.88, 0.95, 0.565, 0.515)], rear: [[0.82, 1, 150], [0.95, 0.66, 80], [1, 0.52, 90], [0.98, 0.26, 50]], window: [0.62, 0.7, 0.92, 0.69], spareY: 0.5, plate: 0.31,
  },
  'lr-discovery': { cowl: 460, cowlY: 0.655, rake: 480, roofR: [140, 0.985], round: 120, back: [45, 0.62], nose: [0.6, 60, 90], belt: [0.635, 0.635], pillar: [190, 170], black: true, headlamp: 'box', bumper: 'body', clad: undefined, wheel: 'multi', rails: 'black', tail: [box4(0.87, 0.98, 0.7, 0.42)], hinge: false, plate: 0.5 },
  'lr-range-rover': { cowl: 450, cowlY: 0.665, rake: 660, roofR: [260, 0.955], back: [60, 0.65], nose: [0.61, 60, 110], belt: [0.65, 0.655], pillar: [230, 170], round: 260, clad: undefined, headlamp: 'box', wheel: 'multi', tail: [box4(0.87, 0.98, 0.64, 0.42)], strip: 'black' },
  // Toyota
  'toyota-land-cruiser-70': { cowl: 520, cowlY: 0.625, rake: 260, roofF: 0.965, roofR: [290, 0.97], round: 110, back: [235, 0.61], nose: [0.585, 50, 50], belt: [0.61, 0.61], pillar: [170, 160], headlamp: 'round', clad: 'flare', bumper: 'steel', wheel: 'steel', steps: true, snorkel: true, tail: [box4(0.86, 0.96, 0.44, 0.33)], window: [0.76, 0.8, 0.92, 0.65], spareY: 0.47, plate: 0.31, fenders: true, arch: 'round' },
  'toyota-lc-prado': { cowl: 440, cowlY: 0.655, rake: 620, roofR: [210, 0.955], round: 260, back: [50, 0.635], nose: [0.595, 80, 130], belt: [0.635, 0.655], pillar: [280, 230], kick: 40, black: true, arch: 'round', clad: 'flare', headlamp: 'box', bumper: 'body', rails: 'silver', wheel: 'six', steps: true, hinge: false, tail: [box4(0.85, 0.98, 0.62, 0.43)], strip: 'chrome', plate: 0.45, rear: [[0.72, 1, 260], [0.92, 0.64, 180], [1, 0.52, 160], [0.985, 0.26, 70]], window: [0.68, 0.79, 0.92, 0.66] },
  'toyota-lc-200': { cowl: 440, cowlY: 0.655, rake: 640, roofR: [230, 0.955], round: 280, back: [50, 0.635], nose: [0.6, 80, 130], belt: [0.635, 0.645], pillar: [230, 190], black: true, arch: 'round', clad: 'flare', headlamp: 'box', bumper: 'body', rails: 'silver', wheel: 'five', steps: true, hinge: false, tail: [[[0.66, 0.6], [0.97, 0.6], [0.99, 0.49], [0.68, 0.51]]], strip: 'chrome', plate: 0.45, rear: [[0.72, 1, 260], [0.92, 0.64, 180], [1, 0.52, 160], [0.985, 0.26, 70]], window: [0.68, 0.79, 0.92, 0.66] },
  'toyota-hilux': { nose: [0.6, 90, 130], belt: [0.645, 0.685], kick: 0, clad: 'black', tail: [[[0.84, 0.62], [0.97, 0.62], [0.985, 0.4], [0.88, 0.4], [0.85, 0.5]]] },
  'toyota-rav4': { cowl: 370, cowlY: 0.675, rake: 760, roofR: [330, 0.925], back: [80, 0.68], nose: [0.6, 80, 120], belt: [0.66, 0.7], pillar: [420, 290], kick: 80, arch: 'square', sills: 0.07, headlamp: 'slim', rails: 'black', tail: [[[0.55, 0.625], [0.95, 0.625], [0.98, 0.55], [0.56, 0.57]]] },
  // Mercedes, Mitsubishi, Nissan, Lada, ARO, UAZ
  'mercedes-g': {
    cowl: 520, cowlY: 0.645, rake: 200, roofF: 0.965, roofR: [255, 0.97], round: 70, back: [235, 0.63], nose: [0.605, 25, 40], belt: [0.625, 0.625], pillar: [170, 170], arch: 'square', clad: 'flare', sills: 0.04, headlamp: 'round', wheel: 'multi', bumper: 'body', stripe: '#1c1f24', steps: true,
    tail: [box4(0.6, 0.93, 0.325, 0.275)], rear: [[0.76, 1, 60], [0.86, 0.64, 20], [0.9, 0.6, 20], [0.92, 0.3, 40]], window: [0.66, 0.72, 0.93, 0.66], spareY: 0.52, plate: 0.285, plateMid: true, fenders: true,
  },
  'mitsubishi-pajero': { cowl: 440, cowlY: 0.655, rake: 560, roofF: 0.955, roofR: [330, 0.95], round: 230, back: [245, 0.635], nose: [0.595, 80, 130], belt: [0.635, 0.64], pillar: [230, 190], black: true, arch: 'round', clad: 'flare', headlamp: 'box', bumper: 'body', rails: 'silver', wheel: 'six', steps: true, tail: [box4(0.85, 0.97, 0.6, 0.41)], rear: [[0.76, 1, 200], [0.9, 0.64, 110], [1, 0.5, 120], [0.98, 0.26, 60]], spareY: 0.47, plate: 0.31, window: [0.7, 0.78, 0.92, 0.67] },
  'nissan-patrol': { cowl: 470, cowlY: 0.645, rake: 480, roofR: [300, 0.955], round: 170, back: [245, 0.625], nose: [0.6, 60, 80], belt: [0.625, 0.63], pillar: [200, 180], black: true, arch: 'round', clad: 'flare', headlamp: 'box', bumper: 'body', rails: 'black', wheel: 'six', steps: true, tail: [box4(0.86, 0.97, 0.58, 0.4)], spareY: 0.48, plate: 0.31 },
  'nissan-terrano': { cowl: 460, cowlY: 0.655, rake: 480, roofR: [300, 0.955], round: 150, back: [245, 0.635], nose: [0.6, 60, 80], belt: [0.635, 0.64], pillar: [200, 180], black: true, arch: 'round', clad: 'flare', headlamp: 'box', bumper: 'body', rails: 'black', steps: true, spareY: 0.48, plate: 0.31 },
  'lada-niva': { cowl: 440, cowlY: 0.655, rake: 430, roofF: 0.965, roofR: [400, 0.955], round: 110, back: [70, 0.64], nose: [0.595, 40, 40], belt: [0.635, 0.635], pillar: [330, 240], arch: 'round', clad: undefined, sills: 0, headlamp: 'round', wheel: 'steel', bumper: 'steel', tail: [box4(0.74, 0.92, 0.54, 0.45)], hinge: false, plate: 0.5, rear: [[0.74, 1, 90], [0.9, 0.64, 40], [0.96, 0.57, 60], [1, 0.44, 70], [0.97, 0.27, 40]], window: [0.68, 0.78, 0.93, 0.66] },
  'aro-244': { cowl: 470, cowlY: 0.635, rake: 330, roofR: [230, 0.965], round: 110, back: [60, 0.615], nose: [0.6, 50, 50], belt: [0.615, 0.615], pillar: [170, 160], arch: 'round', clad: undefined, sills: 0, headlamp: 'round', wheel: 'steel', bumper: 'steel', tail: [box4(0.82, 0.93, 0.44, 0.35)], steps: true, plate: 0.33, fenders: true },
  'uaz-hunter': { cowl: 480, cowlY: 0.6, rake: 130, roofF: 0.955, roofR: [260, 0.97], round: 110, back: [235, 0.575], nose: [0.55, 60, 80], belt: [0.575, 0.575], pillar: [130, 130], arch: 'round', clad: undefined, sills: 0, headlamp: 'round', wheel: 'steel', bumper: 'steel', top: '#30352f', tail: [box4(0.82, 0.92, 0.42, 0.33)], spareY: 0.45, plate: 0.31, fenders: true },
  // pickup-uri
  'ford-ranger': { nose: [0.615, 70, 100], cowlY: 0.67, headlamp: 'box', belt: [0.65, 0.67], tail: [box4(0.85, 0.98, 0.62, 0.41)] },
  'vw-amarok': { nose: [0.6, 80, 110], cowlY: 0.665, headlamp: 'box', belt: [0.645, 0.655], clad: 'flare', wheel: 'five', tail: [box4(0.86, 0.98, 0.61, 0.42)] },
  'mitsubishi-l200': { roofR: [1960, 0.955], back: [1700, 0.66], round: 620, nose: [0.59, 100, 170], belt: [0.64, 0.69], tail: [[[0.87, 0.64], [0.97, 0.62], [0.985, 0.4], [0.88, 0.4]]] },
  'nissan-navara': { nose: [0.6, 80, 130], headlamp: 'box', belt: [0.645, 0.68], rails: 'silver' },
  // drum
  'vw-golf': { rake: 900, roofR: [430, 0.93], back: [120, 0.66], pillar: [560, 420], round: 620, belt: [0.65, 0.675], nose: [0.555, 140, 190], tail: [[[0.56, 0.61], [0.95, 0.62], [0.99, 0.5], [0.58, 0.51]]], wheel: 'five' },
  'vw-touareg': { pillar: [330, 260], headlamp: 'box', clad: undefined, wheel: 'five' },
  'skoda-octavia': { roofR: [1180, 0.93], back: [420, 0.7], deck: 420, round: 1000, pillar: [360, 260], quarter: true, tail: [[[0.56, 0.62], [0.94, 0.63], [0.99, 0.49], [0.88, 0.49], [0.84, 0.55], [0.57, 0.56]]] },
  'skoda-yeti': { cowl: 330, rake: 640, roofR: [230, 0.94], back: [60, 0.66], round: 280, pillar: [260, 230], headlamp: 'box', nose: [0.58, 100, 150], tail: [box4(0.8, 0.96, 0.62, 0.47)] },
  'bmw-x5': { cowl: 440, rake: 800, roofR: [360, 0.92], nose: [0.575, 110, 170], pillar: [430, 260], clad: undefined, wheel: 'multi', tail: [[[0.52, 0.6], [0.95, 0.63], [0.99, 0.5], [0.8, 0.5], [0.74, 0.55], [0.53, 0.55]]] },
  'bmw-x3': { cowl: 440, rake: 800, pillar: [430, 260], wheel: 'multi', tail: [[[0.52, 0.6], [0.95, 0.63], [0.99, 0.5], [0.8, 0.5], [0.74, 0.55], [0.53, 0.55]]] },
  'tesla-model-3': { cowl: 120, cowlY: 0.665, rake: 1050, roofR: [1250, 0.93], back: [400, 0.72], deck: 400, round: 1300, nose: [0.46, 240, 300], pillar: [300, 180], strip: undefined, top: '#16191d' },
  'tesla-model-y': { cowl: 140, cowlY: 0.665, rake: 1060, roofR: [640, 0.9], back: [130, 0.7], round: 1200, nose: [0.49, 230, 300], top: '#16191d', wheel: 'multi', clad: 'black', sills: 0.03 },
  'volvo-xc90': { cowl: 400, rake: 760, roofR: [300, 0.94], back: [90, 0.66], pillar: [300, 240], nose: [0.6, 70, 110], headlamp: 'box', clad: undefined, wheel: 'multi', tail: [[[0.86, 0.9], [0.92, 0.72], [0.99, 0.6], [0.99, 0.47], [0.78, 0.48], [0.88, 0.6], [0.82, 0.72], [0.78, 0.9]]] },
  'volvo-xc60': { cowl: 380, rake: 800, nose: [0.585, 80, 120], headlamp: 'box', clad: undefined, tail: [[[0.86, 0.88], [0.92, 0.72], [0.99, 0.6], [0.99, 0.5], [0.72, 0.51], [0.86, 0.6], [0.82, 0.72], [0.78, 0.88]]] },
  'subaru-forester': { cowl: 330, rake: 760, roofR: [260, 0.94], back: [65, 0.655], round: 330, pillar: [260, 220], nose: [0.57, 110, 160], tail: [[[0.62, 0.61], [0.96, 0.63], [0.99, 0.48], [0.82, 0.48], [0.78, 0.55], [0.63, 0.555]]] },
  'fiat-panda-4x4': { cowl: 210, cowlY: 0.67, rake: 620, roofR: [220, 0.945], back: [60, 0.665], round: 260, nose: [0.58, 130, 160], belt: [0.655, 0.675], pillar: [280, 230], quarter: true, clad: 'black', sills: 0.075, rails: 'black', wheel: 'steel', tail: [box4(0.82, 0.96, 0.82, 0.56)] },
  'fiat-500': { cowl: 200, cowlY: 0.655, rake: 760, roofR: [450, 0.9], back: [100, 0.65], round: 760, nose: [0.55, 140, 260], pillar: [450, 330], headlamp: 'round', tail: [box4(0.8, 0.93, 0.62, 0.45)] },
}

/** modelele cu trăsături proprii, nu doar cu forma generală */
export const drawnOwn = (id: string) => id in LOOKS

export const lookOf = (c: Car): Look => {
  const wagon = c.shape === 'hatch' && !!c.rails && c.l > 4400
  return {
    ...BASE[c.shape],
    ...(c.rails ? { rails: 'silver' as const } : null),
    ...(c.shape === 'hatch' && c.rails && !wagon ? { clad: 'black' as const, sills: 0.05 } : null),
    ...(wagon ? { roofR: [380, 0.935] as [number, number], pillar: [330, 250] as [number, number], quarter: true, wheel: 'multi' as const } : null),
    ...(c.lamps === 'v' && c.shape !== 'box' && c.shape !== 'van' && c.shape !== 'pickup' ? { tail: TAIL_V } : null),
    ...LOOKS[c.id],
  }
}

const f = (n: number) => n.toFixed(1)

/** contur închis cu colțurile rotunjite; punctele sunt deja în unitățile desenului */
function poly(pts: P[]): string {
  const n = pts.length
  let d = ''
  pts.forEach((p, i) => {
    const cut = (q: P): [number, number] => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      const k = Math.min(p[2] ?? 0, len / 2) / len
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
    }
    const [x1, y1] = cut(pts[(i + n - 1) % n])
    const [x2, y2] = cut(pts[(i + 1) % n])
    d += `${i ? 'L' : 'M'}${f(x1)},${f(y1)}Q${f(p[0])},${f(p[1])} ${f(x2)},${f(y2)}`
  })
  return `${d}Z`
}
const ring = (x: number, y: number, r: number) => `M${f(x - r)},${f(y)}a${f(r)},${f(r)} 0 1 0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1 0 ${f(-2 * r)},0Z`

const PLASTIC = '#22262b'
const PLASTIC_EDGE = '#3a4047'
const GAP = '#0b0c0e'
/** linia pământului de sub roți, ca în Inclinometer.tsx */
const FLOOR = 115

/** O roată văzută din lateral. */
function wheel(x: number, y: number, r: number, kind: Wheel, bits: Bit[]) {
  const at = (a: number, k: number): P => [x + r * k * Math.sin((a * Math.PI) / 180), y - r * k * Math.cos((a * Math.PI) / 180)]
  const arm = (a: number, w0: number, w1: number, k0: number, k1: number) => poly([at(a - w0, k0), at(a - w1, k1), at(a + w1, k1), at(a + w0, k0)])
  const rim = kind === 'steel' ? 0.6 : kind === 'six' ? 0.63 : 0.7
  bits.push({ d: ring(x, y, r), fill: 'tyre' })
  bits.push({ d: ring(x, y, r * 0.93), stroke: '#34383e', sw: r * 0.03 })
  bits.push({ d: ring(x, y, r * rim), fill: '#15171a', stroke: '#9aa1aa', sw: r * 0.055 })
  if (kind === 'steel') {
    bits.push({ d: ring(x, y, r * 0.52), fill: 'rim' })
    bits.push({ d: Array.from({ length: 8 }, (_, i) => ring(...(at(i * 45, 0.4).slice(0, 2) as [number, number]), r * 0.065)).join(''), fill: '#1b1d20' })
    bits.push({ d: ring(x, y, r * 0.2), fill: '#c9ced4', stroke: '#6d747d', sw: r * 0.03 })
    return
  }
  bits.push({ d: ring(x, y, r * 0.4), fill: '#4b5159', op: 0.8 })
  const n = kind === 'multi' ? 10 : kind === 'six' ? 6 : 5
  const turn = 360 / n
  const [w0, w1] = kind === 'multi' ? [16, 4] : kind === 'six' ? [30, 11] : [34, 10]
  bits.push({ d: Array.from({ length: n }, (_, i) => arm(i * turn, w0, w1, 0.18, rim - 0.02)).join(''), fill: 'rim', stroke: '#5b626b', sw: r * 0.02 })
  bits.push({ d: ring(x, y, r * 0.15), fill: '#30343a', stroke: '#b9bfc7', sw: r * 0.03 })
}

/** Din lateral, cu botul spre dreapta. Încape în cadranul de 200 × 156. */
export function sideView(c: Car): Bit[] {
  const k = lookOf(c)
  const s = Math.min(124 / c.l, 74 / c.h)
  const left = 100 - (c.l * s) / 2
  const X = (mm: number) => left + mm * s
  const Y = (mm: number) => FLOOR - mm * s
  const sh = (pts: P[]) => poly(pts.map(([x, y, r = 0]): P => [X(x), Y(y), r * s]))
  const bits: Bit[] = []
  const add = (d: string, fill?: string, stroke?: string, sw = 0.5, op?: number) => void bits.push({ d, fill, stroke, sw: stroke ? sw : 0, op })
  const line = (x0: number, y0: number, x1: number, y1: number) => `M${f(X(x0))},${f(Y(y0))}L${f(X(x1))},${f(Y(y1))}`

  const pick = c.shape === 'pickup'
  const boxy = c.shape === 'box'
  const tail = c.spare ? 230 : 0
  const rail = k.rails ? 45 : 0
  const H = c.h - rail
  const wr = c.tyre / 2
  const fx = c.l - c.fo
  const rx = fx - c.wb
  const sill = Math.max(c.tyre * 0.45, c.h * (boxy || pick ? 0.23 : 0.17))
  const cowl = fx - k.cowl
  const cowlY = k.cowlY * H
  const rfx = cowl - k.rake
  const rfy = k.roofF * H
  const noseY = k.nose[0] * H
  const L = c.l
  const [rrx, rryF] = k.roofR
  const [bx, byF] = k.back
  const rry = rryF * H
  const by = byF * H
  const roofMid = (rfx + rrx) / 2
  const bedY = H * 0.625
  const bumpF = c.h * (boxy || pick ? 0.4 : 0.36)

  // umbra de pe pământ
  add(`M${f(X(tail + 60))},${f(FLOOR)}L${f(X(L - 60))},${f(FLOOR)}L${f(X(L - 260))},${f(FLOOR - 1.6)}L${f(X(tail + 260))},${f(FLOOR - 1.6)}Z`, '#000', undefined, 0, 0.45)
  add(sh([[rx - wr, sill + 90], [fx + wr, sill + 90], [fx + wr * 0.6, sill - 70, 60], [rx - wr * 0.6, sill - 70, 60]]), '#0f1113')

  if (c.spare) {
    const y = (k.spareY ?? 0.5) * c.h
    add(sh([[15, y + wr * 0.95, 70], [225, y + wr * 0.95, 70], [225, y - wr * 0.95, 70], [15, y - wr * 0.95, 70]]), 'tyre', '#30343a', 0.7)
    add(sh([[0, y + wr * 0.5, 40], [30, y + wr * 0.5], [30, y - wr * 0.5], [0, y - wr * 0.5, 40]]), PLASTIC)
  }

  // conturul: spate, plafon, parbriz, capotă, bot
  const front: P[] = [
    [cowl, cowlY, 90],
    [fx + (L - fx) * (boxy ? 0.5 : 0.38), noseY + (cowlY - noseY) * (boxy ? 0.4 : 0.66), 420],
    [L - k.nose[1], noseY, k.nose[2]],
    [L - (boxy ? 25 : 45), bumpF + 90, 120],
    [L, bumpF - 60, 90],
    [L - 40, sill + 40, 70],
    [L - (boxy || pick ? 230 : 170), sill - 10, 60],
  ]
  const rear: P[] = pick
    ? [[60, sill + 40, 40], [40, bedY, 25]]
    : [
        [tail + 140, sill, 80],
        [tail + 10, sill + 60, 70],
        [tail, c.h * 0.36, 60],
        [tail + (boxy ? 10 : 30), c.h * 0.43, 60],
        ...(k.deck ? ([[45, k.back[1] * H - 45, 110], [k.deck, by, 160]] as P[]) : ([[bx, by, boxy ? 60 : 160]] as P[])),
      ]
  const cab: P[] = [[rrx, rry, Math.min(k.round, 420)], [roofMid, H, 900], [rfx, rfy, Math.min(k.round, 520)]]
  const outline = pick ? [...rear, [bx, bedY] as P, [bx, by, 30] as P, ...cab, ...front] : [...rear, ...cab, ...front]
  add(sh(outline), 'body', 'edge', 0.6)

  // plafonul de altă culoare, până la stâlpi
  const gt = H - (boxy ? 130 : 105)
  if (k.top) add(sh([[rrx + (bx - rrx) * 0.12, gt + 25], ...cab, [rfx + 45, gt + 25]]), k.top, k.top, 0.7)

  // geamurile
  const b0 = k.belt[0] * H
  const b1 = k.belt[1] * H
  const base = cowl - (boxy ? 95 : 130)
  /** marginea din spate a parbrizului, la înălțimea y */
  const wind = (y: number) => base - ((cowl - rfx) * (y - cowlY)) / (rfy - cowlY)
  const [pb, ptop] = k.pillar
  const kick = k.kick ?? 0
  const rearB = (pick ? bx : k.deck ? bx + 60 : bx) + pb
  const rearT = rrx + ptop
  const gtR = Math.min(gt, rry - 70)
  const glass: P[] = [
    [rearB, b1 + kick, 35],
    [rearT, gtR, boxy ? 35 : 90],
    [Math.max(roofMid, rearT + 200), gt, 600],
    [wind(gt) - 10, gt - 15, 45],
    [Math.min(wind(b0), cowl - 60), b0, 25],
    ...(kick ? ([[rearB + 520, b1 - 10, 60]] as P[]) : []),
  ]
  // parbrizul și luneta, văzute din profil ca o dungă de sticlă
  const wy0 = cowlY + 25
  const wy1 = rfy - 40
  const wx = (y: number) => cowl - ((cowl - rfx) * (y - cowlY)) / (rfy - cowlY)
  add(sh([[wx(wy0) - 12, wy0], [wx(wy1) - 12, wy1, 20], [wx(wy1) - 62, wy1, 20], [wx(wy0) - (boxy ? 40 : 90), wy0]]), '#161b21')
  if (!boxy && !pick && !c.spare) {
    const xr = (y: number) => (k.deck ? k.deck : bx) + ((rrx - (k.deck ? k.deck : bx)) * (y - by)) / (rry - by)
    add(sh([[xr(by + 90) + 34, by + 90, 10], [xr(rry - 130) + 30, rry - 130, 10], [xr(rry - 130) + 75, rry - 130, 10], [xr(by + 90) + 85, by + 90, 10]]), '#161b21')
  }
  add(sh(glass), 'glass', '#0d0f12', 0.9)

  // stâlpii și ușile
  const two = c.doors === 2
  const mid = pick ? bx + (cowl - bx) * 0.47 : rx + c.wb * (two ? 0.47 : 0.3)
  const doorF = Math.min(cowl - 60, fx - wr * 1.38 - (boxy ? 60 : 110))
  const doorB = pick ? bx + 90 : two ? rx + wr * (boxy ? 1.15 : 0.95) - 60 : mid
  const post = (x: number, w: number, lean = 0) => {
    const y0 = b0 + ((b1 - b0) * (base - x)) / Math.max(1, base - rearB)
    return sh([[x - w / 2, y0 - 5], [x - w / 2 + lean, gt + 5], [x + w / 2 + lean, gt + 5], [x + w / 2, y0 - 5]])
  }
  const ink = k.black ? '#101215' : 'post'
  add(post(mid, k.black ? 75 : 95, -15), ink)
  if (two && !pick && (k.quarter || boxy || c.shape === 'van') && doorB > rearB + 160) add(post(doorB + (k.black ? 0 : 20), k.black ? 60 : 85, boxy ? 0 : 60), ink)
  // reflexia cerului în geam
  add(sh([[wind(gt) - 330, gt - 12], [wind(gt) - 90, gt - 12], [mid + 110, b0 + 12], [Math.max(mid + 40, mid + 40), b0 + 12]]), '#fff', undefined, 0, 0.13)
  if (two && mid - 330 > rearB + 100) add(sh([[mid - 170, gt - 12], [mid - 60, gt - 12], [mid - 260, b0 + 25], [mid - 370, b0 + 25]]), '#fff', undefined, 0, 0.1)

  // muchiile tablei: umărul, lumina de sub el, linia de jos
  const sh0 = H * (boxy ? 0.545 : 0.56)
  add(sh([[tail + 70, sh0 + 18], [fx, sh0 + 12], [L - 170, sh0 - 45], [fx, sh0 - 12], [tail + 70, sh0 - 6]]), '#fff', undefined, 0, 0.32)
  add(line(tail + 60, sh0 - 16, L - 210, sh0 - 40), undefined, '#000', 0.6, 0.22)
  add(sh([[rx + wr * 1.1, sill + 190, 60], [fx - wr * 1.1, sill + 150, 60], [fx - wr * 1.1, sill + 118, 30], [rx + wr * 1.1, sill + 140, 30]]), '#fff', undefined, 0, 0.16)
  if (k.stripe) add(sh([[tail + 30, sh0 - 40], [L - 60, sh0 - 40], [L - 60, sh0 - 95], [tail + 30, sh0 - 95]]), k.stripe)

  // rosturile ușilor
  const seam = '#07080a'
  const lowB = two ? wr * 1.28 : 0
  let doors = `M${f(X(doorF + 10))},${f(Y(b0 - 5))}L${f(X(doorF + 25))},${f(Y(sill + 330))}L${f(X(doorF - 40))},${f(Y(sill + 70))}M${f(X(mid))},${f(Y(b0))}L${f(X(mid + 8))},${f(Y(sill + 70))}`
  if (two) doors += pick ? line(doorB, b1 - 5, doorB, sill + 70) : `M${f(X(doorB))},${f(Y(b1 - 5))}L${f(X(doorB))},${f(Y(wr + lowB * 0.72))}L${f(X(Math.min(mid - 200, rx + wr * 1.45)))},${f(Y(sill + 70))}`
  add(doors, undefined, seam, 0.65, 0.65)
  if (c.shape === 'van') add(line(tail + 120, H * 0.5, mid - 90, H * 0.5), undefined, seam, 1, 0.55)
  // capota
  add(`M${f(X(cowl + 30))},${f(Y(cowlY - 55))}L${f(X(L - k.nose[1] - 130))},${f(Y(noseY - 40))}`, undefined, seam, 0.55, 0.5)
  if (k.fenders) add(line(cowl - 20, cowlY - 125, L - k.nose[1] - 20, noseY - 90), undefined, '#000', 0.8, 0.28)
  for (const x of two ? [mid, doorB] : [mid]) {
    add(sh([[x + 70, b0 - 85, 15], [x + 250, b0 - 85, 15], [x + 250, b0 - 128, 15], [x + 70, b0 - 128, 15]]), k.fenders || c.shape === 'van' ? PLASTIC : 'handle', '#000', 0.25)
  }
  if (k.ribs) add([0.1, 0.2].map((y) => line(tail + 40, H * (0.33 + y), cowl, H * (0.33 + y))).join(''), undefined, '#000', 0.5, 0.25)

  if (pick) {
    // bena: rostul, marginea neagră
    add(line(bx - 25, bedY, bx - 25, sill + 40), undefined, GAP, 1.3)
    add(sh([[45, bedY + 22, 15], [bx - 30, bedY + 22, 15], [bx - 30, bedY - 22], [45, bedY - 22]]), PLASTIC)
  }

  // aripile, pragul, barele
  const R = wr * (k.arch === 'square' ? 1.16 : 1.13)
  const lipR = wr * (boxy || pick ? 1.38 : 1.29)
  const archPath = (x: number, r: number) =>
    k.arch === 'square'
      ? sh([[x - r * 1.04, sill - 30], [x - r * 0.98, wr + r * 0.45, 90], [x - r * 0.6, wr + r * 0.97, 110], [x + r * 0.6, wr + r * 0.97, 110], [x + r * 0.98, wr + r * 0.45, 90], [x + r * 1.04, sill - 30]])
      : `M${f(X(x - r))},${f(Y(sill - 30))}L${f(X(x - r))},${f(Y(wr))}A${f(r * s)},${f(r * s)} 0 0 1 ${f(X(x + r))},${f(Y(wr))}L${f(X(x + r))},${f(Y(sill - 30))}Z`
  const band = (k.sills ?? 0) * c.h
  if (band) add(sh([[rx + R, sill + band], [fx - R, sill + band], [fx - R, sill - 25, 20], [rx + R, sill - 25, 20]]), PLASTIC, PLASTIC_EDGE, 0.3)
  if (k.clad === 'black' && !boxy && !pick) {
    add(sh([[tail + 8, c.h * 0.34, 40], [rx - R, c.h * 0.3], [rx - R, sill - 15], [tail + 140, sill - 5, 60], [tail + 14, sill + 50, 60]]), PLASTIC)
    add(sh([[fx + R, c.h * 0.27], [L - 60, c.h * 0.27], [L - 50, sill + 45, 60], [L - 170, sill - 12, 60], [fx + R, sill - 15]]), PLASTIC)
  }
  if (k.clad === 'black') for (const x of [rx, fx]) add(archPath(x, lipR), PLASTIC, PLASTIC_EDGE, 0.4)
  if (k.clad === 'flare') for (const x of [rx, fx]) add(archPath(x, lipR), 'body', 'edge', 0.6)
  for (const x of [rx, fx]) add(archPath(x, R), GAP)
  if (k.steps) add(sh([[rx + wr * 1.35, sill - 20, 20], [fx - wr * 1.35, sill - 20, 20], [fx - wr * 1.45, sill - 85, 20], [rx + wr * 1.45, sill - 85, 20]]), '#2c3036', '#565d66', 0.4)
  if (k.bumper !== 'body') {
    const steel = k.bumper === 'steel'
    const col = steel ? 'rim' : PLASTIC
    if (!pick) add(sh([[L - 215, bumpF + 25, 25], [L + 5, bumpF + 25, 45], [L + 5, bumpF - (steel ? 125 : 170), 45], [L - 215, bumpF - (steel ? 125 : 170), 25]]), col, steel ? '#5b626b' : PLASTIC_EDGE, 0.4)
    add(sh([[tail - 10, bumpF + 5, 35], [tail + 230, bumpF + 5, 20], [tail + 230, bumpF - 150, 20], [tail - 10, bumpF - 150, 35]]), col, steel ? '#5b626b' : PLASTIC_EDGE, 0.4)
  } else {
    add(`M${f(X(L - 8))},${f(Y(bumpF + 30))}L${f(X(fx + lipR))},${f(Y(bumpF + 70))}M${f(X(tail + 8))},${f(Y(bumpF + 60))}L${f(X(Math.max(tail + 60, rx - lipR)))},${f(Y(bumpF + 80))}`, undefined, seam, 0.5, 0.45)
    if (k.clad !== 'black') add(sh([[L - 230, sill + 105, 20], [L - 22, sill + 105, 30], [L - 50, sill + 45, 40], [L - 230, sill + 35, 20]]), '#14161a')
  }
  if (k.vent) add(sh([[doorF + 45, H * 0.625, 20], [doorF + 265, H * 0.605, 25], [doorF + 235, H * 0.555, 15], [doorF + 50, H * 0.55, 15]]), '#15171a', '#8c939c', 0.4)

  // farurile
  const ny = noseY - 35
  const LENS = 'lens'
  if (k.headlamp === 'round') {
    add(sh([[L - 75, ny - 20, 25], [L - 22, ny - 20, 25], [L - 14, ny - 210, 25], [L - 75, ny - 210, 25]]), LENS, '#14161a', 0.6)
  } else if (k.headlamp === 'box') {
    add(sh([[L - k.nose[1] - 270, ny - 5, 25], [L - k.nose[1] - 10, ny - 25, 40], [L - 32, ny - 175, 40], [L - 250, ny - 165, 30]]), '#14161a')
    add(sh([[L - k.nose[1] - 215, ny - 30, 20], [L - k.nose[1] - 20, ny - 48, 35], [L - 48, ny - 150, 30], [L - 205, ny - 140, 20]]), LENS)
  } else {
    const deep = k.headlamp === 'slim' ? 105 : 150
    add(sh([[L - k.nose[1] - 380, ny + 8, 15], [L - k.nose[1] - 40, ny - 30, 60], [L - 42, ny - deep - 35, 40], [L - 230, ny - deep, 40]]), '#14161a')
    add(sh([[L - k.nose[1] - 290, ny - 14, 10], [L - k.nose[1] - 45, ny - 45, 50], [L - 58, ny - deep - 15, 30], [L - 215, ny - deep + 15, 30]]), LENS)
  }

  // stopul, văzut din lateral
  const lamps = k.tail.map((p) => p.map((q) => q[1] * c.h)).filter((q) => q.length)
  const wrap = (k.tail[0].some((q) => q[0] > 0.9) ? (k.tail === TAIL_H || k.tail[0][0][0] < 0.7 ? 260 : 130) : 40) * (boxy ? 0.55 : 1)
  for (const q of lamps) {
    const y1 = Math.max(...q)
    const y0 = Math.min(...q)
    if (y0 < c.h * 0.35) continue
    const edge = (y: number) => (pick ? 42 : y > by && !k.deck ? bx + ((rrx - bx) * (y - by)) / (rry - by) : tail + 22 + (Math.max(0, bx - tail - 22) * Math.max(0, y - c.h * 0.43)) / Math.max(1, by - c.h * 0.43) * (k.deck ? 0.1 : 1))
    add(sh([[edge(y1), y1, 15], [edge(y1) + wrap, y1 - 15, 40], [edge(y0) + wrap * 0.8, y0 + 10, 40], [edge(y0), y0, 15]]), 'red', '#3a0b0b', 0.4)
  }

  // oglinda, șinele, snorkelul
  const mx = Math.min(wind(b0), cowl - 60) - 60
  add(sh([[mx - 110, b0 + 165, 50], [mx + 70, b0 + 150, 50], [mx + 85, b0 + 25, 40], [mx - 100, b0 + 10, 40]]), k.fenders || k.clad === 'black' ? '#1b1e22' : 'handle', '#0b0c0e', 0.5)
  if (rail) {
    const col = k.rails === 'silver' ? '#c3c8ce' : '#1a1c20'
    const a = Math.max(rrx + 190, rrx)
    const b = rfx - 60
    const top = (x: number) => (x > roofMid ? H - ((H - rfy) * (x - roofMid)) / (rfx - roofMid) * 0.75 : H - ((H - rry) * (roofMid - x)) / (roofMid - rrx) * 0.75) - 22
    add(`M${f(X(a))},${f(Y(top(a) - 5))}Q${f(X(a + 50))},${f(Y(top(a + 130) + 45))} ${f(X(a + 190))},${f(Y(top(a + 190) + 58))}C${f(X(a + (b - a) * 0.38))},${f(Y(H + 42))} ${f(X(b - (b - a) * 0.38))},${f(Y(H + 42))} ${f(X(b - 190))},${f(Y(top(b - 190) + 58))}Q${f(X(b - 50))},${f(Y(top(b - 130) + 45))} ${f(X(b))},${f(Y(top(b) - 5))}`, undefined, col, 1.2)
  }
  if (k.snorkel) add(`M${f(X(cowl + 150))},${f(Y(cowlY - 130))}L${f(X(cowl + 35))},${f(Y(cowlY + 10))}L${f(X(rfx + 75))},${f(Y(rfy - 20))}L${f(X(rfx + 150))},${f(Y(rfy - 20))}`, undefined, '#1a1c20', 1.7)

  for (const x of [rx, fx]) wheel(X(x), Y(wr), wr * s, k.wheel, bits)
  return bits
}

/** Din spate. */
export function rearView(c: Car): Bit[] {
  const k = lookOf(c)
  const s = Math.min(88 / c.w, 78 / c.h)
  const half = c.w / 2
  const rail = k.rails ? 45 : 0
  const H = c.h - rail
  const X = (u: number) => 100 + u * half * s
  const Y = (mm: number) => FLOOR - mm * s
  const bits: Bit[] = []
  const add = (d: string, fill?: string, stroke?: string, sw = 0.5, op?: number) => void bits.push({ d, fill, stroke, sw: stroke ? sw : 0, op })
  /** puncte [parte din jumătatea lățimii, mm, r] */
  const sh = (pts: P[]) => poly(pts.map(([u, y, r = 0]): P => [X(u), Y(y), r * s]))
  /** jumătatea din dreapta, oglindită */
  const sym = (pts: P[]) => sh([...pts, ...[...pts].reverse().map(([u, y, r]): P => [-u, y, r])])
  const both = (pts: P[]) => sh(pts) + sh(pts.map(([u, y, r]): P => [-u, y, r]))
  const pick = c.shape === 'pickup'
  const boxy = c.shape === 'box'
  const mm = (v: number) => v / half
  const low = k.rear[k.rear.length - 1][1] * c.h
  const wide = pick ? 0.985 : Math.max(...k.rear.map((p) => p[0]))

  // umbra, roțile, puntea
  add(`M${f(X(-0.98))},${FLOOR}L${f(X(0.98))},${FLOOR}L${f(X(0.8))},${f(FLOOR - 1.8)}L${f(X(-0.8))},${f(FLOOR - 1.8)}Z`, '#000', undefined, 0, 0.45)
  add(sym([[0.72, c.tyre * 0.8], [0.72, c.tyre * 0.34, 60]]), '#0d0e10')
  const tw = boxy || pick ? 255 : 220
  const out = half * Math.max(wide, 0.9) - (boxy || pick ? 5 : 30)
  const tyre: P[] = [[mm(out - tw), c.tyre, 60], [mm(out), c.tyre, 60], [mm(out), 0, 55], [mm(out - tw), 0, 55]]
  add(both(tyre), 'tyre', '#2b2f35', 0.6)
  for (const u of [0.3, 0.5, 0.7]) add([1, -1].map((g) => `M${f(X(g * mm(out - tw * u)))},${f(Y(c.tyre * 0.62))}V${f(Y(12))}`).join(''), undefined, '#000', 0.7, 0.8)
  if (boxy || pick) {
    add(`M${f(X(-0.7))},${f(Y(c.tyre * 0.5))}H${f(X(0.7))}`, undefined, '#2b2f35', 2.4)
    add(ring(X(0.12), Y(c.tyre * 0.5), 110 * s), '#24272c', '#3d434b', 0.5)
  }

  if (rail) add(both([[k.rear[0][0] - 0.06, H - 40], [k.rear[0][0] - 0.05, c.h, 20], [k.rear[0][0] + 0.005, c.h, 20], [k.rear[0][0] + 0.03, H - 40]]), k.rails === 'silver' ? '#c3c8ce' : '#1a1c20')
  // oglinzile se văd pe lângă caroserie
  add(both([[wide * 0.9, k.belt[0] * H + 150, 30], [Math.min(1.13, wide + 0.13), k.belt[0] * H + 165, 45], [Math.min(1.13, wide + 0.13), k.belt[0] * H + 20, 40], [wide * 0.9, k.belt[0] * H + 40, 20]]), '#1b1e22', '#30353b', 0.4)

  // caroseria
  const prof = k.rear.map(([u, y, r]): P => [u, y * H, r])
  add(sym([[0.001, H, 300], ...prof]), 'body', 'edge', 0.6)
  if (k.top) {
    const y = (k.window[2] + 0.02) * H
    const [a, b] = [prof[0], prof[1]]
    add(sym([[0.001, H, 300], a, [a[0] + ((b[0] - a[0]) * (a[1] - y)) / (a[1] - b[1] || 1), y]]), k.top, k.top, 0.7)
  }
  const [wt, wb, wy1, wy0] = k.window
  const glass: P[] = [[wt, wy1 * H, boxy ? 45 : 90], [wb, wy0 * H, boxy ? 40 : 80]]
  add(sym(glass), 'glass', '#0d0f12', 0.9)
  add(sh([[-wt + 0.12, wy1 * H - 15], [-wt + 0.42, wy1 * H - 15], [-wb + 0.36, wy0 * H + 20], [-wb + 0.06, wy0 * H + 20]]), '#fff', undefined, 0, 0.12)
  if (!pick && !k.hinge && !k.deck) {
    // eleronul și ștergătorul
    add(sym([[wt + 0.05, wy1 * H + 45, 30], [wt + 0.03, wy1 * H + 8, 20]]), k.top ?? 'body', '#000', 0.35)
    add(`M${f(X(-0.09))},${f(Y(wy1 * H + 28))}H${f(X(0.09))}`, undefined, '#ff5a4d', 0.8)
    add(`M${f(X(0.02))},${f(Y(wy0 * H + 18))}L${f(X(-0.36))},${f(Y(wy0 * H + 95))}`, undefined, '#0a0b0d', 1)
  }

  if (pick) {
    const y1 = H * 0.625
    const y0 = c.h * 0.33
    add(sym([[0.95, y1, 40], [0.985, y0 + 130, 80], [0.97, y0, 40]]), 'body', 'edge', 0.6)
    add(sym([[0.95, y1 + 20, 15], [0.955, y1 - 25]]), PLASTIC)
    add(sym([[0.8, y1 - 55, 30], [0.82, y0 + 60, 30]]), undefined, '#07080a', 0.7, 0.7)
    add(sym([[0.74, y0 + 250, 20], [0.75, y0 + 215, 20]]), '#fff', undefined, 0, 0.22)
    add(sym([[0.17, y1 - 95, 20], [0.17, y1 - 165, 20]]), '#15171a')
  } else {
    // muchia de sub geam și hayonul
    const y = c.h * 0.5
    add(sym([[wide * 0.86, y + 12, 10], [wide * 0.86, y - 14, 10]]), '#fff', undefined, 0, 0.2)
    const gate = Math.min(...k.tail.flat().map((q) => q[0])) > 0.72 ? 0.79 : 0.72
    if (k.hinge) {
      add(sym([[Math.max(wt + 0.06, k.rear[0][0] - 0.1), H * 0.955, 50], [wide * 0.86, wy0 * H, 20], [wide * 0.86, low + 130, 30]]), undefined, '#07080a', 0.65, 0.6)
      add([0.6, 0.42].map((q) => sh([[wide * 0.8, H * q + 25, 8], [wide * 0.93, H * q + 25, 8], [wide * 0.93, H * q - 20, 8], [wide * 0.8, H * q - 20, 8]])).join(''), '#1a1c20')
    } else add(`M${f(X(-gate))},${f(Y(wy0 * H))}L${f(X(-gate))},${f(Y(c.h * 0.36))}H${f(X(gate))}L${f(X(gate))},${f(Y(wy0 * H))}`, undefined, '#07080a', 0.6, 0.55)
  }

  // bara
  if (k.bumper === 'body') {
    add(sym([[0.975 * wide, c.h * 0.345, 40], [0.985 * wide, c.h * 0.33, 40]]), '#000', undefined, 0, 0.35)
    const deep = k.clad === 'black' ? 0.3 : 0.235
    add(sym([[wide * 0.965, c.h * deep, 50], [wide * 0.93, low + 5, 50]]), PLASTIC, PLASTIC_EDGE, 0.35)
    if (!c.spare) add(both([[0.62 * wide, c.h * 0.275, 15], [0.84 * wide, c.h * 0.275, 15], [0.84 * wide, c.h * 0.255, 15], [0.62 * wide, c.h * 0.255, 15]]), '#a81f1c')
    if (c.shape === 'suv') add(sym([[0.45, low + 90, 30], [0.4, low + 5, 30]]), '#8d949d')
  } else {
    const y1 = pick ? c.h * 0.345 : low + 150
    add(sym([[Math.max(wide, 0.95), y1, 30], [Math.max(wide, 0.95), y1 - 175, 45]]), k.bumper === 'steel' ? 'rim' : PLASTIC, k.bumper === 'steel' ? '#5b626b' : PLASTIC_EDGE, 0.5)
  }

  // stopurile
  if (k.strip) {
    const ys = k.tail[0].map((q) => q[1] * c.h)
    const y1 = Math.max(...ys)
    const u = Math.min(...k.tail[0].map((q) => q[0])) + 0.04
    const low1 = k.strip === 'chrome' ? k.plate * c.h + 85 : y1 - 45
    add(sym([[u, k.strip === 'chrome' ? low1 + 14 : y1 - 15, 8], [u, k.strip === 'chrome' ? low1 - 14 : y1 - 80, 8]]), k.strip === 'red' ? 'red' : k.strip === 'black' ? '#15171a' : '#c9ced4')
  }
  for (const t of k.tail) add(both(t.map(([u, y]): P => [u * Math.min(1, wide + 0.02), y * c.h, 22])), 'red', '#3a0b0b', 0.5)
  if (k.glow) for (const t of k.glow) add(both(t.map(([u, y]): P => [u * Math.min(1, wide + 0.02), y * c.h, 8])), '#ffb4a6', undefined, 0, 0.9)
  else {
    const t = k.tail[0]
    const cx = t.reduce((a, q) => a + q[0], 0) / t.length
    const cy = t.reduce((a, q) => a + q[1], 0) / t.length
    if (t.length === 4) add(both(t.map(([u, y]): P => [cx + (u - cx) * 0.62, (cy + (y - cy) * 0.3) * c.h, 12])), '#ffb4a6', undefined, 0, 0.8)
  }

  // numărul și roata de rezervă
  const side = c.spare && !k.plateMid
  const pw = side ? 0.34 : 0.27
  const px = side ? -0.52 * wide : 0
  const py = k.plate * c.h
  add(sh([[px - pw, py + 58, 10], [px + pw, py + 58, 10], [px + pw, py - 58, 10], [px - pw, py - 58, 10]]), '#eef0f2', '#14161a', 0.5)
  add(sh([[px - pw, py + 58, 10], [px - pw + 0.05, py + 58], [px - pw + 0.05, py - 58], [px - pw, py - 58, 10]]), '#2a57b8')
  if (c.spare) {
    const r = (c.tyre / 2) * 0.96 * s
    const y = Y((k.spareY ?? 0.5) * c.h)
    wheel(X(0.06 * wide), y, r, k.wheel, bits)
  }
  return bits
}

/** Degradeurile de care au nevoie desenele: numele din `fill` → opririle, de sus în jos. */
export const paints = (hex: string, shade: (h: string, k: number) => string): Record<string, [number, string][]> => ({
  // cerul se vede în partea de sus a tablei, pământul în cea de jos
  body: [[0, shade(hex, 0.42)], [0.12, shade(hex, 0.2)], [0.44, hex], [0.52, shade(hex, 0.12)], [0.6, shade(hex, -0.06)], [0.86, shade(hex, -0.32)], [1, shade(hex, -0.5)]],
  glass: [[0, '#5b6c7b'], [0.35, '#2c3741'], [1, '#12171c']],
  tyre: [[0, '#2a2d31'], [0.5, '#17191c'], [1, '#0a0b0c']],
  rim: [[0, '#eceff2'], [0.5, '#b4bac2'], [1, '#7c838c']],
  lens: [[0, '#ffffff'], [0.5, '#e4ecf3'], [1, '#a9b8c6']],
  red: [[0, '#ff4b3e'], [0.5, '#d31d1a'], [1, '#8f1010']],
})
/** Nuanțele simple, tot după culoarea aleasă. */
export const inks = (hex: string, shade: (h: string, k: number) => string): Record<string, string> => ({ edge: shade(hex, -0.62), post: shade(hex, -0.12), handle: shade(hex, 0.1) })
