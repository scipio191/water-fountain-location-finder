# My Project

Fullstack repo: a React frontend (Vite) and an Express backend, managed together
with npm workspaces.

# Code Owners
Tiernan Da Cruz,
Alanya Yildirim,
Matthew Tweed,
Harry Ross

## Structure

```
my-project/
├── frontend/              React app (Vite)
│   ├── public/            Static files served as-is
│   └── src/
│       ├── assets/        Images, fonts, icons
│       ├── components/    Reusable UI pieces
│       ├── hooks/         Custom React hooks
│       ├── pages/         Top-level views / routes
│       ├── services/      API client (talks to the backend)
│       └── styles/        Global CSS
├── backend/               Express API
│   └── src/
│       ├── routes/        One file per resource (items.js is an example)
│       └── server.js      App setup, API mounting, serves built frontend
├── package.json           Workspace root with combined scripts
├── .gitignore
└── README.md
```

## Getting started

Requires Node 20 or newer.

```bash
npm install     # installs frontend and backend dependencies in one go
npm run dev     # runs the API and the frontend together
```

- Frontend: http://localhost:5173
- API: http://localhost:3000 (try http://localhost:3000/api/health)

During development Vite proxies any `/api/...` request to the backend, so the
frontend just calls `fetch('/api/...')` with no CORS setup.

## Google Maps setup

The map needs two Google Maps API keys (see Google Cloud Console →
Google Maps Platform → Keys & Credentials):

| Key | Where it goes | Restrict to |
| --- | --- | --- |
| Server key | `backend/.env` as `GOOGLE_MAPS_SERVER_KEY` | Geocoding API (+ your server IP once deployed) |
| Browser key | `frontend/.env.local` as `VITE_GOOGLE_MAPS_API_KEY` | Maps JavaScript API + websites (`http://localhost:5173/*`, your domain) |

```bash
cp backend/.env.example backend/.env                # then fill in GOOGLE_MAPS_SERVER_KEY
cp frontend/.env.example frontend/.env.local        # then fill in VITE_GOOGLE_MAPS_API_KEY
```

Restart `npm run dev` after editing env files.

Endpoints:
- `GET /api/fountains` – all fountains; add `?lat=..&lng=..&radius=5` (km) for nearby ones, nearest first
- `GET /api/geocode?address=...` – `{ lat, lng, formattedAddress }` via the Geocoding API

The fountain data in `backend/src/routes/fountains.js` is sample data; swap it
for a database query that returns the same `{ id, name, lat, lng, description }` shape.

## Production

```bash
npm run build   # builds the frontend into frontend/dist
npm start       # Express serves the API and the built frontend on one port
```

## Scripts (run from the repo root)

| Command         | What it does                                      |
| --------------- | ------------------------------------------------- |
| `npm run dev`   | Start backend (auto-restart) and frontend together |
| `npm run build` | Build the frontend for production                 |
| `npm start`     | Run the backend, serving `frontend/dist` if built |

## Adding an API endpoint

1. Create `backend/src/routes/<resource>.js` exporting an Express `Router`.
2. Mount it in `backend/src/server.js`: `app.use('/api/<resource>', router)`.
3. Call it from the frontend via `api.get('/<resource>')` in `src/services/api.js`.
