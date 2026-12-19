const GOOGLE_ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const GOOGLE_ROUTES_FIELD_MASK =
  'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.routeLabels';

class GoogleRoutesError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'GoogleRoutesError';
    this.statusCode = statusCode;
  }
}

async function computeRoutes(origin, destination) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    throw new GoogleRoutesError('Google Routes API is not configured.', 503);
  }

  let response;
  try {
    response = await fetch(GOOGLE_ROUTES_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': GOOGLE_ROUTES_FIELD_MASK,
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: {
              latitude: origin.latitude,
              longitude: origin.longitude,
            },
          },
        },
        destination: {
          location: {
            latLng: {
              latitude: destination.latitude,
              longitude: destination.longitude,
            },
          },
        },
        travelMode: 'DRIVE',
        computeAlternativeRoutes: true,
        units: 'METRIC',
      }),
    });
  } catch {
    throw new GoogleRoutesError('Unable to connect to Google Routes API.', 502);
  }

  if (!response.ok) {
    throw new GoogleRoutesError('Google Routes API request failed.', 502);
  }

  try {
    return await response.json();
  } catch {
    throw new GoogleRoutesError('Google Routes API returned an invalid response.', 502);
  }
}

module.exports = { computeRoutes, GoogleRoutesError };
