const {
  geocodeLocation,
  MapboxGeocodingError,
} = require('../services/geocoding.service');

const MAX_QUERY_LENGTH = 256;

async function geocode(req, res, next) {
  const { query } = req.body || {};

  if (
    typeof query !== 'string' ||
    query.trim().length === 0 ||
    query.trim().length > MAX_QUERY_LENGTH
  ) {
    return res.status(400).json({
      success: false,
      message: `Query must be a non-empty string of at most ${MAX_QUERY_LENGTH} characters.`,
    });
  }

  const normalizedQuery = query.trim();

  try {
    const location = await geocodeLocation(normalizedQuery);
    if (!location) {
      return res.status(404).json({
        success: false,
        message: `No location found for "${normalizedQuery}".`,
      });
    }

    return res.json({ success: true, location });
  } catch (error) {
    if (error instanceof MapboxGeocodingError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return next(error);
  }
}

module.exports = { geocode };
