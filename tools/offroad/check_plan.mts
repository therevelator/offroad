// @ts-nocheck (rulat doar cu Node, nu face parte din aplicație)
// Așezarea ecranului principal pe orice mărime: nimic nu iese din ecran, cadranele nu ating busola,
// iar „Telefon în suport” și comutatorul de lângă el se văd fără derulare.
// node --experimental-strip-types tools/offroad/check_plan.mts
import { BAR, HEAD, LENS, planSide, planUp } from '../../src/components/offroad/plan.ts'

let bad = 0
let n = 0
const no = (what, ...x) => (bad++, bad < 20 && console.log('RĂU', what, ...x))
for (const tilt of [true, false])
  for (let w = 320; w <= 1000; w += 7)
    for (let h = 610; h <= 1400; h += 11) {
      if (h < w * 1.05) continue
      n++
      const p = planUp(w, h, tilt)
      const width = w - 20
      if (p.dial > width) no('busola mai lată decât ecranul', w, h, p.dial)
      const used = HEAD + (tilt && !p.corner ? p.gaugeH + 8 : 0) + 14 + p.above + p.dial + LENS + 6 + 2 * p.tile + 8 + BAR
      if (used > h) no('al doilea rând de butoane nu se vede', w, h, used - h)
      if (p.corner && Math.hypot(width / 2 - p.gaugeW, Math.max(0, p.above + p.dial / 2 - p.gaugeH)) < p.dial / 2) no('cadranul atinge busola', w, h)
      if (!p.corner && tilt && 2 * p.gaugeW > width) no('cadranele nu încap', w, h)
    }
for (const tilt of [true, false])
  for (let w = 600; w <= 1500; w += 11)
    for (let h = 340; h <= 1000; h += 9) {
      if (w < h * 1.05) continue
      n++
      const p = planSide(w, h, tilt)
      const body = h - HEAD - (p.footWide ? BAR : 0)
      if (p.dial + p.above > body) no('busola nu încape', w, h)
      if (16 + p.dial + p.pad + 62 + 20 + p.side > w + 1) no('coloanele nu încap', w, h)
      if (p.side < 200) no('coloana de butoane e prea îngustă', w, h, p.side)
      const used = 8 + p.gaugeH + 8 + 2 * p.tile + 8 + (p.footWide ? 0 : BAR)
      if (used > body) no('al doilea rând de butoane nu se vede', w, h, used - body)
    }
console.log(bad ? `${bad} probleme` : `ok ${n} mărimi de ecran`)
if (bad) process.exit(1)
