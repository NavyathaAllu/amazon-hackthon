const express = require('express');
const healthRoutes = require('./routes/health.routes');
const geocodingRoutes = require('./routes/geocoding.routes');
const routesRoutes = require('./routes/routes.routes');
const notFoundMiddleware = require('./middleware/not-found.middleware');

const app = express();

app.use(express.json());
app.use('/api', healthRoutes);
app.use('/api', geocodingRoutes);
app.use('/api', routesRoutes);
app.use('/api', notFoundMiddleware);

module.exports = app;
