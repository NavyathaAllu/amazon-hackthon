import type {
  AirQualityData,
  BackendRoute,
  CoordinateRiskAssessment,
  GeocodedLocation,
  RouteCoordinate,
  RouteRecommendation,
  RouteRiskSummary,
  RoutesResponse,
  SampledRouteCoordinate,
  WeatherData,
} from '../types'

export class ApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isGeocodedLocation(value: unknown): value is GeocodedLocation {
  return (
    isRecord(value) &&
    typeof value.label === 'string' &&
    typeof value.latitude === 'number' &&
    Number.isFinite(value.latitude) &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.longitude)
  )
}

function isNullableNumber(value: unknown) {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

function isWeatherData(value: unknown): value is WeatherData {
  return (
    isRecord(value) &&
    isNullableNumber(value.temperatureCelsius) &&
    isNullableNumber(value.relativeHumidityPercent) &&
    isNullableNumber(value.dewPointCelsius) &&
    isNullableNumber(value.windSpeedKmh) &&
    isNullableNumber(value.visibilityMeters) &&
    isNullableNumber(value.cloudCoverPercent) &&
    isNullableNumber(value.weatherCode)
  )
}

function isAirQualityData(value: unknown): value is AirQualityData {
  return (
    isRecord(value) &&
    isNullableNumber(value.pm25MicrogramsPerCubicMeter) &&
    isNullableNumber(value.pm10MicrogramsPerCubicMeter) &&
    isNullableNumber(value.nitrogenDioxideMicrogramsPerCubicMeter) &&
    isNullableNumber(value.ozoneMicrogramsPerCubicMeter) &&
    isNullableNumber(value.europeanAqi) &&
    isNullableNumber(value.usAqi)
  )
}

function isCoordinateRiskAssessment(value: unknown): value is CoordinateRiskAssessment {
  if (!isRecord(value) || !isRecord(value.factorScores)) return false
  const scores = value.factorScores
  return (
    isNullableNumber(value.overallRiskScore) &&
    typeof value.riskLevel === 'string' &&
    typeof value.dataCompletenessPercent === 'number' &&
    [
      'visibility',
      'pm25',
      'pm10',
      'relativeHumidity',
      'dewPointSpread',
      'weatherCode',
      'windSpeed',
      'pollution',
      'humidityAndDewPoint',
      'weatherAndWind',
    ].every((key) => isNullableNumber(scores[key]))
  )
}

function isSampledRouteCoordinate(value: unknown): value is SampledRouteCoordinate {
  return (
    isRecord(value) &&
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    (value.weather === null || isWeatherData(value.weather)) &&
    (value.airQuality === null || isAirQualityData(value.airQuality)) &&
    isCoordinateRiskAssessment(value.riskAssessment)
  )
}

function isRouteRiskSummary(value: unknown): value is RouteRiskSummary {
  return (
    isRecord(value) &&
    isNullableNumber(value.averageRiskScore) &&
    isNullableNumber(value.maximumRiskScore) &&
    typeof value.riskLevel === 'string' &&
    typeof value.dataCompletenessPercent === 'number' &&
    typeof value.classifiableSampleCount === 'number' &&
    typeof value.sampleCount === 'number' &&
    typeof value.scoredSampleCoveragePercent === 'number' &&
    isNullableNumber(value.routeSelectionScore)
  )
}

function isBackendRoute(value: unknown): value is BackendRoute {
  return (
    isRecord(value) &&
    typeof value.routeNumber === 'number' &&
    typeof value.distanceMeters === 'number' &&
    typeof value.distanceKilometers === 'number' &&
    typeof value.duration === 'string' &&
    Array.isArray(value.sampledCoordinates) &&
    value.sampledCoordinates.every(isSampledRouteCoordinate) &&
    isRouteRiskSummary(value.riskSummary)
  )
}

function isRouteRecommendation(value: unknown): value is RouteRecommendation {
  return (
    isRecord(value) &&
    (value.routeNumber === null || typeof value.routeNumber === 'number') &&
    isNullableNumber(value.selectionScore) &&
    typeof value.disclaimer === 'string'
  )
}

async function postJson(path: string, body: unknown): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Unable to reach the backend. Check that it is running on port 5000.')
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new ApiError('The backend returned an invalid response.')
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.message === 'string'
        ? payload.message
        : `The backend request failed (${response.status}).`
    throw new ApiError(message)
  }

  return payload
}

export async function geocodeLocation(query: string): Promise<GeocodedLocation> {
  const payload = await postJson('/api/geocode', { query })
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !isGeocodedLocation(payload.location)
  ) {
    throw new ApiError('The geocoding service returned an invalid location.')
  }
  return payload.location
}

export async function fetchRoutes(
  origin: RouteCoordinate,
  destination: RouteCoordinate,
): Promise<RoutesResponse> {
  const payload = await postJson('/api/routes', { origin, destination })
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !Array.isArray(payload.routes) ||
    !payload.routes.every(isBackendRoute) ||
    !isRouteRecommendation(payload.recommendation)
  ) {
    throw new ApiError('The route service returned an invalid response.')
  }

  return {
    success: true,
    routes: payload.routes,
    recommendation: payload.recommendation,
  }
}
