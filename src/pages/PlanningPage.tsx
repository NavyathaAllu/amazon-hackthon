import { useState } from 'react'
import {
  ArrowDown,
  ArrowLeftRight,
  CarFront,
  Clock3,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeading } from '../components/PageHeading'
import { RouteMap } from '../components/RouteMap'
import { DEMO_LOCATIONS } from '../data/mockData'
import { useAppContext } from '../contexts/AppContext'
import type { JourneyDraft, RoutePreference, VehicleType } from '../types'

const vehicles: { value: VehicleType; label: string }[] = [
  { value: 'Two-wheeler', label: '2-wheeler' },
  { value: 'Car', label: 'Car' },
  { value: 'Bus', label: 'Bus' },
  { value: 'Truck', label: 'Truck' },
]

const preferences: { value: RoutePreference; label: string }[] = [
  { value: 'fastest', label: 'Fastest' },
  { value: 'shortest', label: 'Shortest' },
  { value: 'cleaner', label: 'Lower exposure' },
]

export function PlanningPage() {
  const navigate = useNavigate()
  const { draft, setDraft, preferences: appPreferences } = useAppContext()
  const [formError, setFormError] = useState('')

  function updateDraft<Key extends keyof JourneyDraft>(
    key: Key,
    value: JourneyDraft[Key],
  ) {
    setDraft({ ...draft, [key]: value })
    if (formError) setFormError('')
  }

  function swapLocations() {
    setDraft({ ...draft, origin: draft.destination, destination: draft.origin })
  }

  function compareRoutes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft.origin.trim() || !draft.destination.trim()) {
      setFormError('Add both a starting point and destination to compare routes.')
      return
    }
    if (draft.origin.trim().toLowerCase() === draft.destination.trim().toLowerCase()) {
      setFormError('Choose two different places for your journey.')
      return
    }
    setDraft({
      ...draft,
      origin: draft.origin.trim(),
      destination: draft.destination.trim(),
    })
    navigate('/routes')
  }

  return (
    <div className="page-wrap planning-page">
      <PageHeading
        eyebrow="A BETTER WAY TO GET THERE"
        title="Plan a mindful journey"
        description="Compare your route options with the environment in mind."
        action={
          <div className="heading-weather">
            <span className="weather-sun">☀</span>
            <span><strong>29°</strong><small>Hyderabad · Demo weather</small></span>
          </div>
        }
      />

      <div className="planning-grid">
        <section className="map-card planning-map-card">
          <div className="map-card-top">
            <span className="live-map-label"><span /> ROUTE OVERVIEW</span>
            <span className="map-neighborhood">HYDERABAD, IN</span>
          </div>
          <RouteMap className="planning-map" />
          <div className="map-caption">
            <span><i className="origin-dot" />Start anywhere</span>
            <span><i className="destination-dot" />Explore your way</span>
            <span className="map-caption-note">Map & route lines are illustrative demo data</span>
          </div>
        </section>

        <section className="planner-card">
          <div className="planner-card-heading">
            <div className="planner-icon"><Navigation size={18} /></div>
            <div><h2>Where to?</h2><p>Your next journey starts here</p></div>
            <span className="step-count">01 <span>/ 04</span></span>
          </div>
          <form onSubmit={compareRoutes} noValidate>
            <div className="location-fields">
              <label className="field-label" htmlFor="origin">FROM</label>
              <div className="location-input-wrap">
                <MapPin className="input-icon origin-icon" size={18} />
                <input
                  id="origin"
                  name="origin"
                  list="demo-locations"
                  autoComplete="off"
                  placeholder="Enter starting location"
                  value={draft.origin}
                  onChange={(event) => updateDraft('origin', event.target.value)}
                />
              </div>
              <button
                type="button"
                className="swap-locations"
                onClick={swapLocations}
                aria-label="Swap start and destination"
                title="Swap start and destination"
              >
                <ArrowLeftRight size={17} />
              </button>
              <span className="route-connector" aria-hidden="true"><i /><i /><i /></span>
              <label className="field-label destination-label" htmlFor="destination">TO</label>
              <div className="location-input-wrap">
                <MapPin className="input-icon destination-icon" size={18} />
                <input
                  id="destination"
                  name="destination"
                  list="demo-locations"
                  autoComplete="off"
                  placeholder="Where are you headed?"
                  value={draft.destination}
                  onChange={(event) => updateDraft('destination', event.target.value)}
                />
              </div>
              <datalist id="demo-locations">
                {DEMO_LOCATIONS.map((location) => <option key={location} value={location} />)}
              </datalist>
            </div>

            <div className="form-two-col">
              <div>
                <label className="field-label" htmlFor="departure">DEPARTURE</label>
                <div className="select-wrap">
                  <Clock3 size={16} className="select-icon" />
                  <input
                    id="departure"
                    type="datetime-local"
                    value={draft.departure}
                    onChange={(event) => updateDraft('departure', event.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="field-label" htmlFor="vehicle">VEHICLE</label>
                <div className="select-wrap">
                  <CarFront size={17} className="select-icon" />
                  <select
                    id="vehicle"
                    value={draft.vehicle}
                    onChange={(event) => updateDraft('vehicle', event.target.value as VehicleType)}
                  >
                    {vehicles.map((vehicle) => (
                      <option key={vehicle.value} value={vehicle.value}>{vehicle.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <fieldset className="preference-field">
              <legend className="field-label">ROUTE PREFERENCE</legend>
              <div className="preference-options">
                {preferences.map((preference) => (
                  <button
                    key={preference.value}
                    className={`preference-option${draft.preference === preference.value ? ' selected' : ''}`}
                    type="button"
                    aria-pressed={draft.preference === preference.value}
                    onClick={() => updateDraft('preference', preference.value)}
                  >
                    {preference.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {formError && <p className="form-error" role="alert">{formError}</p>}
            <button type="submit" className="button button-primary compare-button">
              Compare routes <ArrowDown size={17} />
            </button>
          </form>
          <div className="planner-trust">
            <span><ShieldCheck size={15} />Your location stays private</span>
            <span><Sparkles size={14} />{appPreferences.defaultVehicle === draft.vehicle ? 'Personalized for your ride' : `${draft.vehicle} route preview`}</span>
          </div>
        </section>
      </div>

      <div className="planning-note">
        <span className="note-sparkle"><Sparkles size={15} /></span>
        <p><strong>A little more awareness goes a long way.</strong> ClearRoute weighs air quality, visibility and weather alongside travel time.</p>
        <span className="demo-badge-soft">SAMPLE JOURNEY</span>
      </div>
    </div>
  )
}
