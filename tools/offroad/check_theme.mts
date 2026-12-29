// @ts-nocheck (rulat doar cu Node, nu face parte din aplicație)
// Temele ecranului principal: scrisul se citește pe fundalul lui, iar culorile de avertizare se deosebesc.
// node --experimental-strip-types tools/offroad/check_theme.mts
import { OFFROAD_THEMES, offroadTheme, THEME_IDS } from '../../src/lib/offroadTheme.ts'

let bad = 0
const lum = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
for (const id of THEME_IDS) {
  const c = OFFROAD_THEMES[id]
  const { ring } = c
  const need = (what, fg, bg, min) => {
    const v = contrast(fg, bg)
    if (v < min) (bad++, console.log(`RĂU ${id}: ${what} ${fg} pe ${bg} = ${v.toFixed(2)}, minim ${min}`))
  }
  const back = [...c.bg, ...(c.art.kind === 'mesa' || c.art.kind === 'peaks' ? c.art.layers : [])]
  need('text pe card', c.text, c.card, 7)
  need('text pe buton', c.text, c.chip, 7)
  need('text mic pe card', c.muted, c.card, 4.5)
  need('titlu în bară', c.onHead, c.header, 7)
  for (const b of back) (need('text pe fundal', c.onBg, b, 7), need('text mic pe fundal', c.onBgMuted, b, 4.5), need('REC pe fundal', c.onBgBad, b, 3))
  // Grafit e aspectul de dinainte de teme, neatins
  for (const k of ['ok', 'warn', 'bad']) need(`${k} pe card`, c[k], c.card, id === 'graphite' ? 4.3 : 4.5)
  for (const k of ['way', 'hazard']) (need(`${k} pe card`, c[k], c.card, 3), need(`${k} pe buton`, c[k], c.chip, 3))
  for (const k of ['line', 'roll', 'pitch']) need(`grafic ${k}`, c[k], c.card, 3)
  need('scris pe verde', c.onOk, c.ok, 4.5)
  need('scris pe portocaliu', c.onWarn, c.warn, 4.5)
  need('scris pe roșu', c.onBad, c.bad, id === 'graphite' ? 3 : 4.5)
  need('cifre pe cadran', ring.numeral, ring.band, 4.5)
  need('litere pe cadran', ring.letter, ring.band, 7)
  if (id !== 'canyon' && id !== 'rally') need('nord pe cadran', ring.north, ring.band, 4.5)
  else need('nord pe plăcuța lui', ring.north, id === 'canyon' ? ring.extra[2] : ring.extra[1], 4.5)
  need('traseu pe cadran', c.trail, ring.disc, 3)
  need('drum pe cadran', c.way, ring.disc, 3)
  if (c.id !== id || new Set([c.ok, c.warn, c.bad]).size < 3) (bad++, console.log(`RĂU ${id}: id sau culori de avertizare`))
}
if (offroadTheme('nu-exista').id !== 'graphite' || offroadTheme(undefined).id !== 'graphite') (bad++, console.log('RĂU: tema necunoscută nu cade pe Grafit'))
console.log(bad ? `${bad} probleme` : `ok ${THEME_IDS.length} teme`)
if (bad) process.exit(1)
