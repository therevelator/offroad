import { offroadTheme } from '../lib/offroadTheme'
import type { MapTheme } from '../lib/map/style'
import { useSettings } from '../lib/settings'

/** culorile hărții offroad: alese în setări sau, pe Automat, cele ale temei */
export function useMapTheme(): MapTheme {
  const o = useSettings().offroad
  return o.mapTheme === 'auto' ? offroadTheme(o.theme).map : o.mapTheme
}
