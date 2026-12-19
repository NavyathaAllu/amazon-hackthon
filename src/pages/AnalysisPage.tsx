import {
  Activity,
  ArrowUpRight,
  Cloud,
  CloudSun,
  Eye,
  Info,
  Leaf,
  ShieldAlert,
  Sparkles,
  ThermometerSun,
  Wind,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../components/PageHeading'
import { useAppContext } from '../contexts/AppContext'
import {
  averageMetric,
  formatMeasurement,
  getRiskClass,
  getRouteName,
  getWeatherDescription,
} from '../utils/routes'

function describeMeasurement(value: number | null, unit: string) {
  return value === null ? 'Unavailable from provider' : `Route sample average · ${unit}`
}

export function AnalysisPage() {
  const navigate = useNavigate()
  const {
    routes,
    recommendation,
    selectedRouteNumber,
    setSelectedRouteNumber,
  } = useAppContext()
  const route = routes.find((item) => item.routeNumber === selectedRouteNumber)
  const routeIndex = route ? routes.indexOf(route) : -1

  if (!route) {
    return (
      <div className="page-wrap analysis-page">
        <PageHeading
          eyebrow="ENVIRONMENTAL INTELLIGENCE"
          title="The air behind your route"
          description="Compare a journey first to see the environmental data returned for its routes."
        />
        <section className="panel route-empty-state" role="status">
          <h2>No route selected</h2>
          <p>Environmental analysis is available after a successful route request.</p>
          <button type="button" className="button button-primary" onClick={() => navigate('/')}>
            Plan a journey
          </button>
        </section>
      </div>
    )
  }

  const samples = route.sampledCoordinates
  const averageUsAqi = averageMetric(samples, (sample) => sample.airQuality?.usAqi)
  const averageEuropeanAqi = averageMetric(samples, (sample) => sample.airQuality?.europeanAqi)
  const aqi = averageUsAqi ?? averageEuropeanAqi
  const aqiLabel = averageUsAqi === null ? 'EUROPEAN AQI' : 'US AIR QUALITY INDEX'
  const pm25 = averageMetric(samples, (sample) => sample.airQuality?.pm25MicrogramsPerCubicMeter)
  const pm10 = averageMetric(samples, (sample) => sample.airQuality?.pm10MicrogramsPerCubicMeter)
  const temperature = averageMetric(samples, (sample) => sample.weather?.temperatureCelsius)
  const humidity = averageMetric(samples, (sample) => sample.weather?.relativeHumidityPercent)
  const wind = averageMetric(samples, (sample) => sample.weather?.windSpeedKmh)
  const visibilityMeters = averageMetric(samples, (sample) => sample.weather?.visibilityMeters)
  const weatherCodes = Array.from(new Set(
    samples
      .map((sample) => sample.weather?.weatherCode)
      .filter((code): code is number => code !== null && code !== undefined),
  ))
  const risk = route.riskSummary
  const isRecommended = recommendation?.routeNumber === route.routeNumber
  const riskClass = getRiskClass(risk.riskLevel)
  const routeName = getRouteName(route, routeIndex, recommendation?.routeNumber ?? null)
  const routeRiskFactors = [
    {
      label: 'Pollution exposure factor',
      value: averageMetric(samples, (sample) => sample.riskAssessment.factorScores.pollution),
    },
    {
      label: 'Visibility risk factor',
      value: averageMetric(samples, (sample) => sample.riskAssessment.factorScores.visibility),
    },
    {
      label: 'Weather and wind factor',
      value: averageMetric(samples, (sample) => sample.riskAssessment.factorScores.weatherAndWind),
    },
  ]

  return (
    <div className="page-wrap analysis-page">
      <PageHeading
        eyebrow="ENVIRONMENTAL INTELLIGENCE"
        title="The air behind your route"
        description="Environmental measurements and backend risk assessment for this route."
        action={<span className="analysis-source-badge"><Activity size={14} /> BACKEND DATA</span>}
      />

      <div className="analysis-route-strip">
        <div className="analysis-route-path">
          <span className="route-point-dot" />
          <strong>Selected route</strong>
          <span className="route-path-line" />
          <span className="route-point-end" />
          <span className="analysis-route-name">{routeName}</span>
        </div>
        <span className={`risk-pill ${riskClass}`}><i />{risk.riskLevel}</span>
        <span className="demo-label-inline">
          <Info size={14} />
          {isRecommended ? 'Backend recommended route' : 'Route recommendation may differ'}
        </span>
      </div>

      <section className="metric-grid">
        <article className="metric-card metric-aqi">
          <div className="metric-card-top"><span className="metric-icon"><Wind size={17} /></span><span className="metric-label">{aqiLabel}</span></div>
          <div className="metric-value">{formatMeasurement(aqi, 0)}<span className="metric-unit">AQI</span></div>
          <div className="metric-foot"><span className="metric-status-dot" />{describeMeasurement(aqi, 'AQI')}</div>
          <div className="metric-meter"><i style={{ width: `${aqi === null ? 0 : Math.min(aqi, 100)}%` }} /></div>
        </article>
        <article className="metric-card">
          <div className="metric-card-top"><span className="metric-icon violet"><Cloud size={17} /></span><span className="metric-label">FINE PARTICLES</span><span className="metric-trend">PM2.5</span></div>
          <div className="metric-value">{formatMeasurement(pm25)}<span className="metric-unit">µg/m³</span></div>
          <div className="metric-foot"><span className="metric-status-dot status-violet" />{describeMeasurement(pm25, 'µg/m³')}</div>
          <div className="metric-meter meter-violet"><i style={{ width: `${pm25 === null ? 0 : Math.min(pm25 * 2, 100)}%` }} /></div>
        </article>
        <article className="metric-card">
          <div className="metric-card-top"><span className="metric-icon amber"><CloudSun size={17} /></span><span className="metric-label">COARSE PARTICLES</span><span className="metric-trend trend-neutral">PM10</span></div>
          <div className="metric-value">{formatMeasurement(pm10)}<span className="metric-unit">µg/m³</span></div>
          <div className="metric-foot"><span className="metric-status-dot status-amber" />{describeMeasurement(pm10, 'µg/m³')}</div>
          <div className="metric-meter meter-amber"><i style={{ width: `${pm10 === null ? 0 : Math.min(pm10, 100)}%` }} /></div>
        </article>
      </section>

      <div className="analysis-main-grid">
        <section className="panel trend-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">ROUTE ENVIRONMENTAL SAMPLES</span>
              <h2>Measurements along the route</h2>
              <p>Current provider readings summarized from sampled coordinates</p>
            </div>
            <span className="chart-period">{samples.length} SAMPLES</span>
          </div>
          <div className="route-environment-summary">
            <div><span>Weather codes</span><strong>{weatherCodes.length ? weatherCodes.map(getWeatherDescription).join(', ') : 'Unavailable'}</strong></div>
            <div><span>PM2.5 average</span><strong>{formatMeasurement(pm25, 1, ' µg/m³')}</strong></div>
            <div><span>PM10 average</span><strong>{formatMeasurement(pm10, 1, ' µg/m³')}</strong></div>
          </div>
          <div className="chart-footnote">
            <span><Info size={13} />Hourly history is unavailable; the backend returns current readings at route samples.</span>
          </div>
        </section>

        <section className="panel insight-panel">
          <div className="insight-top">
            <span className="insight-symbol"><Sparkles size={18} /></span>
            <span className="insight-overline">BACKEND RISK ASSESSMENT</span>
            <span className={`risk-pill ${riskClass}`}><i />{risk.riskLevel}</span>
          </div>
          <h2>Route risk summary</h2>
          <p className="insight-intro">
            {recommendation?.basis ?? recommendation?.message ?? 'No recommendation basis was returned.'}
          </p>
          <div className="insight-score-row">
            <div className="score-gauge">
              <strong>{risk.averageRiskScore === null ? '—' : risk.averageRiskScore.toFixed(1)}</strong>
              <small>AVG RISK</small>
            </div>
            <div>
              <strong>Maximum {formatMeasurement(risk.maximumRiskScore, 1)} / 100</strong>
              <small>Data completeness {formatMeasurement(risk.dataCompletenessPercent, 0, '%')}</small>
            </div>
          </div>
          <div className="factor-list">
            {routeRiskFactors.map((factor, index) => (
              <div key={factor.label} className="factor-row">
                <span className="factor-number">0{index + 1}</span>
                <span>{factor.label}</span>
                <strong>{formatMeasurement(factor.value, 1)}</strong>
              </div>
            ))}
          </div>
          <div className="insight-recommendation">
            <Leaf size={16} />
            <span>{recommendation?.disclaimer ?? 'Environmental estimates may be incomplete.'}</span>
          </div>
          <button
            type="button"
            className="text-button insight-link"
            onClick={() => navigate('/routes')}
          >
            Compare alternatives <ArrowUpRight size={15} />
          </button>
        </section>
      </div>

      <section className="conditions-grid">
        <article className="condition-card">
          <div className="condition-card-head">
            <span className="condition-icon sky"><ThermometerSun size={18} /></span>
            <div><span>WEATHER</span><strong>{weatherCodes.length ? weatherCodes.map(getWeatherDescription).join(', ') : 'Unavailable'}</strong></div>
          </div>
          <div className="condition-stats">
            <span><strong>{formatMeasurement(temperature, 1, '°C')}</strong><small>Temperature avg</small></span>
            <span><strong>{formatMeasurement(humidity, 0, '%')}</strong><small>Humidity avg</small></span>
            <span><strong>{formatMeasurement(wind, 1, ' km/h')}</strong><small>Wind avg</small></span>
          </div>
          <small className="data-foot">Averages of available route sample readings</small>
        </article>
        <article className="condition-card">
          <div className="condition-card-head">
            <span className="condition-icon teal"><Eye size={18} /></span>
            <div><span>VISIBILITY</span><strong>{formatMeasurement(visibilityMeters === null ? null : visibilityMeters / 1000, 1, ' km')}</strong></div>
          </div>
          <div className="visibility-notice">
            <span className="visibility-meter"><i style={{ width: `${visibilityMeters === null ? 0 : Math.min(visibilityMeters / 100, 100)}%` }} /></span>
            <strong>{visibilityMeters === null ? 'Unavailable from provider' : 'Route sample average'}</strong>
          </div>
          <small className="data-foot">No visibility estimate is added when missing</small>
        </article>
        <article className="condition-card">
          <div className="condition-card-head">
            <span className="condition-icon green"><ShieldAlert size={18} /></span>
            <div><span>DATA COVERAGE</span><strong>{formatMeasurement(risk.scoredSampleCoveragePercent, 0, '%')} scored</strong></div>
          </div>
          <div className="road-status">
            <span className="road-status-dot" />
            <strong>{risk.classifiableSampleCount} / {risk.sampleCount} samples scored</strong>
          </div>
          <small className="data-foot">Traffic and road incidents are not provided</small>
        </article>
      </section>

      <div className="analysis-bottom-note">
        <Info size={15} />
        <span>Environmental values are averages of available backend samples. Missing provider data is shown as unavailable; risk assessment is provided by the backend.</span>
      </div>
      <div className="analysis-actions">
        <button type="button" className="button button-secondary" onClick={() => navigate('/routes')}>Back to routes</button>
        <button
          type="button"
          className="button button-primary"
          onClick={() => {
            setSelectedRouteNumber(route.routeNumber)
            navigate('/navigation')
          }}
        >
          Start route preview <ArrowUpRight size={16} />
        </button>
      </div>
    </div>
  )
}
