import * as ScreenOrientation from 'expo-screen-orientation'
import type { ModalProps } from 'react-native'
import type { ScreenSide } from './settings'

/**
 * Orientările pentru orice <Modal>. Pe iOS un Modal fără supportedOrientations e doar portret;
 * dacă aplicația e blocată în landscape (Setări → Ecran), UIKit nu
 * găsește nicio orientare comună și oprește aplicația (UIApplicationInvalidInterfaceOrientation).
 * Așa crăpa „Vezi călătoria completă”. Pe Android nu contează.
 */
export const ALL_ORIENTATIONS: ModalProps['supportedOrientations'] = [
  'portrait',
  'portrait-upside-down',
  'landscape',
  'landscape-left',
  'landscape-right',
]

/**
 * Blocarea aleasă în Setări → Ecran. Mereu o singură poziție: LANDSCAPE simplu s-ar întoarce singur pe cealaltă parte.
 * Pe iPhone masca aplicației se aplică și ferestrelor de tip <Modal>, deci nici ele nu se rotesc.
 */
const LOCKS: Record<ScreenSide, ScreenOrientation.OrientationLock> = {
  portrait: ScreenOrientation.OrientationLock.PORTRAIT_UP,
  // marginea de sus a telefonului în stânga, la fel pe Android și pe iPhone
  landscape: ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT,
  flipped: ScreenOrientation.OrientationLock.LANDSCAPE_LEFT,
}
export const lockScreen = (side: ScreenSide) => ScreenOrientation.lockAsync(LOCKS[side])
