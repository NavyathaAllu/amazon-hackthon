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
import { useAppContext } from '../contexts/AppContext'
import {
  averageMetric,
  formatDuration,
  formatMeasurement,
  getAverageAqi,
  getRiskClass,
  getRouteColor,
  getRouteName,
  getRouteTag,
} from '../utils/routes'
import type { BackendRoute } from '../types'

function RiskPill({ route }: { route: BackendRoute }) {
  const { riskLevel, averageRiskScore } = route.riskSummary
  const score =
    averageRiskScore === null ? '' : ` · ${averageRiskScore.toFixed(1)}/100`
  return (
    <span className={`risk-pill ${getRiskClass(riskLevel)}`}>
      <i />
      {riskLevel}{score}
    </span>
  )
}

export function RoutesPage() {
  const navigate = useNavigate()
  const {
    draft,
    routes,
    recommendation,
    selectedRouteNumber,
    setSelectedRouteNumber,
    setNavigationProgress,
  } = useAppContext()
  const selectedRoute =
    routes.find((route) => route.routeNumber === selectedRouteNumber) ?? routes[0]
  const recommendedRouteNumber = recommendation?.routeNumber ?? null

  function startNavigation() {
    if (!selectedRoute) return
    setNavigationProgress(0)
    navigate('/navigation')
  }

  return (
    <div className="page-wrap routes-page">
      <PageHeading
        eyebrow="YOUR ROUTE OPTIONS"
        title="Choose your way there"
        description="Compare route estimates and available environmental readings."
        action={
          <span className="route-count">
            <span>{String(routes.length).padStart(2, '0')}</span>
            ROUTES FOUND
          </span>
        }
      />

      <div className="journey-strip">
        <span className="journey-stop">
          <i className="journey-dot start" />
          <span><small>FROM</small><strong>{draft.origin || 'Not set'}</strong></span>
        </span>
        <div className="journey-dash"><i /><i /><i /><i /></div>
        <span className="journey-stop">
          <i className="journey-dot end" />
          <span><small>TO</small><strong>{draft.destination || 'Not set'}</strong></span>
        </span>
        <span className="journey-date">
          <Clock3 size={15} />
          {draft.departure
            ? `Departing ${new Date(draft.departure).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
            : 'Departure time unavailable'} · {draft.vehicle}
        </span>
      </div>

      {routes.length === 0 ? (
        <section className="panel route-empty-state" role="status">
          <h2>No route results available</h2>
          <p>{recommendation?.message ?? 'Plan a journey to geocode both locations and request route options from the backend.'}</p>
          <button type="button" className="button button-primary" onClick={() => navigate('/')}>
            <MapPin size={16} /> Plan a journey
          </button>
        </section>
      ) : (
        <>
          <section className="map-card route-map-card">
            <div className="map-card-top route-map-top">
              <span className="live-map-label"><span /> ROUTES FROM THE BACKEND</span>
              <span className="map-neighborhood">SELECT A ROUTE TO EXPLORE</span>
            </div>
            <RouteMap
              routes={routes}
              selectedRouteNumber={selectedRoute?.routeNumber ?? null}
              recommendationRouteNumber={recommendedRouteNumber}
            />
          </section>

          <div className="route-section-title">
            <div>
              <h2>Compare your routes</h2>
              <p>Environmental values summarize available measurements at sampled route points.</p>
            </div>
            {selectedRoute && (
              <span className="selection-summary">
                <i style={{ backgroundColor: getRouteColor(selectedRoute.routeNumber) }} />
                Selected: {getRouteName(
                  selectedRoute,
                  routes.indexOf(selectedRoute),
                  recommendedRouteNumber,
                )}
              </span>
            )}
          </div>

          <div className="route-card-grid">
            {routes.map((route, index) => {
              const isSelected = selectedRoute?.routeNumber === route.routeNumber
              const routeName = getRouteName(route, index, recommendedRouteNumber)
              const aqi = getAverageAqi(route.sampledCoordinates)
              const pm25 = averageMetric(
                route.sampledCoordinates,
                (sample) => sample.airQuality?.pm25MicrogramsPerCubicMeter,
              )
              const pm10 = averageMetric(
                route.sampledCoordinates,
                (sample) => sample.airQuality?.pm10MicrogramsPerCubicMeter,
              )
              const temperature = averageMetric(
                route.sampledCoordinates,
                (sample) => sample.weather?.temperatureCelsius,
              )
              const color = getRouteColor(route.routeNumber)

              return (
                <article
                  key={route.routeNumber}
                  className={`route-card${isSelected ? ' route-card-selected' : ''}`}
                  style={{ '--route-color': color } as React.CSSProperties}
                >
                  <div className="route-card-top">
                    <div className="route-name-group">
                      <span className="route-number" style={{ backgroundColor: color }}>
                        {String(route.routeNumber).padStart(2, '0')}
                      </span>
                      <div>
                        <span className="route-tag">{getRouteTag(route, recommendedRouteNumber)}</span>
                        <h3>{routeName}</h3>
                      </div>
                    </div>
                    {isSelected && <span className="selected-mark"><Check size={13} /> SELECTED</span>}
                  </div>
                  <div className="route-primary-stats">
                    <div><strong>{formatDuration(route.duration)}</strong><small>estimated time</small></div>
                    <span />
                    <div><strong>{formatMeasurement(route.distanceKilometers, 1)} <small>km</small></strong><small>distance</small></div>
                  </div>
                  <RiskPill route={route} />
                  <div className="route-metrics">
                    <span><Wind size={15} /><strong>{aqi.label} {formatMeasurement(aqi.value, 0)}</strong></span>
                    <span><CloudSun size={15} /><strong>PM2.5 {formatMeasurement(pm25)}</strong></span>
                    <span><Eye size={15} /><strong>PM10 {formatMeasurement(pm10)}</strong></span>
                    <span><CloudSun size={15} /><strong>Temp {formatMeasurement(temperature, 1, '°C')}</strong></span>
                  </div>
                  <p className="route-description">
                    {route.riskSummary.sampleCount} environmental sample
                    {route.riskSummary.sampleCount === 1 ? '' : 's'} · risk data
                    coverage {formatMeasurement(route.riskSummary.scoredSampleCoveragePercent, 0, '%')}.
                  </p>
                  <div className="route-card-actions">
                    <button
                      type="button"
                      className={`button ${isSelected ? 'button-primary' : 'button-secondary'}`}
                      onClick={() => setSelectedRouteNumber(route.routeNumber)}
                    >
                      {isSelected
                        ? <><Check size={16} /> Route selected</>
                        : <>Select route <ChevronRight size={16} /></>}
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => {
                        setSelectedRouteNumber(route.routeNumber)
                        navigate('/analysis')
                      }}
                    >
                      View analysis <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>

          {selectedRoute && (
            <section className="selected-route-banner">
              <div className="selected-banner-icon"><Leaf size={19} /></div>
              <div className="selected-banner-copy">
                <span>{selectedRoute.routeNumber === recommendedRouteNumber ? 'BACKEND RECOMMENDATION' : 'YOUR CURRENT PICK'}</span>
                <strong>
                  {getRouteName(selectedRoute, routes.indexOf(selectedRoute), recommendedRouteNumber)}
                  <small> · {formatDuration(selectedRoute.duration)} · {formatMeasurement(selectedRoute.distanceKilometers, 1, ' km')}</small>
                </strong>
              </div>
              <RiskPill route={selectedRoute} />
              <button type="button" className="button button-primary" onClick={startNavigation}>
                <Navigation size={16} /> Start route preview
              </button>
            </section>
          )}
        </>
      )}

      <button type="button" className="back-to-plan text-button" onClick={() => navigate('/')}>
        <MapPin size={15} /> Edit journey details
      </button>
    </div>
  )
}
