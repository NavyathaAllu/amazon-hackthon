function notFoundMiddleware(req, res) {
  res.status(404).json({
    success: false,
    message: 'API route not found',
  });
}

module.exports = notFoundMiddleware;
