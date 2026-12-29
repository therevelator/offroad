import { createContext, useContext } from 'react'
import { Platform, StyleSheet, type TextStyle, View, type ViewStyle } from 'react-native'
import { type OffroadTheme, offroadTheme, type OffroadThemeId } from '../../lib/offroadTheme'
import { useSettings } from '../../lib/settings'

/** Doar fonturi ale telefonului: nimic de încărcat, deci nicio clipire la pornire. */
const FONTS: Record<OffroadTheme['num'], string | undefined> = {
  sans: undefined,
  serif: Platform.select({ ios: 'Georgia', default: 'serif' }),
  condensed: Platform.select({ ios: 'Avenir Next Condensed', default: 'sans-serif-condensed' }),
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
}
export const fontOf = (f: OffroadTheme['num']) => FONTS[f]

/** pentru previzualizare: tema de aici, nu cea aleasă */
export const ThemeScope = createContext<OffroadThemeId | null>(null)

export function useOffroadTheme(): OffroadTheme {
  const scope = useContext(ThemeScope)
  const saved = useSettings().offroad.theme
  return offroadTheme(scope ?? saved)
}

/** Stiluri care depind de temă, făcute o singură dată pentru fiecare. */
export function themed<T extends object>(make: (c: OffroadTheme) => T): () => T {
  const made = new Map<OffroadThemeId, T>()
  return function useThemed() {
    const c = useOffroadTheme()
    let st = made.get(c.id)
    if (!st) made.set(c.id, (st = make(c)))
    return st
  }
}

/** literele înclinate ies puțin din caseta lor: fără loc în plus, ultima ar fi tăiată */
const slant = (c: OffroadTheme): TextStyle => (c.italic ? { fontStyle: 'italic', paddingRight: 3 } : {})
export const bodyFont = (c: OffroadTheme): TextStyle => ({ fontFamily: fontOf(c.body), ...slant(c) })
export const numFont = (c: OffroadTheme): TextStyle => ({ fontFamily: fontOf(c.num), ...slant(c) })
/** titluri: majuscule rărite, unde le are tema */
export const capsOf = (c: OffroadTheme): TextStyle => (c.caps ? { textTransform: 'uppercase', letterSpacing: 0.6 } : {})
export const roundOf = (c: OffroadTheme, size: number) => Math.round((size / 2) * c.round)

/** fundalul și marginile unui card */
export const cardOf = (c: OffroadTheme): ViewStyle => ({
  backgroundColor: c.card,
  borderRadius: c.radius,
  ...(c.id !== 'graphite' && { borderWidth: 1, borderColor: c.border }),
  ...(c.edge?.side === 'left' && { borderLeftWidth: 4, borderLeftColor: c.edge.color }),
  ...(c.edge?.side === 'bottom' && { borderBottomWidth: 3, borderBottomColor: c.edge.color }),
})

/** Ornamentul din card: linia dublă sau colțarele. Stă sub conținut și nu prinde atingeri. */
export function CardDecor() {
  const c = useOffroadTheme()
  if (!c.decor) return null
  const color = c.decor.color
  if (c.decor.kind === 'inner') return <View pointerEvents="none" style={{ position: 'absolute', left: 2, right: 2, top: 2, bottom: 2, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: color, borderRadius: Math.max(0, c.radius - 2) }} />
  const at = (v: ViewStyle) => <View pointerEvents="none" style={[{ position: 'absolute', width: 9, height: 9, borderColor: color }, v]} />
  return (
    <>
      {at({ left: -1, top: -1, borderLeftWidth: 2, borderTopWidth: 2 })}
      {at({ right: -1, top: -1, borderRightWidth: 2, borderTopWidth: 2 })}
      {at({ left: -1, bottom: -1, borderLeftWidth: 2, borderBottomWidth: 2 })}
      {at({ right: -1, bottom: -1, borderRightWidth: 2, borderBottomWidth: 2 })}
    </>
  )
}
