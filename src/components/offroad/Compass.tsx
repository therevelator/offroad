import { memo, useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg'
import { t as tr, useLang } from '../../i18n'
import { obstacleInfo } from '../../lib/offroad'
import { angDiff, type Guidance, isGap, type LatLon, type Obstacle, toXY, type TrailPoint } from '../../lib/offroadCore'
import { Bezel, C, MAP, RIM, Rose } from './Rose'
import { useOffroadTheme } from './theme'

/** cât din lățimea busolei ocupă cercul din mijloc */
export const HOLE = MAP / C

/** Linia prin punctele din raza hărții, rărită la pasul unui pixel. */
function linePath(pts: readonly LatLon[], pos: LatLon, k: number, cut?: (i: number) => boolean): string {
  let d = ''
  let px = 0
  let py = 0
  let pen = false
  let prevIn = false
  let skipped: [number, number] | null = null
  for (let i = 0; i < pts.length; i++) {
    const [e, n] = toXY(pts[i], pos)
    const x = C + e * k
    const y = C - n * k
    const inside = Math.hypot(x - C, y - C) < MAP * 1.3
    if (cut?.(i)) {
      pen = false
      skipped = null
    }
    // și primul punct de dinafară, ca linia să ajungă la marginea cercului
    if (inside || prevIn) {
      if (!pen && inside && skipped) d += `M${skipped[0].toFixed(1)},${skipped[1].toFixed(1)}L${x.toFixed(1)},${y.toFixed(1)}`
      else if (!pen) d += `M${x.toFixed(1)},${y.toFixed(1)}`
      else if (Math.hypot(x - px, y - py) >= 2 || i === pts.length - 1 || !inside) d += `L${x.toFixed(1)},${y.toFixed(1)}`
      else continue
      px = x
      py = y
      pen = inside
    }
    prevIn = inside
    skipped = inside ? null : [x, y]
  }
  return d
}

const TrailMap = memo(function TrailMap({
  pos,
  pts,
  count,
  route,
  obstacles,
  meters,
}: {
  pos: LatLon | null
  pts: readonly TrailPoint[]
  /** tabloul de puncte crește pe loc: numărul lor spune că s-a schimbat */
  count: number
  route: readonly LatLon[] | null
  obstacles: readonly Obstacle[]
  meters: number
}) {
  const k = MAP / meters
  const trail = useMemo(
    () => (pos ? linePath(pts, pos, k, (i) => i > 0 && isGap(pts[i - 1], pts[i])) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos, pts, count, k],
  )
  const back = useMemo(() => (pos && route ? linePath(route, pos, k) : ''), [pos, route, k])
  const c = useOffroadTheme()
  if (!pos) return null
  const at = (p: LatLon): [number, number] => {
    const [e, n] = toXY(p, pos)
    return [C + e * k, C - n * k]
  }
  const start = pts.length ? at(pts[0]) : null
  return (
    <G clipPath="url(#map)">
      {trail ? <Path d={trail} stroke={c.trail} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={route ? 0.45 : 1} /> : null}
      {back ? <Path d={back} stroke={c.way} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
      {start ? <Circle cx={start[0]} cy={start[1]} r={8} fill={c.ok} stroke="#fff" strokeWidth={2.5} /> : null}
      {obstacles.map((o) => {
        const [x, y] = at(o)
        if (Math.hypot(x - C, y - C) > MAP + 12) return null
        return <Path key={o.id} d={`M${x},${y - 12}L${x + 11},${y + 8}L${x - 11},${y + 8}Z`} fill={obstacleInfo(o.kind).color} stroke="#fff" strokeWidth={2} strokeLinejoin="round" />
      })}
    </G>
  )
})

/**
 * Busola mare: cadranul se rotește, sus e mereu direcția mașinii. În mijloc, văzute de sus, la
 * aceeași rotire: traseul, drumul de întoarcere și obstacolele, fără internet. Cu `hole`, mijlocul e
 * gol și prin el se vede camera; săgeata de întoarcere rămâne pe inel.
 */
export const Compass = memo(function Compass({
  size,
  heading,
  pos,
  pts,
  route,
  guidance,
  obstacles,
  meters,
  hole = false,
}: {
  size: number
  heading: number | null
  pos: LatLon | null
  pts: readonly TrailPoint[]
  route: readonly LatLon[] | null
  guidance: Guidance | null
  obstacles: readonly Obstacle[]
  meters: number
  /** mijlocul gol: imaginea camerei vine de dedesubt */
  hole?: boolean
}) {
  useLang()
  const c = useOffroadTheme()
  // unghiul nu se întoarce la 0 după 360, altfel la nord cadranul ar face o tură întreagă
  const turn = useRef(new Animated.Value(-(heading ?? 0))).current
  const shown = useRef(heading ?? 0)
  useEffect(() => {
    if (heading == null) return
    shown.current += angDiff(shown.current, heading)
    const a = Animated.timing(turn, { toValue: -shown.current, duration: 220, easing: Easing.linear, useNativeDriver: true })
    a.start()
    return () => a.stop()
  }, [heading, turn])
  const rotate = turn.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] })
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: heading == null ? 0.45 : 1, transform: [{ rotate }] }]}>
        <Svg width={size} height={size} viewBox="0 0 400 400">
          <Defs>
            <ClipPath id="map">
              <Circle cx={C} cy={C} r={MAP} />
            </ClipPath>
          </Defs>
          <Rose theme={c.id} hole={hole} letters={[tr('N'), tr('E'), tr('S'), tr('V')].join(' ')} />
          {!hole && <TrailMap pos={pos} pts={pts} count={pts.length} route={route} obstacles={obstacles} meters={meters} />}
          {guidance ? (
            <G transform={`rotate(${guidance.bearing} ${C} ${C})`}>
              <Path d={`M${C},${C - RIM + 2}L${C + 25},${C - MAP + 14}L${C},${C - MAP - 1}L${C - 25},${C - MAP + 14}Z`} fill={guidance.offRoute ? c.warn : c.way} stroke={c.ring.disc} strokeWidth={3} strokeLinejoin="round" />
            </G>
          ) : null}
        </Svg>
      </Animated.View>
      <Svg width={size} height={size} viewBox="0 0 400 400" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Bezel theme={c.id} />
        {!hole && <Path d={`M${C},${C - 17}L${C + 12},${C + 14}L${C},${C + 7}L${C - 12},${C + 14}Z`} fill={c.ring.pointer} stroke={c.ring.pointerEdge} strokeWidth={2.5} strokeLinejoin="round" />}
      </Svg>
    </View>
  )
})
