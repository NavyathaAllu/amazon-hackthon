import { useEffect } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Eye,
  Flag,
  Leaf,
  Navigation2,
  Pause,
  Play,
  Route as RouteIcon,
  Wind,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../components/PageHeading'
import { RouteMap } from '../components/RouteMap'
import { DEMO_DIRECTIONS, MOCK_ROUTES } from '../data/mockData'
import { useAppContext } from '../contexts/AppContext'

export function NavigationPage() {
  const navigate = useNavigate()
  const {
    selectedRouteId,
    navigationProgress,
    setNavigationProgress,
    finishJourney,
    preferences,
  } = useAppContext()
  const route = MOCK_ROUTES.find((item) => item.id === selectedRouteId) ?? MOCK_ROUTES[0]
  const remainingKm = Math.max(0, route.distanceKm * (1 - navigationProgress / 100))
  const directionIndex = Math.min(Math.floor(navigationProgress / 26), DEMO_DIRECTIONS.length - 1)
  const etaMinutes = Math.max(1, Math.round(route.etaMinutes * (1 - navigationProgress / 100)))

  useEffect(() => {
    if (navigationProgress <= 0 || navigationProgress >= 100) return
    const timer = window.setInterval(() => {
      setNavigationProgress((current) => Math.min(current + 2, 100))
    }, 5000)
    return () => window.clearInterval(timer)
  }, [navigationProgress, setNavigationProgress])

  function endNavigation() {
    finishJourney(route.name, route.distanceKm)
    navigate('/')
  }

  function advanceDemo() {
    setNavigationProgress((current) => Math.min(current + 18, 100))
  }

  const isComplete = navigationProgress >= 100
  const alertText =
    route.aqi >= 80
      ? 'Demo alert: particulate levels may be higher near busy junctions.'
      : route.visibilityKm < 7
        ? 'Demo alert: reduced visibility may occur along this route.'
        : 'Demo advisory: conditions can change; stay aware of your surroundings.'

  return (
    <div className="page-wrap navigation-page">
      <PageHeading
        eyebrow="DEMO NAVIGATION"
        title={isComplete ? 'You’ve arrived' : 'Your journey, in view'}
        description={isComplete ? 'Nice work. This simulated trip has reached its destination.' : 'Follow a simulated route and see environmental context along the way.'}
        action={<span className="navigation-mode-pill"><span /> SIMULATION MODE</span>}
      />

      <div className="navigation-workspace">
        <section className="map-card navigation-map-card">
          <div className="map-card-top navigation-map-top">
            <span className="live-map-label"><span /> {isComplete ? 'JOURNEY COMPLETE' : 'NAVIGATION PREVIEW'}</span>
            <span className="map-neighborhood">HYDERABAD · DEMO ROUTE</span>
          </div>
          <RouteMap className="navigation-map" selectedRouteId={route.id} selectedOnly />
          <div className="navigation-map-overlay">
            <span className="turn-icon"><Navigation2 size={20} /></span>
            <div><small>NEXT INSTRUCTION</small><strong>{isComplete ? 'You have arrived' : DEMO_DIRECTIONS[directionIndex]}</strong></div>
            <span className="turn-distance">{isComplete ? <Check size={19} /> : <><strong>{Math.max(0.2, remainingKm * 0.34).toFixed(1)}</strong><small>km</small></>}</span>
          </div>
          <div className="map-caption navigation-caption">
            <span><i className="origin-dot" />{route.name}</span>
            <span className="map-caption-note">Simulated route · no turn-by-turn service</span>
          </div>
        </section>

        <aside className="navigation-side-panel">
          <div className="nav-eta-card">
            <div className="nav-eta-top"><span>ARRIVAL IN</span><span className="eta-live-dot"><i /> DEMO</span></div>
            <div className="nav-eta-time">{isComplete ? 'Arrived' : `${etaMinutes} min`}<small>{isComplete ? 'Destination reached' : `· ~${new Date(2026, 11, 19, 9, etaMinutes).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} ETA`}</small></div>
            <div className="nav-eta-details"><span><RouteIcon size={15} />{remainingKm.toFixed(1)} km left</span><span><Clock3 size={15} />{route.eta} total</span></div>
          </div>

          <div className="progress-card">
            <div className="progress-heading"><strong>Journey progress</strong><span>{Math.round(navigationProgress)}%</span></div>
            <div className="progress-track"><i style={{ width: `${navigationProgress}%` }} /></div>
            <div className="progress-stops"><span>{navigationProgress > 0 ? 'On your way' : 'Ready to start'}</span><span>HITEC City</span></div>
          </div>

          <div className="environment-alert-card">
            <div className="alert-heading"><span><AlertTriangle size={17} /></span><strong>Environmental advisory</strong></div>
            <p>{alertText}</p>
            <div className="alert-tags"><span><Wind size={13} />AQI {route.aqi} · demo</span><span><Eye size={13} />{route.visibilityKm} km vis.</span></div>
          </div>

          <div className="nav-condition-row">
            <span><Wind size={16} /><small>Air quality</small><strong>{route.rating}</strong></span>
            <span><Leaf size={16} /><small>Chosen route</small><strong>{route.name}</strong></span>
          </div>

          <div className="navigation-actions">
            {!isComplete && (
              <button
                type="button"
                className="button button-primary nav-progress-button"
                onClick={advanceDemo}
              >
                {navigationProgress > 0 ? <><Play size={16} /> Advance demo</> : <><Play size={16} /> Begin demo</>}
                <ArrowRight size={16} />
              </button>
            )}
            <button type="button" className="button button-secondary nav-end-button" onClick={endNavigation}>
              <Flag size={16} /> {isComplete ? 'Finish journey' : 'End navigation'}
            </button>
          </div>
          {preferences.alertsEnabled && <div className="nav-demo-note"><Pause size={13} />Progress also advances automatically every few seconds for the demo.</div>}
          <button type="button" className="text-button nav-back-link" onClick={() => navigate('/routes')}><ArrowLeft size={15} /> Return to route options <ChevronRight size={14} /></button>
        </aside>
      </div>
      <div className="navigation-disclaimer"><AlertTriangle size={14} /><span>Simulation only. This prototype does not provide turn-by-turn directions, live traffic, or live environmental alerts.</span></div>
    </div>
  )
}
