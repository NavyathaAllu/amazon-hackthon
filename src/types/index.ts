export type AppLocale = 'en' | 'hi' | 'te'
export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type VehicleType = 'Two-wheeler' | 'Car' | 'Bus' | 'Truck'
export type RoutePreference = 'fastest' | 'shortest' | 'cleaner'

export interface JourneyDraft {
  origin: string
  destination: string
  departure: string
  vehicle: VehicleType
  preference: RoutePreference
}

export interface RouteOption {
  id: string
  name: string
  tag: string
  eta: string
  etaMinutes: number
  distanceKm: number
  aqi: number
  pm25: number
  pm10: number
  visibilityKm: number
  weather: string
  temperatureC: number
  rating: string
  assessment: string
  description: string
  color: string
  coordinates: [number, number][]
}

export interface JourneyRecord {
  id: string
  origin: string
  destination: string
  date: string
  distanceKm: number
  routeName: string
}

export interface Preferences {
  theme: ThemePreference
  locale: AppLocale
  defaultVehicle: VehicleType
  alertsEnabled: boolean
  highContrast: boolean
  reducedMotion: boolean
}
