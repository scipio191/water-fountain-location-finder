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

export function getFountains() {
  return queryMany<FountainDetail>("SELECT * FROM fountains.fountain_details");
}

export interface FountainDetail {
  id: number;
  name: string | null;
  opening_hours: string | null;
  location: string | null;
  address: string | null;
  status_id: number | null;
  status: string | null;
}

export function updateFountainStatus(fountainId: number, statusId: number) {
  return queryOne<FountainDetail>(
    "SELECT * FROM fountains.update_fountain_status($1, $2)",
    [fountainId, statusId]
  );
}
