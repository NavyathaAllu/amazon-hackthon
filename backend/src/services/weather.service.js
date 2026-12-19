const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const CURRENT_WEATHER_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'dew_point_2m',
  'wind_speed_10m',
  'visibility',
  'cloud_cover',
  'weather_code',
];
const MAX_LOCATIONS_PER_REQUEST = 50;
const DEFAULT_TIMEOUT_MS = 8000;

class WeatherServiceError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WeatherServiceError';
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

function createWeatherUrl(coordinates) {
  const url = new URL(OPEN_METEO_URL);
  url.searchParams.set(
    'latitude',
    coordinates.map((coordinate) => coordinate.latitude.toFixed(5)).join(','),
  );
  url.searchParams.set(
    'longitude',
    coordinates.map((coordinate) => coordinate.longitude.toFixed(5)).join(','),
  );
  url.searchParams.set('current', CURRENT_WEATHER_FIELDS.join(','));
  url.searchParams.set('wind_speed_unit', 'kmh');

  return url;
}

async function requestWeatherBatch(coordinates, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(createWeatherUrl(coordinates), {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new WeatherServiceError('Weather provider request failed.');
    }

    let data;
    try {
      data = await response.json();
    } catch (error) {
      if (controller.signal.aborted) {
        throw error;
      }

      throw new WeatherServiceError('Weather provider returned an invalid response.');
    }

    if (Array.isArray(data)) {
      return data;
    }

    if (coordinates.length === 1 && data && typeof data === 'object') {
      return [data];
    }

    throw new WeatherServiceError('Weather provider returned an invalid response.');
  } catch (error) {
    if (error instanceof WeatherServiceError) {
      throw error;
    }

    if (
      controller.signal.aborted ||
      (error && error.name === 'AbortError')
    ) {
      throw new WeatherServiceError('Weather request timed out.');
    }

    throw new WeatherServiceError('Unable to connect to the weather provider.');
  } finally {
    clearTimeout(timeout);
  }
}

function numericValue(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizeWeather(locationResponse) {
  if (
    !locationResponse ||
    typeof locationResponse !== 'object' ||
    locationResponse.error === true ||
    !locationResponse.current ||
    typeof locationResponse.current !== 'object'
  ) {
    return {
      weather: null,
      error: 'Weather data is unavailable for this coordinate.',
    };
  }

  const current = locationResponse.current;
  return {
    weather: {
      temperatureCelsius: numericValue(current.temperature_2m),
      relativeHumidityPercent: numericValue(current.relative_humidity_2m),
      dewPointCelsius: numericValue(current.dew_point_2m),
      windSpeedKmh: numericValue(current.wind_speed_10m),
      visibilityMeters: numericValue(current.visibility),
      cloudCoverPercent: numericValue(current.cloud_cover),
      weatherCode: numericValue(current.weather_code),
    },
  };
}

function setBatchError(resultsByKey, coordinates, error) {
  for (const coordinate of coordinates) {
    resultsByKey.set(coordinateKey(coordinate), {
      weather: null,
      error: error.message,
    });
  }
}

async function fetchWeatherForCoordinates(
  coordinates,
  timeoutMs = DEFAULT_TIMEOUT_MS,
) {
  if (!Array.isArray(coordinates)) {
    throw new WeatherServiceError('Weather coordinates must be an array.');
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
    const batch = locations.slice(startIndex, startIndex + MAX_LOCATIONS_PER_REQUEST);

    let responses;
    try {
      responses = await requestWeatherBatch(batch, timeoutMs);
    } catch (error) {
      if (!(error instanceof WeatherServiceError)) {
        throw error;
      }

      setBatchError(resultsByKey, batch, error);
      continue;
    }

    batch.forEach((coordinate, index) => {
      const locationResponse = responses[index];
      resultsByKey.set(
        coordinateKey(coordinate),
        normalizeWeather(locationResponse),
      );
    });
  }

  return coordinateKeys.map((key) => {
    if (key === null) {
      return {
        weather: null,
        error: 'Weather coordinate is invalid.',
      };
    }

    return (
      resultsByKey.get(key) || {
        weather: null,
        error: 'Weather data is unavailable for this coordinate.',
      }
    );
  });
}

module.exports = { fetchWeatherForCoordinates, WeatherServiceError };
