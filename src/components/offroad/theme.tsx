import { createContext, useContext } from 'react'
import { Platform, type TextStyle, View, type ViewStyle } from 'react-native'
import { type OffroadTheme, offroadTheme, type OffroadThemeId } from '../../lib/offroadTheme'
import { useSettings } from '../../lib/settings'

/** Doar fonturi ale telefonului: nimic de încărcat, deci nicio clipire la pornire. */
const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' })
export const titleFont = (c: OffroadTheme): TextStyle => (c.title === 'mono' ? { fontFamily: MONO, letterSpacing: -0.4 } : {})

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

/** butoanele rotunde din machete sunt pătrate cu colțuri rotunjite */
export const roundOf = (c: OffroadTheme, size: number) => Math.min(size / 2, c.radius)

/** Fundalul și marginile unui card: muchia de sus prinde lumina, la tablă și cea din stânga. */
export const cardOf = (c: OffroadTheme): ViewStyle => ({
  backgroundColor: c.card,
  borderRadius: c.radius,
  borderWidth: 1,
  borderColor: c.border,
  borderTopColor: c.edge,
  ...(c.bolts && { borderWidth: 1.5, borderLeftColor: c.edge }),
})

/** Niturile din colțurile cardului. Stau sub conținut și nu prind atingeri. */
export function CardDecor() {
  const c = useOffroadTheme()
  if (!c.bolts) return null
  const at = (v: ViewStyle) => <View pointerEvents="none" style={[{ position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: c.edge, borderWidth: 1, borderColor: c.border }, v]} />
  return (
    <>
      {at({ left: 4, top: 4 })}
      {at({ right: 4, top: 4 })}
      {at({ left: 4, bottom: 4 })}
      {at({ right: 4, bottom: 4 })}
    </>
  )
}
