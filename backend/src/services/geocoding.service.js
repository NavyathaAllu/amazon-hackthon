const MAPBOX_GEOCODING_URL =
  'https://api.mapbox.com/search/geocode/v6/forward';
const DEFAULT_TIMEOUT_MS = 8000;

class MapboxGeocodingError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'MapboxGeocodingError';
    this.statusCode = statusCode;
  }
}

async function geocodeLocation(query, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const accessToken = process.env.MAPBOX_ACCESS_TOKEN;

  if (!accessToken || !accessToken.trim()) {
    throw new MapboxGeocodingError(
      'Mapbox geocoding is not configured.',
      503,
    );
  }

  const url = new URL(MAPBOX_GEOCODING_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('access_token', accessToken);
  url.searchParams.set('limit', '1');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted || (error && error.name === 'AbortError')) {
      throw new MapboxGeocodingError('Mapbox geocoding request timed out.', 504);
    }

    throw new MapboxGeocodingError(
      'Unable to connect to the Mapbox geocoding service.',
      502,
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new MapboxGeocodingError(
      `Mapbox geocoding request failed (HTTP ${response.status}).`,
      502,
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new MapboxGeocodingError(
      'Mapbox geocoding returned an invalid response.',
      502,
    );
  }

  if (!data || !Array.isArray(data.features)) {
    throw new MapboxGeocodingError(
      'Mapbox geocoding returned an invalid response.',
      502,
    );
  }

  if (data.features.length === 0) {
    return null;
  }

  const feature = data.features[0];
  const coordinates =
    feature && feature.geometry && feature.geometry.coordinates;
  const longitude = Array.isArray(coordinates) ? coordinates[0] : null;
  const latitude = Array.isArray(coordinates) ? coordinates[1] : null;

  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new MapboxGeocodingError(
      'Mapbox geocoding returned invalid coordinates.',
      502,
    );
  }

  const properties = feature.properties || {};
  return {
    label:
      (typeof properties.full_address === 'string' &&
        properties.full_address) ||
      (typeof properties.name === 'string' && properties.name) ||
      query,
    latitude,
    longitude,
  };
}

module.exports = { geocodeLocation, MapboxGeocodingError };
