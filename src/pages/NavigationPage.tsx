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
import { useAppContext } from '../contexts/AppContext'
import {
  averageMetric,
  formatDuration,
  formatMeasurement,
  getAverageAqi,
  getDurationSeconds,
  getRouteName,
} from '../utils/routes'

export function NavigationPage() {
  const navigate = useNavigate()
  const {
    draft,
    routes,
    recommendation,
    selectedRouteNumber,
    navigationProgress,
    setNavigationProgress,
    setSelectedRouteNumber,
    finishJourney,
    preferences,
  } = useAppContext()
  const route = routes.find((item) => item.routeNumber === selectedRouteNumber)

  useEffect(() => {
    if (navigationProgress <= 0 || navigationProgress >= 100) return
    const timer = window.setInterval(() => {
      setNavigationProgress((current) => Math.min(current + 2, 100))
    }, 5000)
    return () => window.clearInterval(timer)
  }, [navigationProgress, setNavigationProgress])

  if (!route) {
    return (
      <div className="page-wrap navigation-page">
        <PageHeading
          eyebrow="ROUTE PREVIEW"
          title="Your journey, in view"
          description="Select a route after comparing a journey to preview its geometry and estimates."
        />
        <section className="panel route-empty-state" role="status">
          <h2>No route selected</h2>
          <p>Turn-by-turn navigation and live location tracking are not provided by the current backend.</p>
          <button type="button" className="button button-primary" onClick={() => navigate('/')}>
            Plan a journey
          </button>
        </section>
      </div>
    )
  }

  const selectedRoute = route
  const routeIndex = routes.indexOf(selectedRoute)
  const routeName = getRouteName(selectedRoute, routeIndex, recommendation?.routeNumber ?? null)
  const totalSeconds = getDurationSeconds(selectedRoute.duration)
  const remainingKm = Math.max(0, selectedRoute.distanceKilometers * (1 - navigationProgress / 100))
  const remainingDuration =
    totalSeconds === null
      ? 'Unavailable'
      : formatDuration(`${Math.round(totalSeconds * (1 - navigationProgress / 100))}s`)
  const averageAqi = getAverageAqi(selectedRoute.sampledCoordinates)
  const averageVisibility = averageMetric(
    selectedRoute.sampledCoordinates,
    (sample) => sample.weather?.visibilityMeters,
  )
  const averagePm25 = averageMetric(
    selectedRoute.sampledCoordinates,
    (sample) => sample.airQuality?.pm25MicrogramsPerCubicMeter,
  )
  const isComplete = navigationProgress >= 100
  const alertText =
    averageAqi.value === null
      ? 'Air-quality readings are unavailable for this route. No environmental alert can be calculated.'
      : `Average sampled ${averageAqi.label} is ${Math.round(averageAqi.value)}. This route preview does not provide live alerts.`

  function endNavigation() {
    finishJourney(routeName, selectedRoute.distanceKilometers)
    navigate('/')
  }

  function advanceDemo() {
    setNavigationProgress((current) => Math.min(current + 18, 100))
  }

  return (
    <div className="page-wrap navigation-page">
      <PageHeading
        eyebrow="ROUTE PREVIEW"
        title={isComplete ? 'Preview complete' : 'Your journey, in view'}
        description="Review the selected backend route. Progress controls are simulated."
        action={<span className="navigation-mode-pill"><span /> SIMULATION MODE</span>}
      />

      <div className="navigation-workspace">
        <section className="map-card navigation-map-card">
          <div className="map-card-top navigation-map-top">
            <span className="live-map-label"><span /> {isComplete ? 'PREVIEW COMPLETE' : 'ROUTE PREVIEW'}</span>
            <span className="map-neighborhood">BACKEND ROUTE {selectedRoute.routeNumber}</span>
          </div>
          <RouteMap
            className="navigation-map"
            routes={[selectedRoute]}
            selectedRouteNumber={selectedRoute.routeNumber}
            recommendationRouteNumber={recommendation?.routeNumber ?? null}
          />
          <div className="navigation-map-overlay">
            <span className="turn-icon"><Navigation2 size={20} /></span>
            <div>
              <small>NAVIGATION AVAILABILITY</small>
              <strong>{isComplete ? 'Route preview ended' : 'Turn-by-turn directions unavailable'}</strong>
            </div>
            <span className="turn-distance">
              {isComplete
                ? <Check size={19} />
                : <><strong>{formatMeasurement(remainingKm, 1)}</strong><small>km</small></>}
            </span>
          </div>
          <div className="map-caption navigation-caption">
            <span><i className="origin-dot" />{routeName}</span>
            <span className="map-caption-note">Map geometry from backend route samples</span>
          </div>
        </section>

        <aside className="navigation-side-panel">
          <div className="nav-eta-card">
            <div className="nav-eta-top"><span>ESTIMATED REMAINING</span><span className="eta-live-dot"><i /> ROUTE DATA</span></div>
            <div className="nav-eta-time">{isComplete ? 'Preview ended' : remainingDuration}</div>
            <div className="nav-eta-details">
              <span><RouteIcon size={15} />{formatMeasurement(remainingKm, 1)} km left</span>
              <span><Clock3 size={15} />{formatDuration(selectedRoute.duration)} total</span>
            </div>
          </div>

          <div className="progress-card">
            <div className="progress-heading"><strong>Demo preview progress</strong><span>{Math.round(navigationProgress)}%</span></div>
            <div className="progress-track"><i style={{ width: `${navigationProgress}%` }} /></div>
            <div className="progress-stops"><span>{draft.origin || 'Origin'}</span><span>{draft.destination || 'Destination'}</span></div>
          </div>

          <div className="environment-alert-card">
            <div className="alert-heading"><span><AlertTriangle size={17} /></span><strong>Environmental advisory</strong></div>
            <p>{alertText}</p>
            <div className="alert-tags">
              <span><Wind size={13} />{averageAqi.label} {formatMeasurement(averageAqi.value, 0)}</span>
              <span><Eye size={13} />{formatMeasurement(averageVisibility === null ? null : averageVisibility / 1000, 1, ' km')}</span>
            </div>
          </div>

          <div className="nav-condition-row">
            <span>
              <Wind size={16} /><small>PM2.5 average</small>
              <strong>{formatMeasurement(averagePm25, 1, ' µg/m³')}</strong>
            </span>
            <span>
              <Leaf size={16} /><small>Route risk</small>
              <strong>{selectedRoute.riskSummary.riskLevel}</strong>
            </span>
          </div>

          <div className="navigation-actions">
            {!isComplete && (
              <button
                type="button"
                className="button button-primary nav-progress-button"
                onClick={advanceDemo}
              >
                {navigationProgress > 0
                  ? <><Play size={16} /> Advance preview</>
                  : <><Play size={16} /> Begin preview</>}
                <ArrowRight size={16} />
              </button>
            )}
            <button type="button" className="button button-secondary nav-end-button" onClick={endNavigation}>
              <Flag size={16} /> {isComplete ? 'Finish preview' : 'End preview'}
            </button>
          </div>
          {preferences.alertsEnabled && (
            <div className="nav-demo-note"><Pause size={13} />Progress is simulated and does not use GPS.</div>
          )}
          <button
            type="button"
            className="text-button nav-back-link"
            onClick={() => {
              setSelectedRouteNumber(selectedRoute.routeNumber)
              navigate('/routes')
            }}
          >
            <ArrowLeft size={15} /> Return to route options <ChevronRight size={14} />
          </button>
        </aside>
      </div>
      <div className="navigation-disclaimer">
        <AlertTriangle size={14} />
        <span>Route geometry and estimates are backend data. Directions, GPS tracking, traffic, and live environmental alerts are unavailable.</span>
      </div>
    </div>
  )
}
