import type { BackendRoute, SampledRouteCoordinate } from '../types'

const routeColors = ['#3478d4', '#168b78', '#e39a32', '#8064b2']

export function getRouteColor(routeNumber: number) {
  return routeColors[(routeNumber - 1) % routeColors.length]
}

export function getRouteName(
  route: BackendRoute,
  index: number,
  recommendedRouteNumber: number | null,
) {
  if (route.routeNumber === recommendedRouteNumber) return 'Recommended route'
  if (route.routeLabel === 'DEFAULT_ROUTE') return 'Main route'
  return `Alternative route ${index + 1}`
}

export function getRouteTag(
  route: BackendRoute,
  recommendedRouteNumber: number | null,
) {
  if (route.routeNumber === recommendedRouteNumber) return 'RECOMMENDED'
  return route.routeLabel?.replaceAll('_', ' ') || `ROUTE ${route.routeNumber}`
}

export function formatDuration(duration: string) {
  const seconds = getDurationSeconds(duration)
  if (seconds === null) return 'Unavailable'

  const totalMinutes = Math.round(seconds / 60)
  if (totalMinutes < 60) return `${totalMinutes} min`

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`
}

export function getDurationSeconds(duration: string) {
  const match = /^(\d+(?:\.\d+)?)s$/.exec(duration)
  return match ? Number(match[1]) : null
}

export function averageMetric(
  samples: SampledRouteCoordinate[],
  select: (sample: SampledRouteCoordinate) => number | null | undefined,
) {
  const values = samples
    .map(select)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))

  if (values.length === 0) return null
  return values.reduce((total, value) => total + value, 0) / values.length
}

export function getAverageAqi(samples: SampledRouteCoordinate[]) {
  const usAqi = averageMetric(samples, (sample) => sample.airQuality?.usAqi)
  if (usAqi !== null) return { value: usAqi, label: 'US AQI' }

  const europeanAqi = averageMetric(samples, (sample) => sample.airQuality?.europeanAqi)
  return { value: europeanAqi, label: 'European AQI' }
}

export function formatMeasurement(
  value: number | null,
  digits = 1,
  suffix = '',
) {
  return value === null ? 'Unavailable' : `${value.toFixed(digits)}${suffix}`
}

export function getRiskClass(riskLevel: string) {
  switch (riskLevel.toLowerCase()) {
    case 'low':
      return 'risk-low'
    case 'moderate':
      return 'risk-medium'
    case 'high':
    case 'very high':
      return 'risk-high'
    default:
      return 'risk-unknown'
  }
}

export function getWeatherDescription(weatherCode: number | null) {
  if (weatherCode === null) return 'Unavailable'

  const descriptions: Record<number, string> = {
    0: 'Clear',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Thunderstorm with heavy hail',
  }
  return descriptions[weatherCode] ?? `Weather code ${weatherCode}`
}
