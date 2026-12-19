const assert = require('node:assert/strict');
const test = require('node:test');

const { getRoutes } = require('../src/controllers/routes.controller');
const {
  fetchAirQualityForCoordinates,
} = require('../src/services/air-quality.service');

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

test('requests and maps the requested Open-Meteo air-quality fields', async () => {
  let requestUrl;

  await withMockFetch(async (url) => {
    requestUrl = new URL(url);
    return {
      ok: true,
      json: async () => ({
        current: {
          pm2_5: 8.2,
          pm10: 12.5,
          nitrogen_dioxide: 4.1,
          ozone: 62,
          european_aqi: 24,
          us_aqi: 35,
        },
      }),
    };
  }, async () => {
    const [result] = await fetchAirQualityForCoordinates([coordinate]);

    assert.deepEqual(result, {
      airQuality: {
        pm25MicrogramsPerCubicMeter: 8.2,
        pm10MicrogramsPerCubicMeter: 12.5,
        nitrogenDioxideMicrogramsPerCubicMeter: 4.1,
        ozoneMicrogramsPerCubicMeter: 62,
        europeanAqi: 24,
        usAqi: 35,
      },
    });
  });

  assert.equal(requestUrl.hostname, 'air-quality-api.open-meteo.com');
  assert.equal(
    requestUrl.searchParams.get('current'),
    'pm2_5,pm10,nitrogen_dioxide,ozone,european_aqi,us_aqi',
  );
  assert.equal(requestUrl.searchParams.get('latitude'), '16.54490');
  assert.equal(requestUrl.searchParams.get('longitude'), '81.52120');
});

test('deduplicates coordinates and maps batched results back to input order', async () => {
  let requestCount = 0;

  await withMockFetch(async (url) => {
    requestCount += 1;
    const requestedLatitudes = new URL(url)
      .searchParams.get('latitude')
      .split(',')
      .map(Number);

    return {
      ok: true,
      json: async () => requestedLatitudes.map((pm25) => ({
        current: { pm2_5: pm25 },
      })),
    };
  }, async () => {
    const results = await fetchAirQualityForCoordinates([
      { latitude: 1, longitude: 2 },
      { latitude: 3, longitude: 4 },
      { latitude: 1, longitude: 2 },
    ]);

    assert.equal(requestCount, 1);
    assert.equal(results.length, 3);
    assert.equal(results[0].airQuality.pm25MicrogramsPerCubicMeter, 1);
    assert.equal(results[1].airQuality.pm25MicrogramsPerCubicMeter, 3);
    assert.deepEqual(results[2], results[0]);
  });
});

test('uses null for missing air-quality values', async () => {
  await withMockFetch(async () => ({
    ok: true,
    json: async () => ({ current: { pm2_5: 5 } }),
  }), async () => {
    const [result] = await fetchAirQualityForCoordinates([coordinate]);

    assert.equal(result.airQuality.pm25MicrogramsPerCubicMeter, 5);
    assert.equal(result.airQuality.pm10MicrogramsPerCubicMeter, null);
    assert.equal(result.airQuality.nitrogenDioxideMicrogramsPerCubicMeter, null);
    assert.equal(result.airQuality.europeanAqi, null);
    assert.equal(result.error, undefined);
  });
});

test('returns safe results for HTTP failures and timed-out requests', async () => {
  await withMockFetch(async () => ({ ok: false, status: 503 }), async () => {
    const [result] = await fetchAirQualityForCoordinates([coordinate]);
    assert.equal(result.airQuality, null);
    assert.equal(result.error, 'Air-quality provider request failed.');
  });

  await withMockFetch((_url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  }), async () => {
    const [result] = await fetchAirQualityForCoordinates([coordinate], 5);
    assert.equal(result.airQuality, null);
    assert.equal(result.error, 'Air-quality request timed out.');
  });
});

test('preserves route and weather data when air-quality fetching fails', async () => {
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

      if (String(url).includes('/v1/forecast')) {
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
      }

      return { ok: false, status: 503 };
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

      const sampledCoordinate = response.body.routes[0].sampledCoordinates[0];
      assert.equal(response.statusCode, 200);
      assert.equal(response.body.routes[0].distanceMeters, 100);
      assert.equal(sampledCoordinate.weather.temperatureCelsius, 22);
      assert.equal(sampledCoordinate.airQuality, null);
      assert.equal(
        sampledCoordinate.airQualityError,
        'Air-quality provider request failed.',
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
