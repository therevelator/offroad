import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useStartupCheck } from '../hooks/useStartupCheck'
import { Text } from './scaled'

/** Ce poate strica filmarea de azi (spațiu, baterie, permisiuni), o dată la pornire; o apăsare îl închide. */
export function StartupNotes() {
  const insets = useSafeAreaInsets()
  const [lines, close] = useStartupCheck()
  if (!lines.length) return null
  return (
    <Pressable onPress={close} style={[styles.card, { top: insets.top + 56, left: insets.left + 12, right: insets.right + 12 }]}>
      <View style={styles.box}>
        {lines.map((l) => (
          <Text key={l} style={styles.text}>
            {l}
          </Text>
        ))}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { position: 'absolute', alignItems: 'center' },
  box: { maxWidth: 560, gap: 8, padding: 14, borderRadius: 14, backgroundColor: 'rgba(28,30,34,0.96)', borderWidth: 1, borderColor: '#ff9f0a' },
  text: { color: '#fff', fontSize: 14, lineHeight: 20 },
})
