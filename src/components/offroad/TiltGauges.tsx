import { View } from 'react-native'
import { useSettings, updateSettings } from '../../lib/settings'
import type { TiltKind, TiltScreen } from '../../lib/miniPlace'
import type { TiltState } from '../../lib/offroad'
import { t as tr, useLang } from '../../i18n'
import { Floater, Measured, rectStore, type RectStore } from './MiniFloat'
import { Inclinometer, type TiltLook } from './Inclinometer'
import { tiltHeight } from './plan'

/** Ruliul și tangajul de pe ecranul principal, harta mare și camera mare: fiecare la locul lui sau unde l-a dus omul. */

const KINDS: TiltKind[] = ['roll', 'pitch']
const slots = {} as Record<TiltScreen, Record<TiltKind, RectStore>>
for (const s of ['compass', 'map', 'camera'] as const) slots[s] = { roll: rectStore(), pitch: rectStore() }

const sideOf = (portrait: boolean) => (portrait ? 'portrait' : 'landscape')

/** care dintre ele au fost mutate, pe ecranul și în orientarea asta */
export function useTiltMoved(screen: TiltScreen, portrait: boolean): Record<TiltKind, boolean> {
  const p = useSettings().offroad.tiltPos?.[screen]?.[sideOf(portrait)]
  return { roll: !!p?.roll, pitch: !!p?.pitch }
}

/** Locul implicit al unui cadran; cadranul îl desenează TiltFloats, deasupra. Mutat, nu mai ține locul. */
export function TiltSlot({ screen, kind, width, height, portrait }: { screen: TiltScreen; kind: TiltKind; width: number; height?: number; portrait: boolean }) {
  if (useTiltMoved(screen, portrait)[kind]) return null
  return <Measured store={slots[screen][kind]} pointerEvents="none" style={{ width, height: height ?? tiltHeight(width) }} />
}

/** amândouă, la marginile din stânga și din dreapta ale unui rând */
export function TiltRow({ screen, width, height, portrait, onTop }: { screen: TiltScreen; width: number; height?: number; portrait: boolean; /** unde începe rândul, în părintele lui */ onTop?: (y: number) => void }) {
  const moved = useTiltMoved(screen, portrait)
  if (moved.roll && moved.pitch) return null
  return (
    <View pointerEvents="none" onLayout={(e) => onTop?.(e.nativeEvent.layout.y)} style={{ flexDirection: 'row', justifyContent: moved.roll ? 'flex-end' : 'space-between' }}>
      {KINDS.map((k) => (
        <TiltSlot key={k} screen={screen} kind={k} width={width} height={height} portrait={portrait} />
      ))}
    </View>
  )
}

/** cât de late sunt peste harta mare și peste camera mare */
export function glassWidth(w: number, h: number): number {
  if (h < 500) return h < 380 ? 86 : Math.round(Math.min(118, h * 0.28))
  if (Math.min(w, h) >= 600) return 190
  return Math.round(h < 700 ? 100 : Math.min(150, w * 0.34))
}

export function TiltFloats({ screen, portrait, width, height, look, tilt, onPress }: { screen: TiltScreen; portrait: boolean; width: number; height?: number; look: TiltLook; tilt: TiltState | null; onPress?: () => void }) {
  useLang()
  const o = useSettings().offroad
  const side = sideOf(portrait)
  const spots = o.tiltPos?.[screen]?.[side]
  const now = tilt && !tilt.moved ? tilt : null
  const note = (v: number, plus: string, minus: string) => (Math.abs(v) < 1 ? tr('drept') : v > 0 ? plus : minus)
  return (
    <>
      {KINDS.map((k) => (
        <Floater
          key={k}
          store={slots[screen][k]}
          spot={spots?.[k]}
          size={{ w: width, h: height ?? tiltHeight(width) }}
          turn={side}
          onSpot={(at) =>
            updateSettings((x) => {
              const pos = x.offroad.tiltPos
              return { ...x, offroad: { ...x.offroad, tiltPos: { ...pos, [screen]: { ...pos?.[screen], [side]: { ...pos?.[screen]?.[side], [k]: at } } } } }
            })
          }
          onPress={onPress}
          label={k === 'roll' ? tr('Ruliu') : tr('Tangaj')}
        >
          <Inclinometer
            kind={k}
            deg={now ? now[k] : null}
            limit={k === 'roll' ? o.rollLimit : o.pitchLimit}
            label={k === 'roll' ? tr('Ruliu') : tr('Tangaj')}
            note={!now ? tr('nesetat') : k === 'roll' ? note(now.roll, tr('spre dreapta'), tr('spre stânga')) : note(now.pitch, tr('urci'), tr('cobori'))}
            width={width}
            height={height}
            look={look}
            car={o.vehicle.id}
            color={o.vehicle.color}
          />
        </Floater>
      ))}
    </>
  )
}
