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
│       ├── styles/        Global CSS
│       └── utils/         Pure helpers (+ their *.test.js unit tests)
├── backend/               Express API
│   ├── src/
│   │   ├── routes/        One file per resource (geocode.js, directions.js, ...)
│   │   ├── queries/       Fountain database queries and the /api/fountains routes (TypeScript)
│   │   ├── db.ts          Postgres connection (reads DATABASE_URL)
│   │   └── server.js      App setup, API mounting, serves built frontend
│   └── test/              Backend unit tests
├── package.json           Workspace root with combined scripts
├── .gitignore
└── README.md
```

## Getting started

The app needs two repos running side by side: this one (frontend + API) and
[`water-fountain-location-finder-db`](https://github.com/scipio191/water-fountain-location-finder-db),
which runs the Postgres database the fountain data comes from.

```
your-projects-folder/
├── water-fountain-location-finder/      ← this repo
└── water-fountain-location-finder-db/   ← the database
```

### Prerequisites

- **Node.js 22.18 or newer** – check with `node --version`. The backend runs its
  `.ts` files directly using Node's built-in TypeScript support, which older
  versions don't have.
- **Docker Desktop** (or Docker with the Compose plugin) – for the database.
  It must be running before you start the database.
- **Two Google Maps API keys** – a server key and a browser key. See
  [Google Maps keys](#google-maps-keys).

### First-time setup

**1. Clone both repos into the same folder**

```bash
git clone https://github.com/scipio191/water-fountain-location-finder.git
git clone https://github.com/scipio191/water-fountain-location-finder-db.git
```

**2. Start the database**

```bash
cd water-fountain-location-finder-db
docker compose up -d
docker compose ps
```

Wait until `docker compose ps` shows the `pg` container as **Up (healthy)**.
The first start creates the tables and loads 11 sample fountains in Belfast.
It publishes Postgres on port **5433** on your machine (not the usual 5432).

> **Windows:** if the logs show `$'\r': command not found`, the startup script
> was checked out with Windows line endings. See Troubleshooting in the
> [database README](https://github.com/scipio191/water-fountain-location-finder-db#troubleshooting).

**3. Configure the backend**

`backend/.env` is committed to the repo with every setting listed.
`DATABASE_URL` is already set for the local database:

```
DATABASE_URL=postgresql://postgres:secret@localhost:5433/appdb
```

Paste your **server** key after `GOOGLE_MAPS_SERVER_KEY=`.

> ⚠️ Because `backend/.env` is tracked by git, it shows as changed once your key
> is in it. **Never commit it with a key filled in.** Leave it unticked in the
> commit dialog, or run `git restore --staged backend/.env` if you staged it.

**4. Configure the frontend**

Put your **browser** key in a new file, `frontend/.env.local`, rather than in
the committed `frontend/.env`. Vite reads both, and `.env.local` is git-ignored,
so the key can't be committed by accident:

```
VITE_GOOGLE_MAPS_API_KEY=your-browser-key
```

**5. Install and run**

```bash
cd ../water-fountain-location-finder
npm install     # installs frontend and backend dependencies in one go
npm run dev     # runs the API and the frontend together
```

- App: http://localhost:5173
- API: http://localhost:3000

**6. Check everything is connected**

- http://localhost:3000/api/health returns `{"status":"ok", ...}` – the API is running.
- http://localhost:3000/api/fountains returns a list of 11 fountains – the API
  can reach the database.
- http://localhost:5173 shows the map with fountain markers, and searching an
  address (e.g. `Belfast City Hall`) draws walking directions to the nearest
  working fountain.

If any of these fail, see [Troubleshooting](#troubleshooting).

### Day to day

Start the database first, then the app:

```bash
# in water-fountain-location-finder-db
docker compose up -d

# in water-fountain-location-finder
npm run dev
```

If you stopped the database with `docker compose stop` (or not at all), it
starts again on its own whenever Docker Desktop starts, so you can skip the
first command. After `docker compose down` you need to run it again.

To stop:

- **The app:** press `Ctrl+C` in the terminal running `npm run dev`.
- **The database:** run `docker compose stop` (or `down`) in the db repo. Your
  data is kept either way; only `down -v` deletes it.

**After pulling changes to the db repo:**

| Changed folder | What to do |
| --- | --- |
| `startup/` (views, functions) | `docker compose restart db` – re-applied on every start, data kept |
| `initdb/` (tables, seed data) | `docker compose down -v` then `docker compose up -d` – **deletes all data** and rebuilds the database |

During development, Vite forwards any `/api/...` request from the frontend to
the backend, so the frontend just calls `fetch('/api/...')` with no CORS setup.

## Google Maps keys

Create both keys in Google Cloud Console → Google Maps Platform →
Keys & Credentials, on a project with billing enabled.

| Key | Where it goes | Application restriction | API restriction |
| --- | --- | --- | --- |
| Server key | `backend/.env` as `GOOGLE_MAPS_SERVER_KEY` | None in development; your server's IP once deployed | Geocoding API, Routes API |
| Browser key | `frontend/.env.local` as `VITE_GOOGLE_MAPS_API_KEY` | Websites: `http://localhost:5173/*` and your domain | Maps JavaScript API |

Don't swap them: a key restricted to websites is rejected for server-side
calls (`REQUEST_DENIED ... referer restrictions`). When you enable another
Google API, also tick it under the key's **API restrictions**.

Restart `npm run dev` after editing any env file.

## API endpoints

- `GET /api/health` – `{ status: "ok", time }`
- `GET /api/fountains` – all fountains as
  `{ id, name, lat, lng, address, openingHours, statusId, status }`; add
  `?lat=..&lng=..&radius=5` (km) for nearby ones, nearest first, each with `distanceKm`
- `PATCH /api/fountains/:id/status` – body `{ "statusId": 3 }`; updates a fountain's status
- `GET /api/geocode?address=...` – `{ lat, lng, formattedAddress }` via the Geocoding API
- `GET /api/directions?fromLat=..&fromLng=..&toLat=..&toLng=..` – walking route via the Routes API:
  `{ distanceText, durationText, path: [{ lat, lng }], steps: [{ instruction, distanceText }] }`

Fountain data comes from the database's `fountains.fountain_details` view. The
backend turns each row's `location` text (`"54.584965, -5.914849"`) into numbers;
rows with a missing or malformed location are skipped and logged. For the
tables, view and seed data, see the
[database README](https://github.com/scipio191/water-fountain-location-finder-db#data-model).

## Troubleshooting

Errors from the API appear in the terminal running `npm run dev` (lines
starting `[api]`), and in the status line above the map.

| What you see | Cause and fix |
| --- | --- |
| "Could not reach the fountain database" / `ECONNREFUSED ...:5433` | The database isn't running. Start Docker Desktop, then `docker compose up -d` in the db repo, and wait for **healthy** in `docker compose ps`. |
| `ECONNREFUSED ...:5432` | `DATABASE_URL` uses the wrong port; it must be **5433**. |
| `password authentication failed` or `database "appdb" does not exist` | `DATABASE_URL` doesn't match the db repo's `docker-compose.yaml`. Use the value in step 3. |
| `relation "fountains.fountain_details" does not exist` | The database's startup scripts failed. Check `docker compose logs db` in the db repo for an `ERROR:` line. |
| The db container keeps restarting with `$'\r': command not found` | Windows line endings in the db repo's startup script. See the db README's Troubleshooting section. |
| The backend won't start, with an error about the `.ts` extension | Node is older than 22.18. Update Node. |
| "GOOGLE_MAPS_SERVER_KEY is not set on the server" (HTTP 500) | The server key is missing from `backend/.env`. Pulling can reset this file to the committed blank version, so check it after merges. |
| `REQUEST_DENIED ... referer restrictions` | The key in `backend/.env` is restricted to websites. Use the server key, or set its application restriction to None. |
| "Directions service error" / `PERMISSION_DENIED` | The Routes API isn't enabled, or isn't ticked under the server key's API restrictions. |
| Grey map or "This page can't load Google Maps correctly" | Problem with the browser key. Open the browser console (F12) for Google's error: `RefererNotAllowedMapError` means `http://localhost:5173/*` is missing from the key's websites; `ApiNotActivatedMapError` means the Maps JavaScript API isn't enabled. |
| Map loads but has no markers | The API couldn't load fountains. Check the status line above the map, or open http://localhost:3000/api/fountains. |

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
