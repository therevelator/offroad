import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { t as tr, useLang } from '../../i18n'
import { OFFROAD_THEMES, offroadTheme, type OffroadThemeId, THEME_IDS } from '../../lib/offroadTheme'
import { updateSettings, useSettings } from '../../lib/settings'
import { colors, Row } from '../ui'
import { Backdrop } from './Backdrop'
import { Compass, HOLE } from './Compass'
import { CardDecor, cardOf, numFont, ThemeScope } from './theme'

const GAP = 10

/** Alegerea temei: fiecare arătată cu fundalul, busola și cifrele ei, desenate de același cod ca pe ecranul principal. */
export function ThemePicker() {
  useLang()
  const saved = offroadTheme(useSettings().offroad.theme).id
  const [width, setWidth] = useState(0)
  const n = Math.max(2, Math.min(4, Math.floor((width + GAP) / (138 + GAP))))
  const w = Math.floor((width - GAP * (n - 1)) / n)
  return (
    <>
      <Row label={tr('Tema ecranului principal')} hint={tr('Se schimbă busola, cadranele, cardurile și fundalul. Meniurile și clipurile rămân la fel.')} />
      <View style={st.box}>
        <View style={st.grid} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))} accessibilityRole="radiogroup">
          {width > 0 && THEME_IDS.map((id) => <Tile key={id} id={id} w={w} on={id === saved} />)}
        </View>
      </View>
    </>
  )
}

function Tile({ id, w, on }: { id: OffroadThemeId; w: number; on: boolean }) {
  const c = OFFROAD_THEMES[id]
  const h = Math.round(w * 0.92)
  const dial = Math.round(w * 0.62)
  const lens = { x: (w - dial * HOLE) / 2, y: 10 + (dial * (1 - HOLE)) / 2, size: dial * HOLE }
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={`${tr(c.name)}. ${tr(c.hint)}`}
      onPress={() => updateSettings((x) => ({ ...x, offroad: { ...x.offroad, theme: id } }))}
      style={({ pressed }) => [{ width: w }, pressed && { opacity: 0.7 }]}
    >
      <ThemeScope.Provider value={id}>
        <View style={[st.shot, { width: w, height: h, borderColor: on ? colors.green : colors.border }]}>
          <Backdrop theme={id} w={w} h={h} lens={lens} open={false} />
          <View style={{ position: 'absolute', left: (w - dial) / 2, top: 10 }}>
            <Compass size={dial} heading={28} pos={null} pts={[]} route={null} guidance={null} obstacles={[]} meters={250} />
          </View>
          <View style={[cardOf(c), st.card]}>
            <CardDecor />
            <Text maxFontSizeMultiplier={1} style={[{ color: c.text, fontSize: 13, fontWeight: '800' }, numFont(c)]}>
              812 <Text style={{ color: c.muted, fontSize: 10 }}>m</Text>
            </Text>
            <Text maxFontSizeMultiplier={1} style={[{ color: c.ok, fontSize: 13, fontWeight: '800' }, numFont(c)]}>
              9°
            </Text>
          </View>
        </View>
      </ThemeScope.Provider>
      <Text style={[st.name, on && { color: colors.green }]}>{tr(c.name)}</Text>
      <Text style={st.hint}>{tr(c.hint)}</Text>
    </Pressable>
  )
}

const st = StyleSheet.create({
  box: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  shot: { borderRadius: 12, borderWidth: 2.5, overflow: 'hidden' },
  card: { position: 'absolute', left: 8, right: 8, bottom: 7, height: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 9 },
  name: { color: colors.text, fontSize: 14, fontWeight: '700', marginTop: 5 },
  hint: { color: colors.muted, fontSize: 11.5, lineHeight: 15 },
})
