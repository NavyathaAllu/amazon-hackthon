const assert = require('node:assert/strict');
const test = require('node:test');

const { getRoutes } = require('../src/controllers/routes.controller');
const {
  decodePolyline,
  PolylineError,
  sampleCoordinates,
} = require('../src/services/polyline.service');

test('decodes an encoded polyline at 1e5 precision', () => {
  assert.deepEqual(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [
    { latitude: 38.5, longitude: -120.2 },
    { latitude: 40.7, longitude: -120.95 },
    { latitude: 43.252, longitude: -126.453 },
  ]);
});

test('samples near each 10 km and always includes route endpoints', () => {
  const routeDistanceMeters = 30000;
  const endingCoordinate = {
    latitude: 0,
    longitude: (routeDistanceMeters / 6371000) * (180 / Math.PI),
  };
  const sampledCoordinates = sampleCoordinates(
    [{ latitude: 0, longitude: 0 }, endingCoordinate],
  );

  assert.equal(sampledCoordinates.length, 4);
  assert.deepEqual(sampledCoordinates[0], { latitude: 0, longitude: 0 });
  assert.deepEqual(sampledCoordinates[sampledCoordinates.length - 1], endingCoordinate);

  for (let index = 1; index < sampledCoordinates.length; index += 1) {
    const longitudeDifference =
      sampledCoordinates[index].longitude - sampledCoordinates[index - 1].longitude;
    const distanceMeters =
      (Math.PI / 180) * 6371000 * longitudeDifference;
    assert.ok(Math.abs(distanceMeters - 10000) < 0.01);
  }
});

test('rejects missing and malformed polylines and invalid sampling inputs', () => {
  for (const encodedPolyline of [undefined, null, '', '_', 'abc!']) {
    assert.throws(() => decodePolyline(encodedPolyline), PolylineError);
  }

  assert.throws(() => sampleCoordinates([]), PolylineError);
  assert.throws(
    () => sampleCoordinates([{ latitude: 0, longitude: 181 }]),
    PolylineError,
  );
  assert.throws(
    () => sampleCoordinates([{ latitude: 0, longitude: 0 }], 0),
    PolylineError,
  );
});

test('retains route details and reports invalid or missing polylines safely', async () => {
  const originalApiKey = process.env.GOOGLE_MAPS_API_KEY;
  const originalFetch = global.fetch;
  process.env.GOOGLE_MAPS_API_KEY = 'test-only-not-a-real-key';
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      routes: [
        {
          distanceMeters: 1000,
          duration: '60s',
          polyline: { encodedPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
          routeLabels: ['DEFAULT_ROUTE'],
        },
        {
          distanceMeters: 2000,
          duration: '120s',
          polyline: { encodedPolyline: '_' },
          routeLabels: ['FUEL_EFFICIENT'],
        },
        {
          distanceMeters: 3000,
          duration: '180s',
          routeLabels: [],
        },
      ],
    }),
  });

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

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.routes.length, 3);
    assert.equal(response.body.routes[0].routeNumber, 1);
    assert.equal(response.body.routes[0].distanceMeters, 1000);
    assert.equal(response.body.routes[0].sampledCoordinates.length > 0, true);
    assert.deepEqual(response.body.routes[1].sampledCoordinates, []);
    assert.equal(response.body.routes[1].polylineError, 'Encoded polyline is malformed.');
    assert.deepEqual(response.body.routes[2].sampledCoordinates, []);
    assert.equal(
      response.body.routes[2].polylineError,
      'Encoded polyline is missing or invalid.',
    );
  } finally {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.GOOGLE_MAPS_API_KEY;
    } else {
      process.env.GOOGLE_MAPS_API_KEY = originalApiKey;
    }
  }
});
