import type { RouteOption } from '../types'

export interface EnvironmentalAssessment {
  score: number
  level: 'Lower' | 'Moderate' | 'Elevated'
  factors: string[]
}

export function assessRoute(route: RouteOption): EnvironmentalAssessment {
  const visibilityPenalty =
    route.visibilityKm < 5 ? 20 : route.visibilityKm < 8 ? 10 : 0
  const score = Math.min(
    100,
    Math.round(route.aqi * 0.55 + route.pm25 * 1.1 + visibilityPenalty),
  )

  return {
    score,
    level: score < 50 ? 'Lower' : score < 70 ? 'Moderate' : 'Elevated',
    factors: [
      `Demo AQI estimate of ${route.aqi}`,
      `Demo PM2.5 estimate of ${route.pm25} µg/m³`,
      `${route.visibilityKm} km estimated visibility`,
    ],
  }
}
