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
│       ├── routes/        One file per resource (fountains.js, geocode.js, ...)
│       ├── queries/       Fountain database queries and the /api/fountains routes (TypeScript)
│       ├── db.ts          Postgres connection (reads DATABASE_URL)
│       └── server.js      App setup, API mounting, serves built frontend
├── package.json           Workspace root with combined scripts
├── .gitignore
└── README.md
```

## Getting started

Requires Node 22.18 or newer (the backend runs its `.ts` files directly with Node's built-in TypeScript support).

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
| Server key | `backend/.env` as `GOOGLE_MAPS_SERVER_KEY` | Geocoding API, Routes API (+ your server IP once deployed) |
| Browser key | `frontend/.env.local` as `VITE_GOOGLE_MAPS_API_KEY` | Maps JavaScript API + websites (`http://localhost:5173/*`, your domain) |

```bash
cp backend/.env.example backend/.env                # then fill in GOOGLE_MAPS_SERVER_KEY
cp frontend/.env.example frontend/.env.local        # then fill in VITE_GOOGLE_MAPS_API_KEY
```

Restart `npm run dev` after editing env files.

Endpoints:
- `GET /api/fountains` – all fountains; add `?lat=..&lng=..&radius=5` (km) for nearby ones, nearest first
- `GET /api/geocode?address=...` – `{ lat, lng, formattedAddress }` via the Geocoding API
- `GET /api/directions?fromLat=..&fromLng=..&toLat=..&toLng=..` – walking route via the Routes API:
  `{ distanceText, durationText, path: [{ lat, lng }], steps: [{ instruction, distanceText }] }`

## Fountain database

Fountain data comes from the Postgres database in the separate
`water-fountain-location-finder-db` project (the `fountains.fountain_details` view).
Start it before running the app:

```bash
cd ../water-fountain-location-finder-db
docker compose up -d
```

Then set `DATABASE_URL` in `backend/.env`. That project's compose file maps
Postgres to port **5433** on your machine:

```
DATABASE_URL=postgresql://postgres:secret@localhost:5433/appdb
```

The backend turns each row's `location` text (`"54.584965, -5.914849"`) into
numbers and returns a list of `{ id, name, lat, lng, address, openingHours, statusId, status }`.
Rows with a missing or malformed location are skipped and logged.

## Testing

The project has unit tests for the backend and frontend. They use Node's
built-in test runner, so there's nothing extra to install. Run them from the
repo root:

```bash
npm test                 # all tests
npm test -w backend      # backend only
npm test -w frontend     # frontend only
```

Each run ends with a summary (`# pass` / `# fail`); any failing test is listed
as `not ok` with the reason underneath.

The tests use fake versions of the database and Google's APIs, so they don't
need Docker, an API key or an internet connection.

| Location | What's tested |
| --- | --- |
| `backend/test/` | Location parsing, distance and nearby search, and the `/api/fountains`, `/api/geocode` and `/api/directions` routes |
| `frontend/src/utils/fountains.test.js` | List search and status filter, paging, and choosing the nearest working fountain |

To add a test, create a file ending in `.test.js` (in `backend/test/`, or next
to the code under `frontend/src/`); `npm test` picks it up automatically.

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
| `npm test`      | Run all unit tests (see [Testing](#testing))      |

## Adding an API endpoint

1. Create `backend/src/routes/<resource>.js` exporting an Express `Router`.
2. Mount it in `backend/src/server.js`: `app.use('/api/<resource>', router)`.
3. Call it from the frontend via `api.get('/<resource>')` in `src/services/api.js`.
