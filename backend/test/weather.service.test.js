const assert = require('node:assert/strict');
const test = require('node:test');

const { getRoutes } = require('../src/controllers/routes.controller');
const {
  fetchWeatherForCoordinates,
} = require('../src/services/weather.service');

const coordinate = { latitude: 16.5449, longitude: 81.5212 };

function withMockFetch(mockFetch, callback) {
  const originalFetch = global.fetch;
  global.fetch = mockFetch;

  return Promise.resolve()
    .then(callback)
    .finally(() => {
      global.fetch = originalFetch;
    });
}

test('requests and maps the requested Open-Meteo current weather fields', async () => {
  let requestUrl;

  await withMockFetch(async (url) => {
    requestUrl = new URL(url);
    return {
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 19.5,
          relative_humidity_2m: 61,
          dew_point_2m: 11.2,
          wind_speed_10m: 14.4,
          visibility: 12000,
          cloud_cover: 35,
          weather_code: 2,
        },
      }),
    };
  }, async () => {
    const [result] = await fetchWeatherForCoordinates([coordinate]);

    assert.deepEqual(result, {
      weather: {
        temperatureCelsius: 19.5,
        relativeHumidityPercent: 61,
        dewPointCelsius: 11.2,
        windSpeedKmh: 14.4,
        visibilityMeters: 12000,
        cloudCoverPercent: 35,
        weatherCode: 2,
      },
    });
  });

  assert.equal(requestUrl.hostname, 'api.open-meteo.com');
  assert.equal(
    requestUrl.searchParams.get('current'),
    'temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,visibility,cloud_cover,weather_code',
  );
  assert.equal(requestUrl.searchParams.get('latitude'), '16.54490');
  assert.equal(requestUrl.searchParams.get('longitude'), '81.52120');
  assert.equal(requestUrl.searchParams.get('wind_speed_unit'), 'kmh');
});

test('deduplicates sampled coordinates and restores results to input order', async () => {
  let requestCount = 0;

  await withMockFetch(async (url) => {
    requestCount += 1;
    const requestedLatitudes = new URL(url)
      .searchParams.get('latitude')
      .split(',')
      .map(Number);

    return {
      ok: true,
      json: async () => requestedLatitudes.map((temperature) => ({
        current: { temperature_2m: temperature },
      })),
    };
  }, async () => {
    const results = await fetchWeatherForCoordinates([
      { latitude: 1, longitude: 2 },
      { latitude: 3, longitude: 4 },
      { latitude: 1, longitude: 2 },
    ]);

    assert.equal(requestCount, 1);
    assert.equal(results.length, 3);
    assert.equal(results[0].weather.temperatureCelsius, 1);
    assert.equal(results[1].weather.temperatureCelsius, 3);
    assert.deepEqual(results[2], results[0]);
  });
});

test('uses null for missing weather values and safely handles provider errors', async () => {
  await withMockFetch(async () => ({
    ok: true,
    json: async () => ({ current: { temperature_2m: 20 } }),
  }), async () => {
    const [result] = await fetchWeatherForCoordinates([coordinate]);
    assert.equal(result.weather.temperatureCelsius, 20);
    assert.equal(result.weather.relativeHumidityPercent, null);
    assert.equal(result.weather.visibilityMeters, null);
    assert.equal(result.error, undefined);
  });

  await withMockFetch(async () => ({ ok: false, status: 503 }), async () => {
    const [result] = await fetchWeatherForCoordinates([coordinate]);
    assert.equal(result.weather, null);
    assert.equal(result.error, 'Weather provider request failed.');
  });
});

test('handles timed-out weather requests without failing route data', async () => {
  await withMockFetch((_url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  }), async () => {
    const [result] = await fetchWeatherForCoordinates([coordinate], 5);
    assert.equal(result.weather, null);
    assert.equal(result.error, 'Weather request timed out.');
  });
});

test('attaches weather data to sampled coordinates without changing route data', async () => {
  const originalApiKey = process.env.GOOGLE_MAPS_API_KEY;
  process.env.GOOGLE_MAPS_API_KEY = 'test-only-not-a-real-key';

  try {
    await withMockFetch(async (url) => {
      if (String(url).includes('routes.googleapis.com')) {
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

      return {
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 22,
            relative_humidity_2m: 50,
            dew_point_2m: 11,
            wind_speed_10m: 8,
            visibility: 10000,
            cloud_cover: 10,
            weather_code: 1,
          },
        }),
      };
    }, async () => {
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

      assert.equal(response.statusCode, 200);
      assert.equal(response.body.routes[0].distanceMeters, 100);
      assert.equal(response.body.routes[0].sampledCoordinates.length, 1);
      assert.equal(
        response.body.routes[0].sampledCoordinates[0].weather.temperatureCelsius,
        22,
      );
    });
  } finally {
    if (originalApiKey === undefined) {
      delete process.env.GOOGLE_MAPS_API_KEY;
    } else {
      process.env.GOOGLE_MAPS_API_KEY = originalApiKey;
    }
  }
});
