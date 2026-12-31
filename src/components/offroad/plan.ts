/**
 * Cât de mare e fiecare lucru de pe ecranul principal, după machetele lui Ionut. Fără React, ca să se poată
 * verifica pe orice mărime de ecran (tools/offroad/check_plan.mts): nimic nu iese din ecran și primele două
 * rânduri de butoane se văd fără derulare.
 */
export interface Plan {
  dial: number
  /** loc deasupra busolei, pentru direcție */
  above: number
  gaugeW: number
  gaugeH: number
  /** cadranele stau în colțurile de sus, lângă busolă, nu pe un rând al lor */
  corner: boolean
  /** înălțimea unui buton din grilă */
  tile: number
  /** coloana cu mesaje și butoane */
  side: number
  /** bara de jos pe toată lățimea; altfel doar sub coloana din dreapta */
  footWide: boolean
  /** ecran culcat și scund: comenzile camerei se strâng */
  tight: boolean
  /** direcția pe două rânduri, că cercul e aproape de colț */
  hdgSmall: boolean
  /** colțul din stânga jos are loc de două butoane alăturate */
  bigCorner: boolean
  /** culcat: cât se lasă pe lângă busolă pentru butoanele din colțuri */
  pad: number
}

export const HEAD = 50
export const BAR = 58
/** comenzile camerei pe rând: REC cu scrisul lui */
export const LENS = 72
const GAP = 8

/** cel mai mare cadran care încape în colț fără să atingă cercul busolei */
function inCorner(width: number, dial: number, above: number): number {
  const [x, y, r] = [width / 2, above + dial / 2, dial / 2 + 5]
  for (let g = Math.min(230, Math.floor((width - 136) / 2)); g >= 88; g--) if (Math.hypot(x - g, Math.max(0, y - tiltHeight(g))) >= r) return g
  return 0
}

/** în picioare; `w` și `h` sunt fără marginile telefonului */
export function planUp(w: number, h: number, tilt: boolean): Plan {
  const width = w - 20
  // pe telefonul îngust „Harta pe tot ecranul” stă pe două rânduri
  const tile = Math.max(w < 460 ? 64 : 56, Math.min(84, Math.round(h * 0.07)))
  // ce rămâne pentru cadrane și busolă, cu două rânduri de butoane la vedere
  const free = h - HEAD - LENS - BAR - (2 * tile + GAP + 10) - 6 - 14
  const base = { tile, side: width, footWide: true, tight: false, bigCorner: true, pad: 0 }
  if (tilt) {
    const above = 42
    const most = Math.min(free - above, width, h * 0.5)
    // ca în machete: cadranele au cam un sfert din lățime, busola se strânge puțin ca să încapă
    for (let dial = Math.floor(most); dial >= most * 0.8 && dial > 220; dial -= 4) {
      const g = inCorner(width, dial, above)
      if (g >= width * 0.25 || (g && dial - 4 < Math.max(most * 0.8, 221))) return { ...base, dial, above, corner: true, gaugeW: g, gaugeH: tiltHeight(g), hdgSmall: false }
    }
  }
  const gaugeH = tilt ? Math.max(84, Math.min(130, Math.round(h * 0.135))) : 0
  const dial = Math.floor(Math.max(180, Math.min(free - (tilt ? gaugeH + GAP : 0), w * 0.76, 520)))
  return { ...base, dial, above: 0, corner: false, gaugeW: tilt ? Math.floor((width - GAP) / 2) : 0, gaugeH, hdgSmall: width - dial < 210, bigCorner: width - dial > 190 }
}

/** culcat */
export function planSide(w: number, h: number, tilt: boolean): Plan {
  const footWide = h >= 450
  const body = h - HEAD - (footWide ? BAR : 0)
  const above = body >= 400 ? 44 : 0
  const pad = above ? 0 : 34
  const dial = Math.floor(Math.min(body - 12 - above, w * 0.43 - pad))
  const side = w - 16 - dial - pad - 62 - 20
  const tile = body < 330 ? 54 : Math.max(54, Math.min(92, Math.round(body * 0.165)))
  const room = body - 8 - (footWide ? 0 : BAR) - (2 * tile + GAP + 16)
  const gaugeW = Math.floor((side - GAP) / 2)
  const gaugeH = tilt ? Math.floor(Math.max(88, Math.min(room, gaugeW * 1.02, 250))) : 0
  return { dial, above, gaugeW: tilt ? gaugeW : 0, gaugeH, corner: false, tile, side, footWide, tight: body < 340, hdgSmall: !above, bigCorner: false, pad }
}

/** marginea din jurul unui cadran */
export const PAD = 5
export const headOf = (w: number) => Math.min(40, Math.max(22, Math.round(w * 0.2)))
/** înălțimea obișnuită a unui cadran de lățimea dată: titlul sus, desenul dedesubt */
export const tiltHeight = (w: number) => headOf(w) + Math.round((w - 2 * PAD - 4) * 0.78) + 2 * PAD + 3
