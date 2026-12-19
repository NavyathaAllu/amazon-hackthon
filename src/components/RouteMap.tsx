import { useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl'
import type { FeatureCollection, LineString } from 'geojson'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { BackendRoute } from '../types'
import { getRouteColor, getRouteName } from '../utils/routes'

interface RouteMapProps {
  routes?: BackendRoute[]
  selectedRouteNumber?: number | null
  recommendationRouteNumber?: number | null
  className?: string
}

interface DisplayRoute {
  route: BackendRoute
  color: string
  coordinates: [number, number][]
}

const mapStyle =
  import.meta.env.VITE_MAP_STYLE_URL ||
  'https://demotiles.maplibre.org/style.json'

maplibregl.setWorkerUrl(mapLibreWorkerUrl)

function MapFallback() {
  return (
    <div className="map-fallback" role="status">
      <span className="map-fallback-note">
        The map could not be loaded. Route details remain available below.
      </span>
    </div>
  )
}

function decodeRoutePolyline(encoded: string): [number, number][] | null {
  const coordinates: [number, number][] = []
  let index = 0
  let latitude = 0
  let longitude = 0

  function readDelta(): number | null {
    let result = 0
    let shift = 0
    let byte = 0

    do {
      if (index >= encoded.length) return null

      const characterCode = encoded.charCodeAt(index)
      index += 1
      if (characterCode < 63 || characterCode > 126) return null

      byte = characterCode - 63
      result += (byte & 0x1f) * 2 ** shift
      shift += 5
      if (shift > 35 && byte >= 0x20) return null
    } while (byte >= 0x20)

    return result % 2 === 1 ? -Math.floor(result / 2) - 1 : result / 2
  }

  while (index < encoded.length) {
    const latitudeDelta = readDelta()
    const longitudeDelta = readDelta()
    if (latitudeDelta === null || longitudeDelta === null) return null

    latitude += latitudeDelta
    longitude += longitudeDelta
    const point: [number, number] = [longitude / 1e5, latitude / 1e5]
    if (
      point[0] < -180 ||
      point[0] > 180 ||
      point[1] < -90 ||
      point[1] > 90
    ) {
      return null
    }
    coordinates.push(point)
  }

  return coordinates.length > 0 ? coordinates : null
}

function focusMap(map: MapLibreMap, routes: DisplayRoute[]) {
  const coordinates = routes.flatMap((route) => route.coordinates)
  if (coordinates.length === 0) return

  if (coordinates.length === 1) {
    map.flyTo({ center: coordinates[0], zoom: 13 })
    return
  }

  const bounds = new maplibregl.LngLatBounds()
  coordinates.forEach((coordinate) => bounds.extend(coordinate))
  map.fitBounds(bounds, { padding: 56, maxZoom: 14, duration: 500 })
}

export function RouteMap({
  routes = [],
  selectedRouteNumber = null,
  recommendationRouteNumber = null,
  className = '',
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markersRef = useRef<Marker[]>([])
  const [mapReady, setMapReady] = useState(false)
  const [mapUnavailable, setMapUnavailable] = useState(false)

  const displayRoutes = useMemo<DisplayRoute[]>(
    () =>
      routes.map((route) => ({
        route,
        color: getRouteColor(route.routeNumber),
        coordinates:
          (route.encodedPolyline
            ? decodeRoutePolyline(route.encodedPolyline)
            : null) ??
          route.sampledCoordinates.map(
            ({ latitude, longitude }) => [longitude, latitude],
          ),
      })),
    [routes],
  )

  const routeData = useMemo<FeatureCollection<LineString>>(
    () => ({
      type: 'FeatureCollection',
      features: displayRoutes
        .filter((route) => route.coordinates.length >= 2)
        .map(({ route, color, coordinates }) => ({
          type: 'Feature',
          properties: { routeNumber: route.routeNumber, color },
          geometry: { type: 'LineString', coordinates },
        })),
    }),
    [displayRoutes],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return

    let map: MapLibreMap
    try {
      map = new maplibregl.Map({
        container,
        style: mapStyle,
        center: [0, 0],
        zoom: 1.5,
        attributionControl: false,
        cooperativeGestures: true,
      })
    } catch (error) {
      console.error('MapLibre could not initialize the map.', error)
      requestAnimationFrame(() => setMapUnavailable(true))
      return
    }

    mapRef.current = map
    map.addControl(new maplibregl.AttributionControl({ compact: true }))
    let didLoad = false
    const resizeObserver = new ResizeObserver(() => map.resize())
    resizeObserver.observe(container)
    const visibilityObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) map.resize()
    })
    visibilityObserver.observe(container)

    map.once('load', () => {
      didLoad = true
      setMapUnavailable(false)
      map.addSource('clearroute-routes', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'clearroute-routes-casing',
        type: 'line',
        source: 'clearroute-routes',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': [
            'case',
            ['==', ['get', 'routeNumber'], -1],
            12,
            8,
          ],
          'line-opacity': 0.94,
        },
      })
      map.addLayer({
        id: 'clearroute-routes-line',
        type: 'line',
        source: 'clearroute-routes',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': [
            'case',
            ['==', ['get', 'routeNumber'], -1],
            7,
            4,
          ],
          'line-opacity': [
            'case',
            ['==', ['get', 'routeNumber'], -1],
            1,
            0.72,
          ],
        },
      })
      setMapReady(true)
    })

    map.on('error', (event) => {
      console.error('MapLibre reported a map error.', event.error)
      if (!didLoad && !('sourceId' in event)) setMapUnavailable(true)
    })

    return () => {
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    const source = map.getSource('clearroute-routes')
    if (source) (source as GeoJSONSource).setData(routeData)

    if (map.getLayer('clearroute-routes-line')) {
      map.setPaintProperty('clearroute-routes-line', 'line-width', [
        'case',
        ['==', ['get', 'routeNumber'], selectedRouteNumber ?? -1],
        7,
        4,
      ])
      map.setPaintProperty('clearroute-routes-line', 'line-opacity', [
        'case',
        ['==', ['get', 'routeNumber'], selectedRouteNumber ?? -1],
        1,
        0.72,
      ])
      map.setPaintProperty('clearroute-routes-casing', 'line-width', [
        'case',
        ['==', ['get', 'routeNumber'], selectedRouteNumber ?? -1],
        12,
        8,
      ])
    }

    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current = []

    const markerRoute =
      displayRoutes.find((route) => route.route.routeNumber === selectedRouteNumber) ??
      displayRoutes[0]
    if (markerRoute && markerRoute.coordinates.length > 0) {
      const start = document.createElement('span')
      start.className = 'map-point map-point-start'
      start.textContent = 'A'
      markersRef.current.push(
        new maplibregl.Marker({ element: start, anchor: 'center' })
          .setLngLat(markerRoute.coordinates[0])
          .addTo(map),
      )

      const end = document.createElement('span')
      end.className = 'map-point map-point-end'
      end.textContent = 'B'
      markersRef.current.push(
        new maplibregl.Marker({ element: end, anchor: 'center' })
          .setLngLat(markerRoute.coordinates[markerRoute.coordinates.length - 1])
          .addTo(map),
      )
    }

    focusMap(map, displayRoutes)
  }, [displayRoutes, mapReady, routeData, selectedRouteNumber])

  return (
    <div className={`route-map ${className}`}>
      <div ref={containerRef} className="map-canvas" />
      {!mapReady && !mapUnavailable && (
        <div className="map-loading" role="status">Loading map...</div>
      )}
      {mapUnavailable && <MapFallback />}
      <div className="map-controls">
        <button type="button" aria-label="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
          <Plus size={17} />
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
          <Minus size={17} />
        </button>
        <span className="control-divider" />
        <button
          type="button"
          aria-label="Fit map to routes"
          onClick={() => mapRef.current && focusMap(mapRef.current, displayRoutes)}
        >
          <LocateFixed size={17} />
        </button>
      </div>
      {displayRoutes.length > 0 && (
        <div className="map-legend" aria-label="Route legend">
          {displayRoutes.map(({ route, color }, index) => (
            <span key={route.routeNumber}>
              <i style={{ backgroundColor: color }} />
              {getRouteName(route, index, recommendationRouteNumber)}
            </span>
          ))}
        </div>
      )}
      <span className="map-data-label">
        {displayRoutes.length ? 'Backend route geometry' : 'Map ready for route search'}
      </span>
    </div>
  )
}
