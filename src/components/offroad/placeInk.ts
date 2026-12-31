import type { MapTheme } from '../../lib/map/style'
import inks from './placeInk.json'

/** Culorile locurilor salvate, pe tema hărții. Din același fișier le ia și tools/offroad/sprite.mjs, pentru semne și rame. */
export const clusterInk = (t: MapTheme): { fill: string; edge: string; text: string } => inks[t]
