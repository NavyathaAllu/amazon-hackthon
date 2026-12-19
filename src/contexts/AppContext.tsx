import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type PropsWithChildren,
  type SetStateAction,
} from 'react'
import type {
  AppLocale,
  JourneyDraft,
  JourneyRecord,
  Preferences,
  ResolvedTheme,
  ThemePreference,
  VehicleType,
} from '../types'
import { MOCK_JOURNEYS } from '../data/mockData'

const STORAGE_KEY = 'clearroute-preferences'

const defaultPreferences: Preferences = {
  theme: 'light',
  locale: 'en',
  defaultVehicle: 'Car',
  alertsEnabled: true,
  highContrast: false,
  reducedMotion: false,
}

const defaultDraft: JourneyDraft = {
  origin: '',
  destination: '',
  departure: new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16),
  vehicle: 'Car',
  preference: 'fastest',
}

interface AppContextValue {
  preferences: Preferences
  resolvedTheme: ResolvedTheme
  draft: JourneyDraft
  selectedRouteId: string
  navigationProgress: number
  journeys: JourneyRecord[]
  updatePreferences: (changes: Partial<Preferences>) => void
  setDraft: (draft: JourneyDraft) => void
  setSelectedRouteId: (routeId: string) => void
  setNavigationProgress: Dispatch<SetStateAction<number>>
  finishJourney: (routeName: string, distanceKm: number) => void
  clearJourneys: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function isLocale(value: unknown): value is AppLocale {
  return value === 'en' || value === 'hi' || value === 'te'
}

function isTheme(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system'
}

function isVehicle(value: unknown): value is VehicleType {
  return (
    value === 'Two-wheeler' ||
    value === 'Car' ||
    value === 'Bus' ||
    value === 'Truck'
  )
}

function readPreferences(): Preferences {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return defaultPreferences

    const parsed: unknown = JSON.parse(stored)
    if (typeof parsed !== 'object' || parsed === null) return defaultPreferences

    const values = parsed as Record<string, unknown>
    return {
      theme: isTheme(values.theme) ? values.theme : defaultPreferences.theme,
      locale: isLocale(values.locale) ? values.locale : defaultPreferences.locale,
      defaultVehicle: isVehicle(values.defaultVehicle)
        ? values.defaultVehicle
        : defaultPreferences.defaultVehicle,
      alertsEnabled:
        typeof values.alertsEnabled === 'boolean'
          ? values.alertsEnabled
          : defaultPreferences.alertsEnabled,
      highContrast:
        typeof values.highContrast === 'boolean'
          ? values.highContrast
          : defaultPreferences.highContrast,
      reducedMotion:
        typeof values.reducedMotion === 'boolean'
          ? values.reducedMotion
          : defaultPreferences.reducedMotion,
    }
  } catch (error) {
    console.warn('ClearRoute could not read saved preferences.', error)
    return defaultPreferences
  }
}

export function AppProvider({ children }: PropsWithChildren) {
  const [preferences, setPreferences] = useState(readPreferences)
  const [draft, setDraft] = useState(defaultDraft)
  const [selectedRouteId, setSelectedRouteId] = useState('clean')
  const [navigationProgress, setNavigationProgress] = useState(0)
  const [journeys, setJourneys] = useState(MOCK_JOURNEYS)
  const [systemDark, setSystemDark] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = () => setSystemDark(media.matches)
    updateSystemTheme()
    media.addEventListener('change', updateSystemTheme)
    return () => media.removeEventListener('change', updateSystemTheme)
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
    } catch (error) {
      console.warn('ClearRoute could not save preferences.', error)
    }
  }, [preferences])

  const updatePreferences = useCallback((changes: Partial<Preferences>) => {
    setPreferences((current) => ({ ...current, ...changes }))
  }, [])

  const finishJourney = useCallback((routeName: string, distanceKm: number) => {
    setJourneys((current) => [
      {
        id: `journey-${Date.now()}`,
        origin: draft.origin || 'Jubilee Hills, Hyderabad',
        destination: draft.destination || 'HITEC City, Hyderabad',
        date: new Intl.DateTimeFormat('en', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date()),
        distanceKm,
        routeName,
      },
      ...current,
    ])
    setNavigationProgress(0)
  }, [draft.destination, draft.origin])

  const clearJourneys = useCallback(() => setJourneys([]), [])

  const resolvedTheme: ResolvedTheme =
    preferences.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : preferences.theme

  const value = useMemo(
    () => ({
      preferences,
      resolvedTheme,
      draft,
      selectedRouteId,
      navigationProgress,
      journeys,
      updatePreferences,
      setDraft,
      setSelectedRouteId,
      setNavigationProgress,
      finishJourney,
      clearJourneys,
    }),
    [
      preferences,
      resolvedTheme,
      draft,
      selectedRouteId,
      navigationProgress,
      journeys,
      updatePreferences,
      finishJourney,
      clearJourneys,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider.')
  }
  return context
}
