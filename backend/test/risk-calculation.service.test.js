const assert = require('node:assert/strict');
const test = require('node:test');

const { getRoutes } = require('../src/controllers/routes.controller');
const {
  calculateCoordinateRisk,
  calculateRoutesRisk,
  DEFAULT_RISK_CONFIG,
} = require('../src/services/risk-calculation.service');

function createCoordinate(overrides) {
  const coordinateOverrides = overrides || {};

  return {
    latitude: 16.5,
    longitude: 81.5,
    weather: {
      visibilityMeters: 10000,
      relativeHumidityPercent: 50,
      temperatureCelsius: 20,
      dewPointCelsius: 10,
      weatherCode: 0,
      windSpeedKmh: 20,
      ...(coordinateOverrides.weather || {}),
    },
    airQuality: {
      pm25MicrogramsPerCubicMeter: 0,
      pm10MicrogramsPerCubicMeter: 0,
      ...(coordinateOverrides.airQuality || {}),
    },
  };
}

test('scores normal conditions as low risk with complete data', () => {
  const result = calculateCoordinateRisk(createCoordinate());

  assert.equal(result.overallRiskScore, 0);
  assert.equal(result.riskLevel, 'Low');
  assert.equal(result.dataCompletenessPercent, 100);
  assert.equal(result.factorScores.visibility, 0);
  assert.equal(result.factorScores.pollution, 0);
  assert.equal(result.factorScores.weatherAndWind, 0);
});

test('increases risk for poor visibility using the configured scale', () => {
  const result = calculateCoordinateRisk(
    createCoordinate({ weather: { visibilityMeters: 1000 } }),
  );

  assert.equal(result.factorScores.visibility, 100);
  assert.equal(result.overallRiskScore, 30);
  assert.equal(result.riskLevel, 'Moderate');
});

test('normalizes high PM2.5 and PM10 and combines their weighted risk', () => {
  const result = calculateCoordinateRisk(
    createCoordinate({
      airQuality: {
        pm25MicrogramsPerCubicMeter: 55,
        pm10MicrogramsPerCubicMeter: 150,
      },
    }),
  );

  assert.equal(result.factorScores.pm25, 100);
  assert.equal(result.factorScores.pm10, 100);
  assert.equal(result.factorScores.pollution, 100);
  assert.equal(result.overallRiskScore, 25);
});

test('does not treat missing data as zero risk and reports completeness', () => {
  const partialResult = calculateCoordinateRisk({
    weather: { visibilityMeters: 1000 },
    airQuality: { pm25MicrogramsPerCubicMeter: 55 },
  });
  const emptyResult = calculateCoordinateRisk({});

  assert.equal(partialResult.factorScores.visibility, 100);
  assert.equal(partialResult.factorScores.pm25, 100);
  assert.equal(partialResult.factorScores.pm10, null);
  assert.equal(partialResult.overallRiskScore, 100);
  assert.equal(partialResult.dataCompletenessPercent, 45);
  assert.equal(partialResult.riskLevel, 'Insufficient Data');
  assert.equal(emptyResult.overallRiskScore, null);
  assert.equal(emptyResult.dataCompletenessPercent, 0);
  assert.equal(emptyResult.riskLevel, 'Insufficient Data');
});

test('uses configurable thresholds and weights', () => {
  const result = calculateCoordinateRisk(
    createCoordinate({ weather: { visibilityMeters: 5000 } }),
    {
      thresholds: { visibilityLowRiskMeters: 5000 },
      weights: { visibility: 1 },
    },
  );

  assert.equal(result.factorScores.visibility, 0);
  assert.equal(result.overallRiskScore, 0);
  assert.equal(result.dataCompletenessPercent, 100);
  assert.ok(
    Math.abs(
      Object.values(DEFAULT_RISK_CONFIG.weights).reduce(
        (total, weight) => total + weight,
        0,
      ) - 1,
    ) < 1e-12,
  );
});

test('compares routes by estimated risk, distance, and duration', () => {
  const poorConditions = createCoordinate({
    weather: {
      visibilityMeters: 0,
      relativeHumidityPercent: 100,
      temperatureCelsius: 10,
      dewPointCelsius: 10,
      weatherCode: 99,
      windSpeedKmh: 100,
    },
    airQuality: {
      pm25MicrogramsPerCubicMeter: 100,
      pm10MicrogramsPerCubicMeter: 200,
    },
  });
  const goodConditions = createCoordinate();
  const result = calculateRoutesRisk([
    {
      routeNumber: 1,
      distanceMeters: 5000,
      duration: '600s',
      sampledCoordinates: [poorConditions],
    },
    {
      routeNumber: 2,
      distanceMeters: 10000,
      duration: '1200s',
      sampledCoordinates: [goodConditions],
    },
  ]);

  assert.equal(result.routes[0].riskSummary.averageRiskScore, 100);
  assert.equal(result.routes[0].riskSummary.maximumRiskScore, 100);
  assert.equal(result.routes[1].riskSummary.averageRiskScore, 0);
  assert.equal(result.recommendation.routeNumber, 2);
  assert.equal(result.routes[0].riskSummary.routeSelectionScore, 70);
  assert.equal(result.routes[1].riskSummary.routeSelectionScore, 30);
  assert.match(result.recommendation.disclaimer, /not a guarantee of safety/);
});

test('adds point risk, route summary, and recommendation to the routes response', async () => {
  const originalFetch = global.fetch;
  const originalApiKey = process.env.GOOGLE_MAPS_API_KEY;
  process.env.GOOGLE_MAPS_API_KEY = 'test-only-not-a-real-key';
  global.fetch = async (url) => {
    const requestUrl = String(url);

    if (requestUrl.includes('routes.googleapis.com')) {
      return {
        ok: true,
        json: async () => ({
          routes: [{
            distanceMeters: 100,
            duration: '30s',
            polyline: { encodedPolyline: '??' },
            routeLabels: ['DEFAULT_ROUTE'],
          }],
        }),
      };
    }

    if (requestUrl.includes('/v1/forecast')) {
      return {
        ok: true,
        json: async () => ({
          current: {
            visibility: 10000,
            relative_humidity_2m: 50,
            temperature_2m: 20,
            dew_point_2m: 10,
            weather_code: 0,
            wind_speed_10m: 20,
          },
        }),
      };
    }

    return {
      ok: true,
      json: async () => ({
        current: {
          pm2_5: 0,
          pm10: 0,
        },
      }),
    };
  };

  const response = {
    statusCode: 200,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  try {
    await getRoutes(
      {
        body: {
          origin: { latitude: 16.5449, longitude: 81.5212 },
          destination: { latitude: 16.5062, longitude: 80.648 },
        },
      },
      response,
      (error) => {
        throw error;
      },
    );

    const route = response.body.routes[0];
    assert.equal(response.statusCode, 200);
    assert.equal(route.sampledCoordinates[0].riskAssessment.riskLevel, 'Low');
    assert.equal(route.riskSummary.averageRiskScore, 0);
    assert.equal(response.body.recommendation.routeNumber, 1);
  } finally {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.GOOGLE_MAPS_API_KEY;
    } else {
      process.env.GOOGLE_MAPS_API_KEY = originalApiKey;
    }
  }
});
