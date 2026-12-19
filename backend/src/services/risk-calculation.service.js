const DEFAULT_RISK_CONFIG = Object.freeze({
  weights: Object.freeze({
    visibility: 0.3,
    pm25: 0.15,
    pm10: 0.1,
    relativeHumidity: 0.075,
    dewPointSpread: 0.075,
    weatherCode: 0.21,
    windSpeed: 0.09,
  }),
  thresholds: Object.freeze({
    visibilityLowRiskMeters: 10000,
    visibilityHighRiskMeters: 1000,
    pm25HighRiskMicrogramsPerCubicMeter: 55,
    pm10HighRiskMicrogramsPerCubicMeter: 150,
    humidityLowRiskPercent: 70,
    dewPointSpreadLowRiskCelsius: 5,
    windLowRiskKmh: 30,
    windHighRiskKmh: 100,
    minimumDataCompletenessPercent: 50,
    minimumScorableSampleCoveragePercent: 50,
  }),
  categoryThresholds: Object.freeze({
    moderate: 25,
    high: 50,
    veryHigh: 75,
  }),
  weatherCodeRisk: Object.freeze({
    0: 0,
    1: 5,
    2: 10,
    3: 15,
    45: 75,
    48: 85,
    51: 25,
    53: 35,
    55: 45,
    56: 70,
    57: 80,
    61: 35,
    63: 50,
    65: 70,
    66: 85,
    67: 95,
    71: 35,
    73: 55,
    75: 75,
    77: 60,
    80: 40,
    81: 60,
    82: 80,
    85: 70,
    86: 90,
    95: 85,
    96: 95,
    99: 100,
  }),
  routeSelection: Object.freeze({
    risk: 0.7,
    distance: 0.15,
    duration: 0.15,
    averageRiskWithinRiskScore: 0.75,
    maximumRiskWithinRiskScore: 0.25,
  }),
});

function getRiskConfig(config) {
  const overrides = config || {};

  return {
    weights: {
      ...DEFAULT_RISK_CONFIG.weights,
      ...(overrides.weights || {}),
    },
    thresholds: {
      ...DEFAULT_RISK_CONFIG.thresholds,
      ...(overrides.thresholds || {}),
    },
    categoryThresholds: {
      ...DEFAULT_RISK_CONFIG.categoryThresholds,
      ...(overrides.categoryThresholds || {}),
    },
    weatherCodeRisk: {
      ...DEFAULT_RISK_CONFIG.weatherCodeRisk,
      ...(overrides.weatherCodeRisk || {}),
    },
    routeSelection: {
      ...DEFAULT_RISK_CONFIG.routeSelection,
      ...(overrides.routeSelection || {}),
    },
  };
}

function clamp(value) {
  return Math.min(100, Math.max(0, value));
}

function roundScore(value) {
  return value === null ? null : Math.round(value * 10) / 10;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function calculateIncreasingRisk(value, maximum) {
  if (!isFiniteNumber(value) || value < 0 || maximum <= 0) {
    return null;
  }

  return clamp((value / maximum) * 100);
}

function calculateVisibilityRisk(visibilityMeters, config) {
  if (
    !isFiniteNumber(visibilityMeters) ||
    visibilityMeters < 0 ||
    config.thresholds.visibilityLowRiskMeters <=
      config.thresholds.visibilityHighRiskMeters
  ) {
    return null;
  }

  const visibilityRisk =
    ((config.thresholds.visibilityLowRiskMeters - visibilityMeters) /
      (config.thresholds.visibilityLowRiskMeters -
        config.thresholds.visibilityHighRiskMeters)) *
    100;

  return clamp(visibilityRisk);
}

function calculateHumidityRisk(relativeHumidityPercent, config) {
  const lowRiskPercent = config.thresholds.humidityLowRiskPercent;
  if (
    !isFiniteNumber(relativeHumidityPercent) ||
    relativeHumidityPercent < 0 ||
    relativeHumidityPercent > 100 ||
    lowRiskPercent >= 100
  ) {
    return null;
  }

  return clamp(
    ((relativeHumidityPercent - lowRiskPercent) / (100 - lowRiskPercent)) * 100,
  );
}

function calculateDewPointSpreadRisk(weather, config) {
  if (
    !weather ||
    !isFiniteNumber(weather.temperatureCelsius) ||
    !isFiniteNumber(weather.dewPointCelsius) ||
    config.thresholds.dewPointSpreadLowRiskCelsius <= 0
  ) {
    return null;
  }

  const spread = weather.temperatureCelsius - weather.dewPointCelsius;
  return clamp(
    ((config.thresholds.dewPointSpreadLowRiskCelsius - spread) /
      config.thresholds.dewPointSpreadLowRiskCelsius) *
      100,
  );
}

function calculateWeatherCodeRisk(weatherCode, config) {
  if (
    !Number.isInteger(weatherCode) ||
    !Object.prototype.hasOwnProperty.call(config.weatherCodeRisk, weatherCode)
  ) {
    return null;
  }

  return config.weatherCodeRisk[weatherCode];
}

function calculateWindRisk(windSpeedKmh, config) {
  const lowRiskKmh = config.thresholds.windLowRiskKmh;
  const highRiskKmh = config.thresholds.windHighRiskKmh;
  if (
    !isFiniteNumber(windSpeedKmh) ||
    windSpeedKmh < 0 ||
    highRiskKmh <= lowRiskKmh
  ) {
    return null;
  }

  return clamp(((windSpeedKmh - lowRiskKmh) / (highRiskKmh - lowRiskKmh)) * 100);
}

function weightedAverage(values, weights) {
  let weightedTotal = 0;
  let availableWeight = 0;

  for (const [key, value] of Object.entries(values)) {
    const weight = weights[key];
    if (value !== null && isFiniteNumber(weight) && weight > 0) {
      weightedTotal += value * weight;
      availableWeight += weight;
    }
  }

  return availableWeight > 0 ? weightedTotal / availableWeight : null;
}

function classifyRisk(score, dataCompletenessPercent, config) {
  if (
    score === null ||
    dataCompletenessPercent <
      config.thresholds.minimumDataCompletenessPercent
  ) {
    return 'Insufficient Data';
  }

  if (score < config.categoryThresholds.moderate) {
    return 'Low';
  }

  if (score < config.categoryThresholds.high) {
    return 'Moderate';
  }

  if (score < config.categoryThresholds.veryHigh) {
    return 'High';
  }

  return 'Very High';
}

function calculateCoordinateRisk(sampledCoordinate, configOverrides) {
  const config = getRiskConfig(configOverrides);
  const weather =
    sampledCoordinate && sampledCoordinate.weather
      ? sampledCoordinate.weather
      : {};
  const airQuality =
    sampledCoordinate && sampledCoordinate.airQuality
      ? sampledCoordinate.airQuality
      : {};

  const factorScores = {
    visibility: calculateVisibilityRisk(weather.visibilityMeters, config),
    pm25: calculateIncreasingRisk(
      airQuality.pm25MicrogramsPerCubicMeter,
      config.thresholds.pm25HighRiskMicrogramsPerCubicMeter,
    ),
    pm10: calculateIncreasingRisk(
      airQuality.pm10MicrogramsPerCubicMeter,
      config.thresholds.pm10HighRiskMicrogramsPerCubicMeter,
    ),
    relativeHumidity: calculateHumidityRisk(
      weather.relativeHumidityPercent,
      config,
    ),
    dewPointSpread: calculateDewPointSpreadRisk(weather, config),
    weatherCode: calculateWeatherCodeRisk(weather.weatherCode, config),
    windSpeed: calculateWindRisk(weather.windSpeedKmh, config),
  };

  const availableFactorWeights = Object.entries(factorScores)
    .filter(([key, score]) => (
      score !== null &&
      isFiniteNumber(config.weights[key]) &&
      config.weights[key] > 0
    ));
  const availableWeight = availableFactorWeights.reduce(
    (total, [key]) => total + config.weights[key],
    0,
  );
  const totalWeight = Object.values(config.weights).reduce(
    (total, weight) => total + (isFiniteNumber(weight) && weight > 0 ? weight : 0),
    0,
  );
  const overallRiskScore =
    availableWeight > 0
      ? availableFactorWeights.reduce(
        (total, [key, score]) => total + score * config.weights[key],
        0,
      ) / availableWeight
      : null;
  const dataCompletenessPercent =
    totalWeight > 0 ? (availableWeight / totalWeight) * 100 : 0;

  factorScores.pollution = weightedAverage(
    { pm25: factorScores.pm25, pm10: factorScores.pm10 },
    { pm25: config.weights.pm25, pm10: config.weights.pm10 },
  );
  factorScores.humidityAndDewPoint = weightedAverage(
    {
      relativeHumidity: factorScores.relativeHumidity,
      dewPointSpread: factorScores.dewPointSpread,
    },
    {
      relativeHumidity: config.weights.relativeHumidity,
      dewPointSpread: config.weights.dewPointSpread,
    },
  );
  factorScores.weatherAndWind = weightedAverage(
    {
      weatherCode: factorScores.weatherCode,
      windSpeed: factorScores.windSpeed,
    },
    {
      weatherCode: config.weights.weatherCode,
      windSpeed: config.weights.windSpeed,
    },
  );

  for (const [key, score] of Object.entries(factorScores)) {
    factorScores[key] = roundScore(score);
  }

  const roundedRiskScore = roundScore(overallRiskScore);
  const roundedCompleteness = roundScore(dataCompletenessPercent);

  return {
    overallRiskScore: roundedRiskScore,
    riskLevel: classifyRisk(overallRiskScore, dataCompletenessPercent, config),
    dataCompletenessPercent: roundedCompleteness,
    factorScores,
  };
}

function parseDurationSeconds(duration) {
  if (isFiniteNumber(duration) && duration >= 0) {
    return duration;
  }

  if (typeof duration !== 'string') {
    return null;
  }

  const match = duration.match(/^(\d+(?:\.\d+)?)s$/);
  return match ? Number(match[1]) : null;
}

function normalizePenalty(value, minimum, maximum) {
  if (!isFiniteNumber(value) || value < 0) {
    return null;
  }

  if (minimum === maximum) {
    return 0;
  }

  return ((value - minimum) / (maximum - minimum)) * 100;
}

function compareRoutesBySelectionScore(left, right) {
  const scoreDifference =
    left.riskSummary.routeSelectionScore -
    right.riskSummary.routeSelectionScore;
  if (scoreDifference !== 0) {
    return scoreDifference;
  }

  const riskDifference =
    left.riskSummary.averageRiskScore - right.riskSummary.averageRiskScore;
  if (riskDifference !== 0) {
    return riskDifference;
  }

  const leftDuration = parseDurationSeconds(left.duration);
  const rightDuration = parseDurationSeconds(right.duration);
  if (leftDuration !== rightDuration) {
    return (leftDuration === null ? Infinity : leftDuration) -
      (rightDuration === null ? Infinity : rightDuration);
  }

  const leftDistance = isFiniteNumber(left.distanceMeters)
    ? left.distanceMeters
    : Infinity;
  const rightDistance = isFiniteNumber(right.distanceMeters)
    ? right.distanceMeters
    : Infinity;
  return leftDistance - rightDistance;
}

function addRouteRecommendation(routes, config) {
  const eligibleRoutes = routes.filter((route) => (
    route.riskSummary.averageRiskScore !== null &&
    route.riskSummary.maximumRiskScore !== null &&
    route.riskSummary.scoredSampleCoveragePercent >=
      config.thresholds.minimumScorableSampleCoveragePercent
  ));
  const distances = eligibleRoutes
    .map((route) => route.distanceMeters)
    .filter((distance) => isFiniteNumber(distance) && distance >= 0);
  const durations = eligibleRoutes
    .map((route) => parseDurationSeconds(route.duration))
    .filter((duration) => duration !== null);
  const minDistance = distances.length > 0 ? Math.min(...distances) : null;
  const maxDistance = distances.length > 0 ? Math.max(...distances) : null;
  const minDuration = durations.length > 0 ? Math.min(...durations) : null;
  const maxDuration = durations.length > 0 ? Math.max(...durations) : null;

  for (const route of routes) {
    route.riskSummary.routeSelectionScore = null;
  }

  for (const route of eligibleRoutes) {
    const { averageRiskScore, maximumRiskScore } = route.riskSummary;
    const combinedRisk =
      averageRiskScore * config.routeSelection.averageRiskWithinRiskScore +
      maximumRiskScore * config.routeSelection.maximumRiskWithinRiskScore;
    const components = [
      { weight: config.routeSelection.risk, score: combinedRisk },
    ];

    if (
      minDistance !== null &&
      isFiniteNumber(route.distanceMeters) &&
      route.distanceMeters >= 0
    ) {
      components.push({
        weight: config.routeSelection.distance,
        score: normalizePenalty(route.distanceMeters, minDistance, maxDistance),
      });
    }

    const duration = parseDurationSeconds(route.duration);
    if (minDuration !== null && duration !== null) {
      components.push({
        weight: config.routeSelection.duration,
        score: normalizePenalty(duration, minDuration, maxDuration),
      });
    }

    route.riskSummary.routeSelectionScore = roundScore(
      weightedAverage(
        Object.fromEntries(components.map((component, index) => [
          String(index),
          component.score,
        ])),
        Object.fromEntries(components.map((component, index) => [
          String(index),
          component.weight,
        ])),
      ),
    );
  }

  if (eligibleRoutes.length === 0) {
    return {
      routeNumber: null,
      selectionScore: null,
      message: 'Insufficient data to compare routes.',
      disclaimer: 'Environmental estimates are not a guarantee of safety.',
    };
  }

  const recommendedRoute = [...eligibleRoutes].sort(compareRoutesBySelectionScore)[0];
  return {
    routeNumber: recommendedRoute.routeNumber,
    selectionScore: recommendedRoute.riskSummary.routeSelectionScore,
    basis: 'Lowest estimated combined risk, distance, and duration score among eligible routes.',
    disclaimer: 'Environmental estimates are not a guarantee of safety.',
  };
}

function calculateRoutesRisk(routes, configOverrides) {
  const config = getRiskConfig(configOverrides);
  const assessedRoutes = routes.map((route) => {
    const coordinates = Array.isArray(route.sampledCoordinates)
      ? route.sampledCoordinates
      : [];
    const assessedCoordinates = coordinates.map((coordinate) => ({
      ...coordinate,
      riskAssessment: calculateCoordinateRisk(coordinate, config),
    }));
    const classifiableCoordinates = assessedCoordinates.filter((coordinate) => (
      coordinate.riskAssessment.overallRiskScore !== null &&
      coordinate.riskAssessment.dataCompletenessPercent >=
        config.thresholds.minimumDataCompletenessPercent
    ));
    const scores = classifiableCoordinates.map(
      (coordinate) => coordinate.riskAssessment.overallRiskScore,
    );
    const dataCompletenessPercent =
      assessedCoordinates.length > 0
        ? assessedCoordinates.reduce(
          (total, coordinate) =>
            total + coordinate.riskAssessment.dataCompletenessPercent,
          0,
        ) / assessedCoordinates.length
        : 0;
    const scoredSampleCoveragePercent =
      assessedCoordinates.length > 0
        ? (classifiableCoordinates.length / assessedCoordinates.length) * 100
        : 0;
    const averageRiskScore =
      scores.length > 0
        ? scores.reduce((total, score) => total + score, 0) / scores.length
        : null;
    const maximumRiskScore =
      scores.length > 0 ? Math.max(...scores) : null;
    const hasEnoughRouteData =
      averageRiskScore !== null &&
      scoredSampleCoveragePercent >=
        config.thresholds.minimumScorableSampleCoveragePercent;

    return {
      ...route,
      sampledCoordinates: assessedCoordinates,
      riskSummary: {
        averageRiskScore: roundScore(averageRiskScore),
        maximumRiskScore: roundScore(maximumRiskScore),
        riskLevel: hasEnoughRouteData
          ? classifyRisk(averageRiskScore, dataCompletenessPercent, config)
          : 'Insufficient Data',
        dataCompletenessPercent: roundScore(dataCompletenessPercent),
        classifiableSampleCount: classifiableCoordinates.length,
        sampleCount: assessedCoordinates.length,
        scoredSampleCoveragePercent: roundScore(scoredSampleCoveragePercent),
        routeSelectionScore: null,
      },
    };
  });

  return {
    routes: assessedRoutes,
    recommendation: addRouteRecommendation(assessedRoutes, config),
  };
}

module.exports = {
  calculateCoordinateRisk,
  calculateRoutesRisk,
  DEFAULT_RISK_CONFIG,
};
