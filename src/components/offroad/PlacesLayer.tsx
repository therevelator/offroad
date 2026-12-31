import { GeoJSONSource, type GeoJSONSourceRef, Images, Layer, type PressEventWithFeatures } from '@maplibre/maplibre-react-native'
import { memo, useMemo, useRef } from 'react'
import type { NativeSyntheticEvent } from 'react-native'
import type { LatLon } from '../../lib/map/geo'
import { FONT, type MapTheme, PALETTES } from '../../lib/map/style'
import { useSavedPlaces } from '../../lib/places'
import { mapLabel, pickThumbs, THUMB_ZOOM } from '../../lib/placesCore'
import { clusterInk } from './placeInk'

/** cât de aproape pot sta două miniaturi până se strâng într-un grup, puncte */
const NEAR = 54
/** harta merge până la 19: pe toate zoomurile, miniaturile care s-ar acoperi rămân grup */
const LAST_CLUSTER = 18
/** miniatura are 128 px și se desenează la 3 px pe punct; rama din sprite are gaura cât ea */
const SCALE = 3
/** cât urcă miniatura ca să cadă în gaura ramei: piciorul și marginea de jos, puncte */
const LIFT = 14 + (48 - 128 / SCALE) / 2

/**
 * Locurile salvate, desenate de motorul hărții, nu ca vederi React: se mișcă odată cu harta și în 3D stau înfipte
 * în pământ. Departe se strâng în grupuri; de aproape, cele cu poză își arată miniatura.
 */
export const PlacesLayer = memo(function PlacesLayer({
  theme,
  compact,
  center,
  loads,
  onPlaces,
  onZoom,
}: {
  theme: MapTheme
  /** harta mică: doar semne, fără miniaturi și fără apăsat */
  compact: boolean
  /** mijlocul hărții: de acolo se aleg miniaturile, când sunt prea multe */
  center: LatLon | null
  /** a câta oară s-a încărcat stilul: imaginile puse din afară se pierd odată cu stilul vechi */
  loads: number
  /** locurile de sub deget; mai multe când stau unul peste altul */
  onPlaces?: (ids: string[]) => void
  onZoom?: (at: LatLon, zoom: number) => void
}) {
  const places = useSavedPlaces()
  const source = useRef<GeoJSONSourceRef>(null)
  const shown = useMemo(() => (compact ? [] : pickThumbs(places, center)), [places, center, compact])
  // aceleași miniaturi = același obiect: altfel motorul le-ar încărca iar la fiecare mutare a hărții
  const key = shown.map((p) => p.id).join()
  const images = useMemo(
    () => Object.fromEntries(shown.map((p) => [`thumb-${p.id}`, { source: { uri: p.thumbUri!, scale: SCALE } }])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  const data = useMemo<GeoJSON.FeatureCollection>(() => {
    const pics = new Set(key.split(','))
    return {
      type: 'FeatureCollection',
      features: places.map((p) => ({
        type: 'Feature',
        properties: { id: p.id, label: mapLabel(p.note), ...(pics.has(p.id) && { img: `thumb-${p.id}` }) },
        geometry: { type: 'Point', coordinates: [p.longitude, p.latitude] },
      })),
    }
  }, [places, key])

  if (!places.length) return null
  const press = async (e: NativeSyntheticEvent<PressEventWithFeatures>) => {
    // harta de dedesubt nu mai are ce face cu apăsarea
    e.stopPropagation()
    const f = e.nativeEvent.features.find((x) => x.properties?.point_count) ?? e.nativeEvent.features[0]
    if (!f?.properties) return
    if (!f.properties.point_count) return onPlaces?.([String(f.properties.id)])
    try {
      const id = Number(f.properties.cluster_id)
      const zoom = await source.current!.getClusterExpansionZoom(id)
      const [lon, lat] = (f.geometry as GeoJSON.Point).coordinates
      if (zoom <= LAST_CLUSTER) return onZoom?.({ lat, lon }, zoom + 0.3)
      // sunt în același loc: se deschid împreună, unul după altul
      const all = await source.current!.getClusterLeaves(id, 100, 0)
      onPlaces?.(all.map((x) => String(x.properties?.id)))
    } catch (err) {
      console.warn('Grupul de locuri', err)
    }
  }
  const p = PALETTES[theme]
  const ink = clusterInk(theme)
  /** semnele stau drepte pe ecran și în 3D, cu vârful în locul lor */
  const upright = { 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport' } as const
  const named = { 'text-field': ['step', ['zoom'], '', 14.5, ['get', 'label']], 'text-font': [FONT], 'text-size': 12.5, 'text-anchor': 'top', 'text-offset': [0, 0.3], 'text-optional': true, 'text-max-width': 9 } as object
  const namedInk = { 'text-color': p.text, 'text-halo-color': p.halo, 'text-halo-width': 1.8 }
  return (
    <>
      {shown.length > 0 && <Images key={`img-${loads}`} images={images} />}
      <GeoJSONSource id="places" ref={source} data={data} cluster clusterRadius={compact ? 26 : NEAR} clusterMaxZoom={LAST_CLUSTER} maxzoom={LAST_CLUSTER + 1} onPress={compact || !onPlaces ? undefined : (e) => void press(e)}>
        <Layer id="places-group" type="circle" filter={['has', 'point_count']} paint={{ 'circle-radius': compact ? 10 : ['step', ['get', 'point_count'], 17, 10, 20, 100, 24], 'circle-color': ink.fill, 'circle-stroke-color': ink.edge, 'circle-stroke-width': 2.5 }} />
        <Layer id="places-count" type="symbol" filter={['has', 'point_count']} layout={{ 'text-field': ['get', 'point_count_abbreviated'], 'text-font': [FONT], 'text-size': compact ? 11 : 15, 'text-allow-overlap': true, 'text-ignore-placement': true }} paint={{ 'text-color': ink.text }} />
        <Layer id="places-pin" type="symbol" filter={['all', ['!', ['has', 'point_count']], ['!', ['has', 'img']]]} layout={{ ...upright, 'icon-image': `place-${theme}`, 'icon-size': compact ? 0.6 : 1, ...(compact ? {} : named) }} paint={namedInk} />
        {/* de departe, și cele cu poză sunt doar un semn */}
        <Layer id="places-pin-far" type="symbol" maxzoom={THUMB_ZOOM} filter={['all', ['!', ['has', 'point_count']], ['has', 'img']]} layout={{ ...upright, 'icon-image': `place-${theme}` }} />
        <Layer id="places-photo" type="symbol" minzoom={THUMB_ZOOM} filter={['all', ['!', ['has', 'point_count']], ['has', 'img']]} layout={{ ...upright, 'icon-image': ['get', 'img'], 'icon-offset': [0, -LIFT] }} />
        <Layer id="places-frame" type="symbol" minzoom={THUMB_ZOOM} filter={['all', ['!', ['has', 'point_count']], ['has', 'img']]} layout={{ ...upright, 'icon-image': `photo-${theme}`, ...named }} paint={namedInk} />
      </GeoJSONSource>
    </>
  )
})
