import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { t as tr, useLang } from '../i18n'
import { updateSettings, useSettings } from '../lib/settings'
import { type AppTheme, type ThemeId, THEMES } from './themes'

export const THEME_LIST: AppTheme[] = [
  THEMES.tacticalDark,
  THEMES.bajaDaylight,
  THEMES.forestTopo,
  THEMES.nightVision,
]

export function useAppTheme(): AppTheme {
  const id = useSettings().appTheme
  return (id && THEMES[id]) || THEMES.tacticalDark
}

/** Selector vizual pentru cele 4 teme IronGate Overland, aplicat live și salvat în setări. */
export function ThemeSelector() {
  useLang()
  const active = useAppTheme()
  const pick = (appTheme: ThemeId) => updateSettings((x) => ({ ...x, appTheme }))

  return (
    <View style={st.grid}>
      {THEME_LIST.map((theme) => {
        const c = theme.colors
        const selected = active.id === theme.id
        return (
          <Pressable
            key={theme.id}
            onPress={() => pick(theme.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={({ pressed }) => [
              st.card,
              {
                backgroundColor: c.background,
                borderColor: selected ? c.primary : c.border,
                borderWidth: selected ? 2 : 1,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <View style={st.top}>
              <Text style={[st.name, { color: c.textPrimary }]} numberOfLines={1}>
                {theme.name}
              </Text>
              {selected ? (
                <Ionicons name="checkmark-circle" size={18} color={c.primary} />
              ) : (
                <View style={[st.dot, { backgroundColor: c.primary }]} />
              )}
            </View>
            <Text style={[st.kind, { color: c.textSecondary }]}>
              {theme.isDark ? tr('Întunecată') : tr('Luminoasă')}
            </Text>
            <View style={st.swatches}>
              {[c.surface, c.border, c.primary, c.secondary, c.danger].map((hex, i) => (
                <View
                  key={i}
                  style={[st.swatch, { backgroundColor: hex, borderColor: c.border }]}
                />
              ))}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

const st = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 4,
  },
  card: {
    flexGrow: 1,
    flexBasis: '47%',
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  name: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  kind: {
    fontSize: 11,
    fontWeight: '500',
  },
  swatches: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
  swatch: {
    flex: 1,
    height: 10,
    borderRadius: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
})
