import { useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import type { FeatureCollection, LineString } from 'geojson'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import { MOCK_ROUTES } from '../data/mockData'

interface RouteMapProps {
  selectedRouteId?: string
  selectedOnly?: boolean
  className?: string
}

const mapStyle =
  import.meta.env.VITE_MAP_STYLE_URL ||
  'https://demotiles.maplibre.org/style.json'

function MapFallback() {
  return (
    <div className="map-fallback" aria-label="Illustrated demo map">
      <svg viewBox="0 0 900 600" role="img" aria-label="Demo route map">
        <defs>
          <pattern id="map-grid" width="70" height="70" patternUnits="userSpaceOnUse">
            <path d="M70 0H0V70" fill="none" stroke="#d7e5df" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="900" height="600" fill="#eaf2ed" />
        <rect width="900" height="600" fill="url(#map-grid)" />
        <path d="M-20 435C150 375 140 270 310 295S490 440 650 355 790 225 930 255" className="map-river" />
        <path d="M60 100L220 180 350 115 520 215 690 125 850 200M70 500L220 380 360 460 520 340 710 420 850 330" className="map-road map-road-major" />
        <path d="M80 240L200 310 330 225 470 305 600 250 760 315M240 30L285 160 270 280 350 390 330 580M650 20L610 145 670 270 630 395 700 560" className="map-road" />
        <path d="M120 405C255 348 305 270 430 280S590 360 755 245" className="fallback-route route-blue" />
        <path d="M120 405C210 470 310 485 405 430S570 380 755 245" className="fallback-route route-green" />
        <path d="M120 405C265 390 360 335 480 340S640 300 755 245" className="fallback-route route-amber" />
        <circle cx="120" cy="405" r="13" className="fallback-start" />
        <circle cx="755" cy="245" r="13" className="fallback-end" />
        <text x="92" y="445">Jubilee Hills</text>
        <text x="720" y="222">HITEC City</text>
        <text x="433" y="180" className="map-place">Madhapur</text>
        <text x="590" y="490" className="map-place">Gachibowli</text>
        <text x="242" y="128" className="map-place">Banjara Hills</text>
      </svg>
      <span className="map-fallback-note">
        Map preview · Demo routes
      </span>
    </div>
  )
}

export function RouteMap({
  selectedRouteId,
  selectedOnly = false,
  className = '',
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [mapUnavailable, setMapUnavailable] = useState(false)

  const routes = useMemo(
    () =>
      selectedOnly
        ? MOCK_ROUTES.filter((route) => route.id === selectedRouteId)
        : MOCK_ROUTES,
    [selectedOnly, selectedRouteId],
  )

  const routeData = useMemo<FeatureCollection<LineString>>(
    () => ({
      type: 'FeatureCollection',
      features: routes.map((route) => ({
        type: 'Feature',
        properties: { id: route.id, color: route.color },
        geometry: { type: 'LineString', coordinates: route.coordinates },
      })),
    }),
    [routes],
  )

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: mapStyle,
      center: [78.445, 17.422],
      zoom: 12.8,
      attributionControl: false,
      cooperativeGestures: true,
    })
    mapRef.current = map
    map.addControl(new maplibregl.AttributionControl({ compact: true }))

    const loadTimer = window.setTimeout(() => {
      if (!map.isStyleLoaded()) setMapUnavailable(true)
    }, 9000)

    map.on('load', () => {
      window.clearTimeout(loadTimer)
      map.addSource('clearroute-routes', { type: 'geojson', data: routeData })
      map.addLayer({
        id: 'clearroute-routes-casing',
        type: 'line',
        source: 'clearroute-routes',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': [
            'case',
            ['==', ['get', 'id'], selectedRouteId ?? ''],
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
            ['==', ['get', 'id'], selectedRouteId ?? ''],
            7,
            4,
          ],
          'line-opacity': [
            'case',
            ['==', ['get', 'id'], selectedRouteId ?? ''],
            1,
            0.72,
          ],
        },
      })

      const start = document.createElement('span')
      start.className = 'map-point map-point-start'
      start.textContent = 'A'
      new maplibregl.Marker({ element: start, anchor: 'center' })
        .setLngLat(MOCK_ROUTES[0].coordinates[0])
        .addTo(map)

      const end = document.createElement('span')
      end.className = 'map-point map-point-end'
      end.textContent = 'B'
      new maplibregl.Marker({ element: end, anchor: 'center' })
        .setLngLat(MOCK_ROUTES[0].coordinates.at(-1)!)
        .addTo(map)
      setMapReady(true)
    })

    map.on('error', () => {
      if (!map.isStyleLoaded()) setMapUnavailable(true)
    })

    return () => {
      window.clearTimeout(loadTimer)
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
        ['==', ['get', 'id'], selectedRouteId ?? ''],
        7,
        4,
      ])
      map.setPaintProperty('clearroute-routes-line', 'line-opacity', [
        'case',
        ['==', ['get', 'id'], selectedRouteId ?? ''],
        1,
        0.72,
      ])
      map.setPaintProperty('clearroute-routes-casing', 'line-width', [
        'case',
        ['==', ['get', 'id'], selectedRouteId ?? ''],
        12,
        8,
      ])
    }
  }, [mapReady, routeData, selectedRouteId])

  return (
    <div className={`route-map ${className}`}>
      <div ref={containerRef} className="map-canvas" />
      {mapUnavailable && <MapFallback />}
      <div className="map-controls">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => mapRef.current?.zoomIn()}
        >
          <Plus size={17} />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => mapRef.current?.zoomOut()}
        >
          <Minus size={17} />
        </button>
        <span className="control-divider" />
        <button
          type="button"
          aria-label="Recenter map"
          onClick={() => mapRef.current?.flyTo({ center: [78.445, 17.422], zoom: 12.8 })}
        >
          <LocateFixed size={17} />
        </button>
      </div>
      <div className="map-legend" aria-label="Route legend">
        {MOCK_ROUTES.map((route) => (
          <span key={route.id}>
            <i style={{ backgroundColor: route.color }} />
            {route.name}
          </span>
        ))}
      </div>
      <span className="map-data-label">Illustrative map · Demo data</span>
    </div>
  )
}
