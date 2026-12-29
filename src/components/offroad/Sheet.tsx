import { Ionicons } from '@expo/vector-icons'
import { type ReactNode, useEffect, useState } from 'react'
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { t as tr } from '../../i18n'
import { colors } from '../ui'
import { useAppTheme } from '../../theme/ThemeSelector'

/** Foaia de jos a ecranului Offroad. Nu e Modal, ca să se rotească odată cu ecranul. */
export function Sheet({ title, onClose, portrait, bottom, children }: { title: string; onClose: () => void; portrait: boolean; bottom: number; children: ReactNode }) {
  const { colors: tc } = useAppTheme()
  // foaia stă lipită de marginea de jos: cu tastatura deschisă urcă deasupra ei
  const [keys, setKeys] = useState(0)
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', (e) => setKeys(e.endCoordinates.height)), Keyboard.addListener('keyboardDidHide', () => setKeys(0))]
    return () => subs.forEach((x) => x.remove())
  }, [])
  return (
    <View style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', alignItems: 'center' }]}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }]} onPress={onClose} accessibilityLabel={tr('Închide')} />
      <View style={[st.sheet, { backgroundColor: tc.background, borderTopWidth: 1, borderColor: tc.border, maxHeight: portrait && !keys ? '75%' : '92%', paddingBottom: Math.max(bottom, keys) + 12 }]}>
        <View style={st.sheetHead}>
          <Text style={[st.title, { flex: 1, color: tc.textPrimary }]} numberOfLines={2}>
            {title}
          </Text>
          <Pressable hitSlop={14} onPress={onClose}>
            <Ionicons name="close" size={26} color={tc.textPrimary} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>{children}</ScrollView>
      </View>
    </View>
  )
}

const st = StyleSheet.create({
  title: { color: colors.text, fontSize: 19, fontWeight: '700' },
  sheet: { width: '100%', maxWidth: 620, backgroundColor: colors.bg, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 14 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
})
