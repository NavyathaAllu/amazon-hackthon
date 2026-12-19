import { useState } from 'react'
import {
  ArrowDown,
  ArrowLeftRight,
  CarFront,
  Clock3,
  LoaderCircle,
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
import { fetchRoutes, geocodeLocation } from '../services/api'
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
  const {
    draft,
    setDraft,
    setRouteResults,
    clearRouteResults,
    preferences: appPreferences,
  } = useAppContext()
  const [formError, setFormError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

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

  async function compareRoutes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) return
    if (!draft.origin.trim() || !draft.destination.trim()) {
      setFormError('Add both a starting point and destination to compare routes.')
      return
    }
    if (draft.origin.trim().toLowerCase() === draft.destination.trim().toLowerCase()) {
      setFormError('Choose two different places for your journey.')
      return
    }
    const originText = draft.origin.trim()
    const destinationText = draft.destination.trim()
    setDraft({ ...draft, origin: originText, destination: destinationText })
    setFormError('')
    clearRouteResults()
    setIsLoading(true)

    try {
      const [origin, destination] = await Promise.all([
        geocodeLocation(originText),
        geocodeLocation(destinationText),
      ])
      if (
        origin.latitude === destination.latitude &&
        origin.longitude === destination.longitude
      ) {
        setFormError('Both locations resolve to the same place. Choose different locations.')
        return
      }

      const response = await fetchRoutes(origin, destination)
      setRouteResults(response)
      navigate('/routes')
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Unable to compare routes. Please try again.',
      )
    } finally {
      setIsLoading(false)
    }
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
            <span><strong>Route conditions</strong><small>Available after comparison</small></span>
          </div>
        }
      />

      <div className="planning-grid">
        <section className="map-card planning-map-card">
          <div className="map-card-top">
            <span className="live-map-label"><span /> ROUTE OVERVIEW</span>
            <span className="map-neighborhood">YOUR JOURNEY</span>
          </div>
          <RouteMap className="planning-map" />
          <div className="map-caption">
            <span><i className="origin-dot" />Origin</span>
            <span><i className="destination-dot" />Destination</span>
            <span className="map-caption-note">Actual routes appear after comparison</span>
          </div>
        </section>

        <section className="planner-card">
          <div className="planner-card-heading">
            <div className="planner-icon"><Navigation size={18} /></div>
            <div><h2>Where to?</h2><p>Your next journey starts here</p></div>
            <span className="step-count">01 <span>/ 04</span></span>
          </div>
          <form onSubmit={compareRoutes} noValidate aria-busy={isLoading}>
            <div className="location-fields">
              <label className="field-label" htmlFor="origin">FROM</label>
              <div className="location-input-wrap">
                <MapPin className="input-icon origin-icon" size={18} />
                <input
                  id="origin"
                  name="origin"
                  list="demo-locations"
                  autoComplete="off"
                  disabled={isLoading}
                  placeholder="Enter starting location"
                  value={draft.origin}
                  onChange={(event) => updateDraft('origin', event.target.value)}
                />
              </div>
              <button
                type="button"
                className="swap-locations"
                disabled={isLoading}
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
                  disabled={isLoading}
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
                    disabled={isLoading}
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
                    disabled={isLoading}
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
              <legend className="field-label">ROUTE PREFERENCE · API USES ITS RECOMMENDATION</legend>
              <div className="preference-options">
                {preferences.map((preference) => (
                  <button
                    key={preference.value}
                    className={`preference-option${draft.preference === preference.value ? ' selected' : ''}`}
                    type="button"
                    disabled={isLoading}
                    aria-pressed={draft.preference === preference.value}
                    onClick={() => updateDraft('preference', preference.value)}
                  >
                    {preference.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {formError && <p className="form-error" role="alert">{formError}</p>}
            <button type="submit" className="button button-primary compare-button" disabled={isLoading}>
              {isLoading ? <>Finding routes <LoaderCircle className="spin" size={17} /></> : <>Compare routes <ArrowDown size={17} /></>}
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
        <p><strong>A little more awareness goes a long way.</strong> Route options use backend travel estimates and available environmental readings.</p>
        <span className="demo-badge-soft">API ROUTES</span>
      </div>
    </div>
  )
}
