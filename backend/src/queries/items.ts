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

// Loads every fountain and converts it into the list the map uses.
// Rows without a usable location are skipped, with a warning in the console.
export async function getFountains(): Promise<Fountain[]> {
  const rows = await queryMany<FountainDetail>(
    "SELECT * FROM fountains.fountain_details ORDER BY id"
  );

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

export function updateFountainStatus(fountainId: number, statusId: number) {
  return queryOne<FountainDetail>(
    "SELECT * FROM fountains.update_fountain_status($1, $2)",
    [fountainId, statusId]
  );
}
