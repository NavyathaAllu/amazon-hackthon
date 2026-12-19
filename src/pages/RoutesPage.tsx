import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  CloudSun,
  Eye,
  Leaf,
  MapPin,
  Navigation,
  Wind,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../components/PageHeading'
import { RouteMap } from '../components/RouteMap'
import { MOCK_ROUTES } from '../data/mockData'
import { useAppContext } from '../contexts/AppContext'
import type { RouteOption } from '../types'

function RiskPill({ route }: { route: RouteOption }) {
  const kind = route.aqi <= 60 ? 'risk-low' : route.aqi <= 75 ? 'risk-medium' : 'risk-high'
  return <span className={`risk-pill ${kind}`}><i />{route.rating}</span>
}

export function RoutesPage() {
  const navigate = useNavigate()
  const { draft, selectedRouteId, setSelectedRouteId, setNavigationProgress } = useAppContext()
  const selectedRoute = MOCK_ROUTES.find((route) => route.id === selectedRouteId) ?? MOCK_ROUTES[0]

  function startNavigation() {
    setNavigationProgress(8)
    navigate('/navigation')
  }

  return (
    <div className="page-wrap routes-page">
      <PageHeading
        eyebrow="YOUR ROUTE OPTIONS"
        title="Choose your way there"
        description="Three ways to make the same journey. Pick what matters most today."
        action={<span className="route-count"><span>03</span> ROUTES FOUND</span>}
      />

      <div className="journey-strip">
        <span className="journey-stop"><i className="journey-dot start" /><span><small>FROM</small><strong>{draft.origin || 'Jubilee Hills, Hyderabad'}</strong></span></span>
        <div className="journey-dash"><i /><i /><i /><i /></div>
        <span className="journey-stop"><i className="journey-dot end" /><span><small>TO</small><strong>{draft.destination || 'HITEC City, Hyderabad'}</strong></span></span>
        <span className="journey-date"><Clock3 size={15} /> Departing {draft.departure ? new Date(draft.departure).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'now'} · {draft.vehicle}</span>
      </div>

      <section className="map-card route-map-card">
        <div className="map-card-top route-map-top">
          <span className="live-map-label"><span /> THREE ROUTES, ONE MAP</span>
          <span className="map-neighborhood">SELECT A ROUTE TO EXPLORE</span>
        </div>
        <RouteMap selectedRouteId={selectedRouteId} />
      </section>

      <div className="route-section-title">
        <div><h2>Compare your routes</h2><p>Environmental figures are illustrative demo estimates, not live readings.</p></div>
        <span className="selection-summary"><i style={{ backgroundColor: selectedRoute.color }} />Selected: {selectedRoute.name}</span>
      </div>

      <div className="route-card-grid">
        {MOCK_ROUTES.map((route, index) => {
          const isSelected = selectedRoute.id === route.id
          return (
            <article key={route.id} className={`route-card${isSelected ? ' route-card-selected' : ''}`} style={{ '--route-color': route.color } as React.CSSProperties}>
              <div className="route-card-top">
                <div className="route-name-group">
                  <span className="route-number" style={{ backgroundColor: route.color }}>{String(index + 1).padStart(2, '0')}</span>
                  <div><span className="route-tag">{route.tag}</span><h3>{route.name}</h3></div>
                </div>
                {isSelected && <span className="selected-mark"><Check size={13} /> SELECTED</span>}
              </div>
              <div className="route-primary-stats">
                <div><strong>{route.eta}</strong><small>estimated time</small></div>
                <span />
                <div><strong>{route.distanceKm} <small>km</small></strong><small>distance</small></div>
              </div>
              <RiskPill route={route} />
              <div className="route-metrics">
                <span><Wind size={15} /><strong>AQI {route.aqi}</strong></span>
                <span><Eye size={15} /><strong>{route.visibilityKm} km</strong></span>
                <span><CloudSun size={15} /><strong>{route.weather}</strong></span>
              </div>
              <p className="route-description">{route.description}</p>
              <div className="route-card-actions">
                <button
                  type="button"
                  className={`button ${isSelected ? 'button-primary' : 'button-secondary'}`}
                  onClick={() => setSelectedRouteId(route.id)}
                >
                  {isSelected ? <><Check size={16} /> Route selected</> : <>Select route <ChevronRight size={16} /></>}
                </button>
                <button type="button" className="text-button" onClick={() => { setSelectedRouteId(route.id); navigate('/analysis') }}>
                  View analysis <ArrowRight size={15} />
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <section className="selected-route-banner">
        <div className="selected-banner-icon"><Leaf size={19} /></div>
        <div className="selected-banner-copy">
          <span>YOUR CURRENT PICK</span>
          <strong>{selectedRoute.name}<small> · {selectedRoute.eta} · {selectedRoute.distanceKm} km</small></strong>
        </div>
        <RiskPill route={selectedRoute} />
        <button type="button" className="button button-primary" onClick={startNavigation}>
          <Navigation size={16} /> Start navigation
        </button>
      </section>
      <button type="button" className="back-to-plan text-button" onClick={() => navigate('/')}>
        <MapPin size={15} /> Edit journey details
      </button>
    </div>
  )
}
