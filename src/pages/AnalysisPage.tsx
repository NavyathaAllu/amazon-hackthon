import {
  Activity,
  ArrowDownRight,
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
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../components/PageHeading'
import { MOCK_ROUTES, AIR_QUALITY_TREND } from '../data/mockData'
import { useAppContext } from '../contexts/AppContext'
import { assessRoute } from '../utils/environment'

export function AnalysisPage() {
  const navigate = useNavigate()
  const { selectedRouteId } = useAppContext()
  const route = MOCK_ROUTES.find((item) => item.id === selectedRouteId) ?? MOCK_ROUTES[0]
  const assessment = assessRoute(route)
  const riskClass = assessment.level.toLowerCase()

  return (
    <div className="page-wrap analysis-page">
      <PageHeading
        eyebrow="ENVIRONMENTAL INTELLIGENCE"
        title="The air behind your route"
        description="A closer look at the conditions shaping your journey choice."
        action={<span className="analysis-source-badge"><Activity size={14} /> RULE-BASED DEMO</span>}
      />

      <div className="analysis-route-strip">
        <div className="analysis-route-path">
          <span className="route-point-dot" />
          <strong>Selected route</strong>
          <span className="route-path-line" />
          <span className="route-point-end" />
          <span className="analysis-route-name">{route.name}</span>
        </div>
        <span className={`assessment-pill assessment-${riskClass}`}>
          <i />{assessment.level} exposure
        </span>
        <span className="demo-label-inline"><Info size={14} /> Sample estimates · not live readings</span>
      </div>

      <section className="metric-grid">
        <article className="metric-card metric-aqi">
          <div className="metric-card-top"><span className="metric-icon"><Wind size={17} /></span><span className="metric-label">AIR QUALITY INDEX</span><span className="metric-trend"><ArrowDownRight size={14} /> DEMO</span></div>
          <div className="metric-value">{route.aqi}<span className="metric-unit">AQI</span></div>
          <div className="metric-foot"><span className="metric-status-dot" />Moderate category <span className="metric-divider" />Sample estimate</div>
          <div className="metric-meter"><i style={{ width: `${Math.min(route.aqi, 100)}%` }} /></div>
        </article>
        <article className="metric-card">
          <div className="metric-card-top"><span className="metric-icon violet"><Cloud size={17} /></span><span className="metric-label">FINE PARTICLES</span><span className="metric-trend"><ArrowUpRight size={14} /> PM2.5</span></div>
          <div className="metric-value">{route.pm25}<span className="metric-unit">µg/m³</span></div>
          <div className="metric-foot"><span className="metric-status-dot status-violet" />Particulate matter <span className="metric-divider" />Demo estimate</div>
          <div className="metric-meter meter-violet"><i style={{ width: `${Math.min(route.pm25 * 2, 100)}%` }} /></div>
        </article>
        <article className="metric-card">
          <div className="metric-card-top"><span className="metric-icon amber"><CloudSun size={17} /></span><span className="metric-label">COARSE PARTICLES</span><span className="metric-trend trend-neutral">PM10</span></div>
          <div className="metric-value">{route.pm10}<span className="metric-unit">µg/m³</span></div>
          <div className="metric-foot"><span className="metric-status-dot status-amber" />Roadside estimate <span className="metric-divider" />Demo estimate</div>
          <div className="metric-meter meter-amber"><i style={{ width: `${Math.min(route.pm10, 100)}%` }} /></div>
        </article>
      </section>

      <div className="analysis-main-grid">
        <section className="panel trend-panel">
          <div className="panel-heading">
            <div><span className="panel-eyebrow">PARTICULATE TREND</span><h2>Air quality through the day</h2><p>Illustrative hourly pattern for the selected corridor</p></div>
            <span className="chart-period">TODAY · DEMO</span>
          </div>
          <div className="chart-legend-row"><span><i className="legend-pm25" /> PM2.5</span><span><i className="legend-pm10" /> PM10</span><small>µg/m³</small></div>
          <div className="chart-wrap" role="img" aria-label="Demo chart showing illustrative PM2.5 and PM10 trends through the day">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={AIR_QUALITY_TREND} margin={{ top: 10, right: 4, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="pm25-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#15a88c" stopOpacity={0.23} /><stop offset="95%" stopColor="#15a88c" stopOpacity={0} /></linearGradient>
                  <linearGradient id="pm10-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#81b7e9" stopOpacity={0.2} /><stop offset="95%" stopColor="#81b7e9" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" />
                <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={9} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' }} />
                <Legend verticalAlign="top" height={0} content={() => null} />
                <Area type="monotone" dataKey="pm10" name="PM10" stroke="#82b4e4" strokeWidth={2} fill="url(#pm10-fill)" />
                <Area type="monotone" dataKey="pm25" name="PM2.5" stroke="#13a98b" strokeWidth={2.5} fill="url(#pm25-fill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footnote"><span><Info size={13} />Sample trend only. No monitoring station feed is connected.</span><span>Source: ClearRoute demo dataset</span></div>
        </section>

        <section className="panel insight-panel">
          <div className="insight-top">
            <span className="insight-symbol"><Sparkles size={18} /></span>
            <span className="insight-overline">CLEARROUTE INSIGHT</span>
            <span className={`assessment-pill assessment-${riskClass}`}><i />{assessment.level}</span>
          </div>
          <h2>Why this route?</h2>
          <p className="insight-intro">
            A transparent, rule-based demo assessment for <strong>{route.name.toLowerCase()}</strong>. This is not an AI model or a live environmental reading.
          </p>
          <div className="insight-score-row">
            <div className="score-gauge"><strong>{assessment.score}</strong><small>DEMO SCORE</small></div>
            <div><strong>{assessment.level} exposure</strong><small>Lower is better in this illustrative score.</small></div>
          </div>
          <div className="factor-list">
            {assessment.factors.map((factor, index) => (
              <div key={factor} className="factor-row"><span className="factor-number">0{index + 1}</span><span>{factor}</span><i /></div>
            ))}
          </div>
          <div className="insight-recommendation"><Leaf size={16} /><span><strong>Consider the lower-exposure option</strong> if reducing particulate exposure is your priority.</span></div>
          <button type="button" className="text-button insight-link" onClick={() => navigate('/routes')}>Compare alternatives <ArrowUpRight size={15} /></button>
        </section>
      </div>

      <section className="conditions-grid">
        <article className="condition-card">
          <div className="condition-card-head"><span className="condition-icon sky"><ThermometerSun size={18} /></span><div><span>WEATHER</span><strong>{route.weather}</strong></div></div>
          <div className="condition-stats"><span><strong>{route.temperatureC}°C</strong><small>Temperature</small></span><span><strong>62%</strong><small>Humidity · demo</small></span><span><strong>12 km/h</strong><small>Wind · demo</small></span></div>
          <small className="data-foot">Illustrative weather values · not a forecast</small>
        </article>
        <article className="condition-card">
          <div className="condition-card-head"><span className="condition-icon teal"><Eye size={18} /></span><div><span>VISIBILITY & FOG</span><strong>{route.visibilityKm} km visibility</strong></div></div>
          <div className={`visibility-notice${route.visibilityKm < 5 ? ' notice-warn' : ''}`}><span className="visibility-meter"><i style={{ width: `${Math.min(route.visibilityKm * 10, 100)}%` }} /></span><strong>{route.visibilityKm < 5 ? 'Reduced visibility in demo' : 'No fog signal in demo data'}</strong></div>
          <small className="data-foot">Visibility estimate · sample data</small>
        </article>
        <article className="condition-card">
          <div className="condition-card-head"><span className="condition-icon green"><ShieldAlert size={18} /></span><div><span>ROAD CONDITIONS</span><strong>Demo corridor status</strong></div></div>
          <div className="road-status"><span className="road-status-dot" /><strong>Typical flow</strong><span>·</span><span>No closure data connected</span></div>
          <small className="data-foot">No live traffic or incident feed is connected</small>
        </article>
      </section>

      <div className="analysis-bottom-note"><Info size={15} /><span>Every value on this screen is sample demo data. Sources, station coverage and live confidence are not available in this prototype.</span></div>
      <div className="analysis-actions">
        <button type="button" className="button button-secondary" onClick={() => navigate('/routes')}>Back to routes</button>
        <button type="button" className="button button-primary" onClick={() => { navigate('/navigation') }}>Start navigation <ArrowUpRight size={16} /></button>
      </div>
    </div>
  )
}
