const assert = require('node:assert/strict');
const test = require('node:test');

const { geocode } = require('../src/controllers/geocoding.controller');

function createResponse() {
  return {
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
}

async function withMockFetch(mockFetch, callback) {
  const originalFetch = global.fetch;
  const originalAccessToken = process.env.MAPBOX_ACCESS_TOKEN;
  global.fetch = mockFetch;
  process.env.MAPBOX_ACCESS_TOKEN = 'test-only-not-a-real-token';

  try {
    await callback();
  } finally {
    global.fetch = originalFetch;
    if (originalAccessToken === undefined) {
      delete process.env.MAPBOX_ACCESS_TOKEN;
    } else {
      process.env.MAPBOX_ACCESS_TOKEN = originalAccessToken;
    }
  }
}

test('geocodes a valid query and returns Mapbox coordinates as latitude/longitude', async () => {
  let requestUrl;

  await withMockFetch(async (url) => {
    requestUrl = new URL(url);
    return {
      ok: true,
      json: async () => ({
        features: [{
          geometry: { coordinates: [78.407, 17.432] },
          properties: { full_address: 'Jubilee Hills, Hyderabad, India' },
        }],
      }),
    };
  }, async () => {
    const response = createResponse();
    await geocode({ body: { query: '  Jubilee Hills, Hyderabad  ' } }, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, {
      success: true,
      location: {
        label: 'Jubilee Hills, Hyderabad, India',
        latitude: 17.432,
        longitude: 78.407,
      },
    });
  });

  assert.equal(requestUrl.hostname, 'api.mapbox.com');
  assert.equal(requestUrl.pathname, '/search/geocode/v6/forward');
  assert.equal(requestUrl.searchParams.get('q'), 'Jubilee Hills, Hyderabad');
  assert.equal(
    requestUrl.searchParams.get('access_token'),
    'test-only-not-a-real-token',
  );
  assert.equal(requestUrl.searchParams.get('limit'), '1');
});

test('rejects empty or oversized queries without contacting Mapbox', async () => {
  let requestCount = 0;
  const response = createResponse();

  await withMockFetch(async () => {
    requestCount += 1;
    return { ok: true, json: async () => ({ features: [] }) };
  }, async () => {
    await geocode({ body: { query: '   ' } }, response);
    assert.equal(response.statusCode, 400);
    assert.match(response.body.message, /non-empty string/);

    const oversizedResponse = createResponse();
    await geocode(
      { body: { query: 'a'.repeat(257) } },
      oversizedResponse,
    );
    assert.equal(oversizedResponse.statusCode, 400);
    assert.equal(requestCount, 0);
  });
});

test('returns a not-found response when Mapbox has no matching features', async () => {
  await withMockFetch(async () => ({
    ok: true,
    json: async () => ({ features: [] }),
  }), async () => {
    const response = createResponse();
    await geocode({ body: { query: 'Somewhere nonexistent' } }, response);

    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.body, {
      success: false,
      message: 'No location found for "Somewhere nonexistent".',
    });
  });
});

test('returns a configuration error when the Mapbox token is missing', async () => {
  const originalAccessToken = process.env.MAPBOX_ACCESS_TOKEN;
  delete process.env.MAPBOX_ACCESS_TOKEN;

  try {
    const response = createResponse();
    await geocode({ body: { query: 'Hyderabad' } }, response);

    assert.equal(response.statusCode, 503);
    assert.deepEqual(response.body, {
      success: false,
      message: 'Mapbox geocoding is not configured.',
    });
  } finally {
    if (originalAccessToken !== undefined) {
      process.env.MAPBOX_ACCESS_TOKEN = originalAccessToken;
    }
  }
});

test('returns a gateway error when Mapbox rejects the request', async () => {
  await withMockFetch(async () => ({ ok: false, status: 401 }), async () => {
    const response = createResponse();
    await geocode({ body: { query: 'Hyderabad' } }, response);

    assert.equal(response.statusCode, 502);
    assert.deepEqual(response.body, {
      success: false,
      message: 'Mapbox geocoding request failed (HTTP 401).',
    });
  });
});
