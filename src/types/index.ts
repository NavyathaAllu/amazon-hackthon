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

export interface GeocodedLocation {
  label: string
  latitude: number
  longitude: number
}

export interface GeocodeResponse {
  success: true
  location: GeocodedLocation
}

export interface RouteCoordinate {
  latitude: number
  longitude: number
}

export interface WeatherData {
  temperatureCelsius: number | null
  relativeHumidityPercent: number | null
  dewPointCelsius: number | null
  windSpeedKmh: number | null
  visibilityMeters: number | null
  cloudCoverPercent: number | null
  weatherCode: number | null
}

export interface AirQualityData {
  pm25MicrogramsPerCubicMeter: number | null
  pm10MicrogramsPerCubicMeter: number | null
  nitrogenDioxideMicrogramsPerCubicMeter: number | null
  ozoneMicrogramsPerCubicMeter: number | null
  europeanAqi: number | null
  usAqi: number | null
}

export interface RiskFactorScores {
  visibility: number | null
  pm25: number | null
  pm10: number | null
  relativeHumidity: number | null
  dewPointSpread: number | null
  weatherCode: number | null
  windSpeed: number | null
  pollution: number | null
  humidityAndDewPoint: number | null
  weatherAndWind: number | null
}

export interface CoordinateRiskAssessment {
  overallRiskScore: number | null
  riskLevel: string
  dataCompletenessPercent: number
  factorScores: RiskFactorScores
}

export interface SampledRouteCoordinate extends RouteCoordinate {
  weather: WeatherData | null
  weatherError?: string
  airQuality: AirQualityData | null
  airQualityError?: string
  riskAssessment: CoordinateRiskAssessment
}

export interface RouteRiskSummary {
  averageRiskScore: number | null
  maximumRiskScore: number | null
  riskLevel: string
  dataCompletenessPercent: number
  classifiableSampleCount: number
  sampleCount: number
  scoredSampleCoveragePercent: number
  routeSelectionScore: number | null
}

export interface BackendRoute {
  routeNumber: number
  distanceMeters: number
  distanceKilometers: number
  duration: string
  encodedPolyline?: string
  routeLabel?: string
  sampledCoordinates: SampledRouteCoordinate[]
  polylineError?: string
  riskSummary: RouteRiskSummary
}

export interface RouteRecommendation {
  routeNumber: number | null
  selectionScore: number | null
  basis?: string
  message?: string
  disclaimer: string
}

export interface RoutesResponse {
  success: true
  routes: BackendRoute[]
  recommendation: RouteRecommendation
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
