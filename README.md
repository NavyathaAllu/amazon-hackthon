# Clear Route AI

## Architecture and features

- React, TypeScript, Vite, Tailwind CSS, React Router, MapLibre GL JS, and Recharts frontend.
- Express backend on port 5000.
- Mapbox forward geocoding converts user-entered places to coordinates.
- Google Routes returns driving routes; Open-Meteo supplies weather and air-quality readings for route samples.
- The backend calculates risk summaries and a route recommendation.
- The frontend shows returned routes, available measurements, risk coverage, and route recommendations. Navigation is an explicitly simulated route preview; turn-by-turn directions and GPS tracking are not available.

The frontend sends relative `/api` requests. Vite proxies these requests to
`http://localhost:5000` during development.

## API endpoints

### `GET /api/health`

Returns backend health status.

### `POST /api/geocode`

Converts one text query using Mapbox:

```http
POST /api/geocode
Content-Type: application/json

{"query":"Jubilee Hills, Hyderabad"}
```

The successful response contains `location.label`, `location.latitude`, and
`location.longitude`.

### `POST /api/routes`

Accepts geocoded coordinates and returns routes, sampled coordinates with
weather and air quality, per-sample risk assessments, route risk summaries,
and a recommendation:

```json
{
  "origin": { "latitude": 17.0, "longitude": 78.0 },
  "destination": { "latitude": 17.5, "longitude": 78.5 }
}
```

## Configure and run

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MAPBOX_ACCESS_TOKEN` and `GOOGLE_MAPS_API_KEY` in `backend/.env`.
   Enable Mapbox Geocoding and Google Routes API for the respective tokens.
   Keep both credentials out of frontend variables and source control.
3. Optionally copy the root `.env.example` to `.env` to configure
   `VITE_MAP_STYLE_URL`. This setting selects the MapLibre style; it is not an API secret.
4. In one terminal, run the backend from the `backend` directory:

   ```sh
   npm install
   npm run dev
   ```

5. In another terminal, run the frontend from the repository root:

   ```sh
   npm install
   npm run dev
   ```

Vite proxies `/api` requests to `http://localhost:5000`.

Open the frontend URL printed by Vite (normally `http://localhost:5173`).
Weather and air-quality provider errors are returned as unavailable sample
data; the risk service reports insufficient data rather than assigning
fabricated environmental values.

### Checks

Run backend tests from `backend/` with `npm test`. From the repository root,
run `npm run build` and `npm run lint` for frontend checks.
