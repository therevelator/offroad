import { Ionicons } from '@expo/vector-icons'
import { type ComponentProps, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Animated, Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { locale, t as tr, useLang, windName } from '../../i18n'
import type { LatLon } from '../../lib/map/geo'
import { fmtAlt, fmtDist } from '../../lib/offroad'
import { distM } from '../../lib/offroadCore'
import { addPlace, closeAsked, deleteSavedPlace, editPlace, sharePlacePhoto, sharePlaces, type Spot, useAskedPlace, useSavedPlaces } from '../../lib/places'
import { at, defaultNote, NOTE_MAX, type SavedPlace } from '../../lib/placesCore'
import { colors } from '../ui'
import { Sheet } from './Sheet'

type Icon = ComponentProps<typeof Ionicons>['name']

const day = (t: number) => new Date(t).toLocaleString(locale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const coords = (p: SavedPlace) => `${p.latitude.toFixed(6)}, ${p.longitude.toFixed(6)}`

/** Nota unui loc: câmpul are deja degetul în el, iar Gata de pe tastatură salvează. */
function NoteSheet({ title, first, hint, thumb, skip, portrait, bottom, onSave, onClose }: { title: string; /** ce scrie la deschidere, selectat tot */ first: string; hint?: string; thumb?: string; /** textul butonului de renunțare */ skip: string; portrait: boolean; bottom: number; /** false = nu s-a salvat, foaia rămâne */ onSave: (note: string) => boolean; onClose: () => void }) {
  const [note, setNote] = useState(first)
  const save = () => onSave(note) && onClose()
  const saveBtn = (
    <Pressable accessibilityRole="button" onPress={save} style={({ pressed }) => [st.save, !portrait && { paddingHorizontal: 24 }, pressed && { opacity: 0.6 }]}>
      <Text style={st.saveText}>{tr('Salvează')}</Text>
    </Pressable>
  )
  const skipBtn = (
    <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [st.skip, pressed && { opacity: 0.6 }]}>
      <Text style={st.skipText}>{skip}</Text>
    </Pressable>
  )
  return (
    <Sheet title={title} onClose={onClose} portrait={portrait} bottom={bottom}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        {thumb && <Image source={{ uri: thumb }} style={st.thumb} />}
        <TextInput
          autoFocus
          selectTextOnFocus
          // nu `value`: când se scrie repede, textul întors din JS ar călca literele care tocmai vin
          defaultValue={first}
          onChangeText={setNote}
          maxLength={NOTE_MAX}
          multiline
          // culcat, Android ar pune un editor alb peste tot ecranul, fără poză și fără butoane
          disableFullscreenUI
          submitBehavior="blurAndSubmit"
          returnKeyType="done"
          onSubmitEditing={save}
          placeholder={tr('Ce e aici?')}
          placeholderTextColor={colors.muted}
          accessibilityLabel={tr('Nota locului')}
          style={[st.input, !portrait && { maxHeight: 64 }]}
        />
        {/* culcat, tastatura ia jumătate din ecran: butonul stă lângă text, nu sub el */}
        {!portrait && saveBtn}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={[st.muted, { flex: 1 }]}>{hint}</Text>
        <Text style={[st.muted, note.length >= NOTE_MAX && { color: colors.orange }]}>{`${note.length}/${NOTE_MAX}`}</Text>
        {!portrait && skipBtn}
      </View>
      {portrait && (
        <View style={{ gap: 4 }}>
          {saveBtn}
          {skipBtn}
        </View>
      )}
    </Sheet>
  )
}

/** Locul de acum, fără poză. `spot` e poziția din clipa apăsării. */
export function SavePlaceSheet({ spot, ...box }: { spot: Spot; portrait: boolean; bottom: number; onClose: () => void }) {
  const hint = [spot.altitude != null && fmtAlt(spot.altitude), spot.accuracy != null && tr('precizie ±{0}', { 0: fmtDist(spot.accuracy) })].filter(Boolean).join(' · ')
  return <NoteSheet title={tr('Salvează locul')} first={defaultNote(spot.createdAt)} hint={hint} skip={tr('Renunță')} onSave={(n) => addPlace(spot, n)} {...box} />
}

/** După o poză: locul e deja salvat, aici doar îi scrii nota. */
export function PhotoPlacePrompt(box: { portrait: boolean; bottom: number }) {
  const p = useAskedPlace()
  if (!p) return null
  return <NoteSheet key={p.id} title={tr('Poza e pe hartă. Ce notezi?')} first={p.note} thumb={p.thumbUri} hint={tr('Poza și locul sunt deja salvate.')} skip={tr('Lasă așa')} onSave={(n) => editPlace(p.id, n)} onClose={closeAsked} {...box} />
}

const MAX_ZOOM = 6
/** Poza întreagă: apropiată și mutată cu degetele, dublu tap apropie sau revine. Fără poză pe disc, miniatura. */
function ZoomPhoto({ uri, thumb, onStep }: { uri: string; thumb?: string; /** tras într-o parte cât poza e întreagă */ onStep?: (d: 1 | -1) => void }) {
  const [src, setSrc] = useState<string | null>(uri)
  const view = useRef({ s: 1, x: 0, y: 0, w: 1, h: 1 }).current
  const s = useRef(new Animated.Value(1)).current
  const x = useRef(new Animated.Value(0)).current
  const y = useRef(new Animated.Value(0)).current
  const step = useRef(onStep)
  step.current = onStep
  const pan = useMemo(() => {
    let from = { s: 1, x: 0, y: 0, d: 0, cx: 0, cy: 0 }
    let fingers = 0
    let tap = 0
    const put = (soft: boolean) => {
      view.s = Math.max(1, Math.min(MAX_ZOOM, view.s))
      const mx = (view.w * (view.s - 1)) / 2
      const my = (view.h * (view.s - 1)) / 2
      view.x = Math.max(-mx, Math.min(mx, view.x))
      view.y = Math.max(-my, Math.min(my, view.y))
      for (const [v, to] of [[s, view.s], [x, view.x], [y, view.y]] as const) soft ? Animated.timing(v, { toValue: to, duration: 160, useNativeDriver: true }).start() : v.setValue(to)
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        fingers = 0
      },
      onPanResponderMove: (e, g) => {
        const t = e.nativeEvent.touches
        const [a, b] = t
        const cx = b ? (a.pageX + b.pageX) / 2 : a.pageX
        const cy = b ? (a.pageY + b.pageY) / 2 : a.pageY
        const d = b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0
        // un deget în plus sau în minus = gestul pornește de aici, fără săritură
        if (t.length !== fingers) {
          fingers = t.length
          from = { s: view.s, x: view.x, y: view.y, d, cx, cy }
          return
        }
        if (b && from.d > 0) view.s = (from.s * d) / from.d
        const k = view.s / from.s
        view.x = from.x * k + cx - from.cx
        view.y = from.y * k + cy - from.cy
        if (view.s <= 1 && fingers === 1) x.setValue(g.dx * 0.6)
        else put(false)
      },
      onPanResponderRelease: (_, g) => {
        if (view.s <= 1.02 && fingers === 1 && Math.abs(g.dx) > 60 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5 && step.current) return step.current(g.dx < 0 ? 1 : -1)
        if (Math.hypot(g.dx, g.dy) < 8 && fingers <= 1) {
          const now = Date.now()
          if (now - tap < 300) {
            view.s = view.s > 1.05 ? 1 : 2.5
            tap = 0
          } else tap = now
        }
        put(true)
      },
      onPanResponderTerminate: () => put(true),
    })
  }, [s, x, y, view])
  if (!src) return <View style={st.noPhoto}><Text style={st.muted}>{tr('Poza nu mai e pe telefon.')}</Text></View>
  return (
    <View
      style={{ flex: 1, overflow: 'hidden' }}
      accessibilityRole="image"
      accessibilityLabel={tr('Poza locului')}
      onLayout={(e) => {
        view.w = e.nativeEvent.layout.width
        view.h = e.nativeEvent.layout.height
      }}
      {...pan.panHandlers}
    >
      <Animated.Image source={{ uri: src }} resizeMode="contain" onError={() => setSrc(src === uri && thumb ? thumb : null)} style={{ flex: 1, transform: [{ translateX: x }, { translateY: y }, { scale: s }] }} />
    </View>
  )
}

/** Un loc salvat. Cu poză: poza pe tot ecranul, iar cifrele și butoanele la „Detalii”. Fără poză: direct fișa. Mai multe în același loc = unul după altul. */
export function PlaceViewer({ ids, first, pos, portrait, onCenter, onGo, onClose }: { ids: readonly string[]; /** de la care începe */ first?: string; pos: LatLon | null; portrait: boolean; onCenter: (p: SavedPlace) => void; onGo: (p: SavedPlace) => void; onClose: () => void }) {
  useLang()
  const insets = useSafeAreaInsets()
  const all = useSavedPlaces()
  const list = useMemo(() => ids.flatMap((id) => all.find((x) => x.id === id) ?? []), [ids, all])
  const [now, setNow] = useState(first ?? ids[0])
  const [editing, setEditing] = useState(false)
  const [details, setDetails] = useState(false)
  const i = Math.max(0, list.findIndex((x) => x.id === now))
  const p = list[i]
  const gone = !p
  useEffect(() => {
    if (gone) onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gone])
  if (!p) return null
  const many = list.length > 1
  const step = (d: 1 | -1) => setNow(list[(i + d + list.length) % list.length].id)
  const facts: [string, string][] = [
    [tr('Coordonate'), coords(p)],
    ...(p.altitude != null ? [[tr('Altitudine'), fmtAlt(p.altitude)] as [string, string]] : []),
    ...(p.accuracy != null ? [[tr('Precizie GPS'), `±${fmtDist(p.accuracy)}`] as [string, string]] : []),
    ...(p.heading != null ? [[tr('Direcție'), `${p.heading}° ${windName(p.heading)}`] as [string, string]] : []),
    ...(pos ? [[tr('De aici'), fmtDist(distM(pos, at(p)))] as [string, string]] : []),
  ]
  const info = (
    <View style={{ gap: 12 }}>
      <Text style={st.note} selectable>{p.note}</Text>
      <Text style={st.muted}>{day(p.createdAt)}</Text>
      <View style={{ gap: 6 }}>
        {facts.map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', gap: 12 }}>
            <Text style={[st.muted, { flex: 1 }]}>{k}</Text>
            <Text style={st.fact} selectable>{v}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Act icon="navigate" text={tr('Du-mă')} onPress={() => onGo(p)} />
        <Act icon="locate" text={tr('Pe hartă')} onPress={() => onCenter(p)} />
        <Act icon="create-outline" text={tr('Editează nota')} onPress={() => setEditing(true)} />
        <Act icon="share-outline" text="GPX" label={tr('Trimite GPX')} onPress={() => void sharePlaces([p])} />
        {p.photoUri && <Act icon="image-outline" text={tr('Trimite poza')} onPress={() => void sharePlacePhoto(p)} />}
        <Act
          icon="trash-outline"
          color={colors.red}
          text={tr('Șterge')}
          onPress={() =>
            Alert.alert(tr('Ștergi locul?'), p.photoUri ? tr('Se șterge și poza lui, inclusiv din Clipuri și din galeria telefonului.') : undefined, [
              { text: tr('Nu'), style: 'cancel' },
              { text: tr('Șterge'), style: 'destructive', onPress: () => deleteSavedPlace(p.id) },
            ])
          }
        />
      </View>
    </View>
  )
  const edit = editing && <NoteSheet title={tr('Editează nota')} first={p.note} skip={tr('Renunță')} portrait={portrait} bottom={insets.bottom} onSave={(n) => editPlace(p.id, n)} onClose={() => setEditing(false)} />
  const pager = many && (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Turn icon="chevron-back" label={tr('Locul dinainte')} onPress={() => step(-1)} />
      <Text style={st.count}>{`${i + 1}/${list.length}`}</Text>
      <Turn icon="chevron-forward" label={tr('Locul următor')} onPress={() => step(1)} />
    </View>
  )
  if (!p.photoUri)
    return (
      <>
        <Sheet title={tr('Loc salvat')} onClose={onClose} portrait={portrait} bottom={insets.bottom}>
          {pager}
          {info}
        </Sheet>
        {edit}
      </>
    )
  // poza pe tot ecranul; restul stă ascuns până la „Detalii”
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }]}>
      <ZoomPhoto key={p.id} uri={p.photoUri} thumb={p.thumbUri} onStep={many ? step : undefined} />
      <View pointerEvents="box-none" style={[st.photoTop, { paddingTop: insets.top + 10, paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }]}>
        <Turn icon="close" label={tr('Închide')} onPress={onClose} />
        {pager}
      </View>
      {details ? (
        <View style={[st.panel, portrait ? { left: 0, right: 0, bottom: 0, maxHeight: '60%' } : { top: 0, right: 0, bottom: 0, width: 330 + insets.right, paddingRight: insets.right }]}>
          <ScrollView contentContainerStyle={{ padding: 14, paddingTop: portrait ? 8 : insets.top + 8, paddingBottom: insets.bottom + 14 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Ascunde detaliile')} hitSlop={8} onPress={() => setDetails(false)} style={st.fold}>
              <Ionicons name={portrait ? 'chevron-down' : 'chevron-forward'} size={24} color={colors.muted} />
            </Pressable>
            {info}
          </ScrollView>
        </View>
      ) : (
        <View pointerEvents="box-none" style={[st.caption, { paddingBottom: insets.bottom + 12, paddingLeft: insets.left + 14, paddingRight: insets.right + 14 }]}>
          <View pointerEvents="none" style={{ flex: 1 }}>
            <Text style={st.captionText} numberOfLines={2}>{p.note}</Text>
            <Text style={st.captionDay}>{day(p.createdAt)}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => setDetails(true)} style={({ pressed }) => [st.more, pressed && { opacity: 0.6 }]}>
            <Ionicons name="information-circle-outline" size={22} color="#fff" />
            <Text style={st.moreText}>{tr('Detalii')}</Text>
          </Pressable>
        </View>
      )}
      {edit}
    </View>
  )
}

function Turn({ icon, label, onPress }: { icon: Icon; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={({ pressed }) => [st.turn, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={24} color="#fff" />
    </Pressable>
  )
}

function Act({ icon, text, label, color = colors.text, onPress }: { icon: Icon; text: string; label?: string; color?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [st.act, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[st.actText, { color }]} numberOfLines={2}>{text}</Text>
    </Pressable>
  )
}

/** câte rânduri se desenează odată: fiecare are o poză */
const PAGE = 40
/** Lista locurilor salvate, cel mai nou primul. */
export function SavedList({ pos, onOpen }: { pos: LatLon | null; onOpen: (p: SavedPlace) => void }) {
  const places = useSavedPlaces()
  const [n, setN] = useState(PAGE)
  return (
    <>
      {!places.length && <Text style={st.muted}>{tr('Niciun loc salvat încă. O poză făcută din aplicație devine singură loc pe hartă.')}</Text>}
      {places.slice(0, n).map((p) => (
        <Pressable key={p.id} accessibilityRole="button" onPress={() => onOpen(p)} style={({ pressed }) => [st.item, pressed && { opacity: 0.6 }]}>
          {p.thumbUri ? <Image source={{ uri: p.thumbUri }} style={st.small} /> : <View style={[st.small, st.pin]}><Ionicons name="location" size={22} color={colors.text} /></View>}
          <View style={{ flex: 1 }}>
            <Text style={st.itemTitle} numberOfLines={2}>{p.note}</Text>
            <Text style={st.muted}>{[pos && fmtDist(distM(pos, at(p))), day(p.createdAt)].filter(Boolean).join(' · ')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
      ))}
      {places.length > n && (
        <Pressable accessibilityRole="button" onPress={() => setN(n + PAGE)} style={st.skip}>
          <Text style={st.skipText}>{tr('Încă {0}', { 0: places.length - n })}</Text>
        </Pressable>
      )}
      {places.length > 0 && (
        <Pressable accessibilityRole="button" onPress={() => void sharePlaces(places)} style={({ pressed }) => [st.item, { justifyContent: 'center' }, pressed && { opacity: 0.6 }]}>
          <Ionicons name="share-outline" size={20} color={colors.text} />
          <Text style={st.itemTitle}>{tr('Trimite toate locurile ca GPX ({0})', { 0: places.length })}</Text>
        </Pressable>
      )}
    </>
  )
}

const st = StyleSheet.create({
  muted: { color: colors.muted, fontSize: 13, fontWeight: '500' },
  thumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: colors.card },
  input: { flex: 1, minHeight: 52, maxHeight: 130, borderRadius: 10, backgroundColor: colors.card, color: colors.text, fontSize: 17, paddingHorizontal: 12, paddingVertical: 12, textAlignVertical: 'center' },
  save: { minHeight: 54, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  skip: { minHeight: 46, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  skipText: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoTop: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  turn: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  panel: { position: 'absolute', backgroundColor: colors.bg, borderTopLeftRadius: 16 },
  fold: { alignItems: 'center', justifyContent: 'center', minHeight: 40 },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(0,0,0,0.5)' },
  captionText: { color: '#fff', fontSize: 17, lineHeight: 22, fontWeight: '700' },
  captionDay: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '500' },
  more: { minHeight: 48, borderRadius: 24, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.55)' },
  moreText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  count: { color: '#fff', fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  note: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  fact: { color: colors.text, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  act: { flexGrow: 1, flexBasis: '30%', minHeight: 60, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 3, padding: 6 },
  actText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 10, padding: 10, minHeight: 56 },
  itemTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  small: { width: 48, height: 48, borderRadius: 8 },
  pin: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
})
