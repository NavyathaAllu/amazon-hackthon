const express = require('express');
const { getRoutes } = require('../controllers/routes.controller');

const router = express.Router();

router.post('/routes', getRoutes);

module.exports = router;
