const POLYLINE_PRECISION = 1e5;
const EARTH_RADIUS_METERS = 6371000;
const DEFAULT_SAMPLE_INTERVAL_METERS = 10000;

class PolylineError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PolylineError';
  }
}

function decodeValue(encodedPolyline, state) {
  let result = 0;
  let shift = 0;
  let byte;

  do {
    if (state.index >= encodedPolyline.length) {
      throw new PolylineError('Encoded polyline is malformed.');
    }

    const characterCode = encodedPolyline.charCodeAt(state.index);
    state.index += 1;

    if (characterCode < 63 || characterCode > 126) {
      throw new PolylineError('Encoded polyline is malformed.');
    }

    byte = characterCode - 63;
    result += (byte & 0x1f) * (2 ** shift);
    shift += 5;

    if (shift > 35 && byte >= 0x20) {
      throw new PolylineError('Encoded polyline is malformed.');
    }
  } while (byte >= 0x20);

  return result % 2 === 1 ? -Math.floor(result / 2) - 1 : result / 2;
}

function decodePolyline(encodedPolyline) {
  if (typeof encodedPolyline !== 'string' || encodedPolyline.length === 0) {
    throw new PolylineError('Encoded polyline is missing or invalid.');
  }

  const coordinates = [];
  const state = { index: 0 };
  let latitude = 0;
  let longitude = 0;

  while (state.index < encodedPolyline.length) {
    latitude += decodeValue(encodedPolyline, state);
    longitude += decodeValue(encodedPolyline, state);

    const coordinate = {
      latitude: latitude / POLYLINE_PRECISION,
      longitude: longitude / POLYLINE_PRECISION,
    };

    if (
      coordinate.latitude < -90 ||
      coordinate.latitude > 90 ||
      coordinate.longitude < -180 ||
      coordinate.longitude > 180
    ) {
      throw new PolylineError('Encoded polyline contains invalid coordinates.');
    }

    coordinates.push(coordinate);
  }

  return coordinates;
}

function isValidCoordinate(coordinate) {
  return (
    coordinate !== null &&
    typeof coordinate === 'object' &&
    Number.isFinite(coordinate.latitude) &&
    coordinate.latitude >= -90 &&
    coordinate.latitude <= 90 &&
    Number.isFinite(coordinate.longitude) &&
    coordinate.longitude >= -180 &&
    coordinate.longitude <= 180
  );
}

function distanceBetweenCoordinates(start, end) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(end.latitude - start.latitude);
  const longitudeDifference = toRadians(end.longitude - start.longitude);
  const startLatitude = toRadians(start.latitude);
  const endLatitude = toRadians(end.latitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(startLatitude) * Math.cos(endLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;
  const boundedHaversine = Math.min(1, Math.max(0, haversine));

  return (
    2 *
    EARTH_RADIUS_METERS *
    Math.atan2(Math.sqrt(boundedHaversine), Math.sqrt(1 - boundedHaversine))
  );
}

function interpolateCoordinate(start, end, fraction) {
  if (fraction <= 0) {
    return start;
  }

  if (fraction >= 1) {
    return end;
  }

  let longitudeDifference = end.longitude - start.longitude;
  if (longitudeDifference > 180) {
    longitudeDifference -= 360;
  } else if (longitudeDifference < -180) {
    longitudeDifference += 360;
  }

  let longitude = start.longitude + longitudeDifference * fraction;
  if (longitude > 180) {
    longitude -= 360;
  } else if (longitude < -180) {
    longitude += 360;
  }

  return {
    latitude: start.latitude + (end.latitude - start.latitude) * fraction,
    longitude,
  };
}

function sampleCoordinates(
  coordinates,
  intervalMeters = DEFAULT_SAMPLE_INTERVAL_METERS,
) {
  if (
    !Array.isArray(coordinates) ||
    coordinates.length === 0 ||
    !coordinates.every(isValidCoordinate)
  ) {
    throw new PolylineError('Route coordinates are missing or invalid.');
  }

  if (!Number.isFinite(intervalMeters) || intervalMeters <= 0) {
    throw new PolylineError('Sampling interval must be a positive number.');
  }

  const sampledCoordinates = [coordinates[0]];
  let nextSampleDistance = intervalMeters;
  let distanceAlongRoute = 0;

  for (let index = 1; index < coordinates.length; index += 1) {
    const start = coordinates[index - 1];
    const end = coordinates[index];
    const segmentDistance = distanceBetweenCoordinates(start, end);

    if (segmentDistance === 0) {
      continue;
    }

    while (nextSampleDistance <= distanceAlongRoute + segmentDistance) {
      const distanceIntoSegment = nextSampleDistance - distanceAlongRoute;
      const fraction = distanceIntoSegment / segmentDistance;
      sampledCoordinates.push(interpolateCoordinate(start, end, fraction));
      nextSampleDistance += intervalMeters;
    }

    distanceAlongRoute += segmentDistance;
  }

  const endingCoordinate = coordinates[coordinates.length - 1];
  const lastSample = sampledCoordinates[sampledCoordinates.length - 1];
  if (
    lastSample.latitude === endingCoordinate.latitude &&
    lastSample.longitude === endingCoordinate.longitude
  ) {
    sampledCoordinates[sampledCoordinates.length - 1] = endingCoordinate;
  } else {
    sampledCoordinates.push(endingCoordinate);
  }

  return sampledCoordinates;
}

module.exports = { decodePolyline, PolylineError, sampleCoordinates };
