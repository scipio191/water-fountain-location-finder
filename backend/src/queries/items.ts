import { queryMany, queryOne, execute } from "../db.ts";

// Row types: match the column names the view/function returns
export interface FountainDetail {
  id: number;
  name: string | null;
  opening_hours: string | null;
  location: string | null;
  address: string | null;
  status_id: number | null;
  status: string | null;
}

// Shape sent to the frontend: the location text split into numbers for the map
export interface Fountain {
  id: number;
  name: string | null;
  lat: number;
  lng: number;
  address: string | null;
  openingHours: string | null;
  statusId: number | null;
  status: string | null;
}

// The database stores each location as text: "54.584965, -5.914849".
// Returns { lat, lng }, or null if the text isn't a valid coordinate pair.
export function parseLocation(location: string | null): { lat: number; lng: number } | null {
  if (!location) return null;
  const parts = location.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 2) return null;

  const [lat, lng] = parts;
  if (
    !Number.isFinite(lat) || lat < -90 || lat > 90 ||
    !Number.isFinite(lng) || lng < -180 || lng > 180
  ) {
    return null;
  }
  return { lat, lng };
}

// Converts database rows into the list the map uses.
// Rows without a usable location are skipped, with a warning in the console.
export function toFountains(rows: FountainDetail[]): Fountain[] {
  const fountains: Fountain[] = [];
  for (const row of rows) {
    const coords = parseLocation(row.location);
    if (!coords) {
      console.warn(`Skipping fountain ${row.id} (${row.name}): invalid location "${row.location}"`);
      continue;
    }
    fountains.push({
      id: row.id,
      name: row.name,
      lat: coords.lat,
      lng: coords.lng,
      address: row.address,
      openingHours: row.opening_hours,
      statusId: row.status_id,
      status: row.status,
    });
  }
  return fountains;
}

// Loads every fountain from the database.
export async function getFountains(): Promise<Fountain[]> {
  const rows = await queryMany<FountainDetail>(
    "SELECT * FROM fountains.fountain_details ORDER BY id"
  );
  return toFountains(rows);
}

// Great-circle distance in kilometres between two lat/lng points
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Fountains within `radiusKm` of a point, nearest first, each with
// `distanceKm` added (rounded to 2 decimal places).
export function findNearby(
  fountains: Fountain[],
  lat: number,
  lng: number,
  radiusKm: number
): (Fountain & { distanceKm: number })[] {
  return fountains
    .map((f) => ({ ...f, distanceKm: distanceKm(lat, lng, f.lat, f.lng) }))
    .filter((f) => f.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map((f) => ({ ...f, distanceKm: Math.round(f.distanceKm * 100) / 100 }));
}

export function updateFountainStatus(fountainId: number, statusId: number) {
  return queryOne<FountainDetail>(
    "SELECT * FROM fountains.update_fountain_status($1, $2)",
    [fountainId, statusId]
  );
}
