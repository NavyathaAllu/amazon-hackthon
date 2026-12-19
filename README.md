# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
# ClearRoute AI — Hackathon Prototype

ClearRoute AI is a frontend-only environmental route intelligence prototype built with React, TypeScript, Vite, Tailwind CSS, MapLibre GL JS, Lucide React, and Recharts.

## Run locally

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, typically `http://localhost:5173`.

## Production build

```powershell
npm run build
```

## Demo behavior

- The four main pages are Journey Planning, Route Comparison, Environmental Analysis, and Navigation.
- Route, weather, AQI, PM2.5, PM10, visibility, and road figures are illustrative demo data.
- MapLibre loads its configured style. If network access or a style is unavailable, the app displays an attractive illustrated fallback.
- Navigation is simulated. It does not provide live turn-by-turn guidance or live environmental alerts.
- Optional map configuration is documented in `.env.example`.

## Map configuration

Copy `.env.example` to `.env.local` and set `VITE_MAP_STYLE_URL` to a valid MapLibre style URL if you want to use a hosted map style. Do not commit API keys or credentials.
