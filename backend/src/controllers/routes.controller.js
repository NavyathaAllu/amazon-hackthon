const { computeRoutes, GoogleRoutesError } = require('../services/google-routes.service');
const {
  decodePolyline,
  PolylineError,
  sampleCoordinates,
} = require('../services/polyline.service');
const {
  fetchWeatherForCoordinates,
} = require('../services/weather.service');
const {
  fetchAirQualityForCoordinates,
} = require('../services/air-quality.service');
const {
  calculateRoutesRisk,
} = require('../services/risk-calculation.service');

function isValidCoordinate(coordinate) {
  return (
    coordinate !== null &&
    typeof coordinate === 'object' &&
    !Array.isArray(coordinate) &&
    typeof coordinate.latitude === 'number' &&
    Number.isFinite(coordinate.latitude) &&
    coordinate.latitude >= -90 &&
    coordinate.latitude <= 90 &&
    typeof coordinate.longitude === 'number' &&
    Number.isFinite(coordinate.longitude) &&
    coordinate.longitude >= -180 &&
    coordinate.longitude <= 180
  );
}

function getSampledCoordinates(encodedPolyline) {
  try {
    return { sampledCoordinates: sampleCoordinates(decodePolyline(encodedPolyline)) };
  } catch (error) {
    if (!(error instanceof PolylineError)) {
      throw error;
    }

    return {
      sampledCoordinates: [],
      polylineError: error.message,
    };
  }
}

async function getRoutes(req, res, next) {
  const { origin, destination } = req.body || {};

  if (!isValidCoordinate(origin) || !isValidCoordinate(destination)) {
    return res.status(400).json({
      success: false,
      message: 'Origin and destination must include valid latitude and longitude coordinates.',
    });
  }

  try {
    const data = await computeRoutes(origin, destination);
    const routes = (data.routes || []).map((route, index) => {
      const encodedPolyline = route.polyline && route.polyline.encodedPolyline;

      return {
        routeNumber: index + 1,
        distanceMeters: route.distanceMeters,
        distanceKilometers: route.distanceMeters / 1000,
        duration: route.duration,
        encodedPolyline,
        routeLabel: route.routeLabels && route.routeLabels[0],
        ...getSampledCoordinates(encodedPolyline),
      };
    });

    const allSampledCoordinates = routes.flatMap((route) => route.sampledCoordinates);
    const weatherResults = await fetchWeatherForCoordinates(allSampledCoordinates);
    const airQualityResults = await fetchAirQualityForCoordinates(allSampledCoordinates);
    let weatherResultIndex = 0;
    let airQualityResultIndex = 0;
    const routesWithWeather = routes.map((route) => ({
      ...route,
      sampledCoordinates: route.sampledCoordinates.map((coordinate) => {
        const weatherResult = weatherResults[weatherResultIndex] || {
          weather: null,
          error: 'Weather data is unavailable.',
        };
        const airQualityResult = airQualityResults[airQualityResultIndex] || {
          airQuality: null,
          error: 'Air-quality data is unavailable.',
        };
        weatherResultIndex += 1;
        airQualityResultIndex += 1;

        return {
          ...coordinate,
          weather: weatherResult.weather,
          ...(weatherResult.error ? { weatherError: weatherResult.error } : {}),
          airQuality: airQualityResult.airQuality,
          ...(airQualityResult.error
            ? { airQualityError: airQualityResult.error }
            : {}),
        };
      }),
    }));

    const riskResults = calculateRoutesRisk(routesWithWeather);
    return res.json({ success: true, ...riskResults });
  } catch (error) {
    if (error instanceof GoogleRoutesError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return next(error);
  }
}

module.exports = { getRoutes };
