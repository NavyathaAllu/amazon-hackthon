const express = require('express');
const { geocode } = require('../controllers/geocoding.controller');

const router = express.Router();

router.post('/geocode', geocode);

module.exports = router;
