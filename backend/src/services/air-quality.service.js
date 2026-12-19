const OPEN_METEO_AIR_QUALITY_URL =
  'https://air-quality-api.open-meteo.com/v1/air-quality';
const CURRENT_AIR_QUALITY_FIELDS = [
  'pm2_5',
  'pm10',
  'nitrogen_dioxide',
  'ozone',
  'european_aqi',
  'us_aqi',
];
const MAX_LOCATIONS_PER_REQUEST = 50;
const DEFAULT_TIMEOUT_MS = 8000;

class AirQualityServiceError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AirQualityServiceError';
  }
}

function isValidCoordinate(coordinate) {
  return (
    coordinate !== null &&
    typeof coordinate === 'object' &&
    !Array.isArray(coordinate) &&
    Number.isFinite(coordinate.latitude) &&
    coordinate.latitude >= -90 &&
    coordinate.latitude <= 90 &&
    Number.isFinite(coordinate.longitude) &&
    coordinate.longitude >= -180 &&
    coordinate.longitude <= 180
  );
}

function normalizeCoordinate(coordinate) {
  return {
    latitude: Number(coordinate.latitude.toFixed(5)),
    longitude: Number(coordinate.longitude.toFixed(5)),
  };
}

function coordinateKey(coordinate) {
  return `${coordinate.latitude.toFixed(5)},${coordinate.longitude.toFixed(5)}`;
}

function createAirQualityUrl(coordinates) {
  const url = new URL(OPEN_METEO_AIR_QUALITY_URL);
  url.searchParams.set(
    'latitude',
    coordinates.map((coordinate) => coordinate.latitude.toFixed(5)).join(','),
  );
  url.searchParams.set(
    'longitude',
    coordinates.map((coordinate) => coordinate.longitude.toFixed(5)).join(','),
  );
  url.searchParams.set('current', CURRENT_AIR_QUALITY_FIELDS.join(','));

  return url;
}

async function requestAirQualityBatch(coordinates, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(createAirQualityUrl(coordinates), {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new AirQualityServiceError('Air-quality provider request failed.');
    }

    let data;
    try {
      data = await response.json();
    } catch (error) {
      if (controller.signal.aborted) {
        throw error;
      }

      throw new AirQualityServiceError(
        'Air-quality provider returned an invalid response.',
      );
    }

    if (Array.isArray(data)) {
      return data;
    }

    if (coordinates.length === 1 && data && typeof data === 'object') {
      return [data];
    }

    throw new AirQualityServiceError(
      'Air-quality provider returned an invalid response.',
    );
  } catch (error) {
    if (error instanceof AirQualityServiceError) {
      throw error;
    }

    if (
      controller.signal.aborted ||
      (error && error.name === 'AbortError')
    ) {
      throw new AirQualityServiceError('Air-quality request timed out.');
    }

    throw new AirQualityServiceError(
      'Unable to connect to the air-quality provider.',
    );
  } finally {
    clearTimeout(timeout);
  }
}

function numericValue(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizeAirQuality(locationResponse) {
  if (
    !locationResponse ||
    typeof locationResponse !== 'object' ||
    locationResponse.error === true ||
    !locationResponse.current ||
    typeof locationResponse.current !== 'object'
  ) {
    return {
      airQuality: null,
      error: 'Air-quality data is unavailable for this coordinate.',
    };
  }

  const current = locationResponse.current;
  return {
    airQuality: {
      pm25MicrogramsPerCubicMeter: numericValue(current.pm2_5),
      pm10MicrogramsPerCubicMeter: numericValue(current.pm10),
      nitrogenDioxideMicrogramsPerCubicMeter: numericValue(
        current.nitrogen_dioxide,
      ),
      ozoneMicrogramsPerCubicMeter: numericValue(current.ozone),
      europeanAqi: numericValue(current.european_aqi),
      usAqi: numericValue(current.us_aqi),
    },
  };
}

function setBatchError(resultsByKey, coordinates, error) {
  for (const coordinate of coordinates) {
    resultsByKey.set(coordinateKey(coordinate), {
      airQuality: null,
      error: error.message,
    });
  }
}

async function fetchAirQualityForCoordinates(
  coordinates,
  timeoutMs = DEFAULT_TIMEOUT_MS,
) {
  if (!Array.isArray(coordinates)) {
    throw new AirQualityServiceError('Air-quality coordinates must be an array.');
  }

  const coordinateKeys = [];
  const uniqueCoordinates = new Map();

  for (const coordinate of coordinates) {
    if (!isValidCoordinate(coordinate)) {
      coordinateKeys.push(null);
      continue;
    }

    const normalized = normalizeCoordinate(coordinate);
    const key = coordinateKey(normalized);
    coordinateKeys.push(key);
    uniqueCoordinates.set(key, normalized);
  }

  const locations = Array.from(uniqueCoordinates.values());
  const resultsByKey = new Map();

  for (
    let startIndex = 0;
    startIndex < locations.length;
    startIndex += MAX_LOCATIONS_PER_REQUEST
  ) {
    const batch = locations.slice(
      startIndex,
      startIndex + MAX_LOCATIONS_PER_REQUEST,
    );

    let responses;
    try {
      responses = await requestAirQualityBatch(batch, timeoutMs);
    } catch (error) {
      if (!(error instanceof AirQualityServiceError)) {
        throw error;
      }

      setBatchError(resultsByKey, batch, error);
      continue;
    }

    batch.forEach((coordinate, index) => {
      resultsByKey.set(
        coordinateKey(coordinate),
        normalizeAirQuality(responses[index]),
      );
    });
  }

  return coordinateKeys.map((key) => {
    if (key === null) {
      return {
        airQuality: null,
        error: 'Air-quality coordinate is invalid.',
      };
    }

    return (
      resultsByKey.get(key) || {
        airQuality: null,
        error: 'Air-quality data is unavailable for this coordinate.',
      }
    );
  });
}

module.exports = {
  AirQualityServiceError,
  fetchAirQualityForCoordinates,
};
