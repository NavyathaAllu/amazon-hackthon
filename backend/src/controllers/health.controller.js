function getHealth(req, res) {
  res.json({
    success: true,
    message: 'Clear Route backend is running',
  });
}

module.exports = { getHealth };
