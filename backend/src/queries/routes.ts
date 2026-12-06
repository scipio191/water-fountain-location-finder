import { Router } from "express";
import { getFountains, updateFountainStatus } from "./items.ts";

const router = Router();

// Great-circle distance in kilometres between two lat/lng points
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// GET /api/fountains                         -> all fountains
// GET /api/fountains?lat=..&lng=..&radius=2  -> fountains within `radius` km
//                                               (default 5), nearest first
router.get("/", async (req, res) => {
  const { lat, lng, radius } = req.query;
  const filterByDistance = lat !== undefined || lng !== undefined;

  const latNum = Number(lat);
  const lngNum = Number(lng);
  const radiusKm = radius === undefined ? 5 : Number(radius);

  if (
    filterByDistance && (
      !Number.isFinite(latNum) || latNum < -90 || latNum > 90 ||
      !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180 ||
      !Number.isFinite(radiusKm) || radiusKm <= 0
    )
  ) {
    return res.status(400).json({ error: "lat, lng and radius must be valid numbers" });
  }

  let fountains;
  try {
    fountains = await getFountains();
  } catch (err: any) {
    // Usually: database container not running, or DATABASE_URL wrong.
    // A refused connection to "localhost" fails on both IPv6 and IPv4 and arrives as
    // an AggregateError with an empty message, so fall back to the code / inner errors.
    const reason =
      err.message ||
      err.errors?.map((e: any) => e.message).join("; ") ||
      err.code ||
      String(err);
    console.error("Could not load fountains from the database:", reason);
    return res.status(503).json({ error: "Could not reach the fountain database" });
  }

  if (!filterByDistance) {
    return res.json(fountains);
  }

  const nearby = fountains
    .map((f) => ({ ...f, distanceKm: distanceKm(latNum, lngNum, f.lat, f.lng) }))
    .filter((f) => f.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map((f) => ({ ...f, distanceKm: Math.round(f.distanceKm * 100) / 100 }));

  res.json(nearby);
});

// PATCH /api/fountains/:id/status   body: { "statusId": 3 }
router.patch("/:id/status", async (req, res) => {
  const fountainId = Number(req.params.id);
  const statusId = Number(req.body?.statusId);

  if (!Number.isInteger(fountainId) || !Number.isInteger(statusId)) {
    return res.status(400).json({ error: "id and statusId must be integers" });
  }

  try {
    const fountain = await updateFountainStatus(fountainId, statusId);
    if (!fountain) return res.status(404).json({ error: "Fountain not found" });
    res.json(fountain);
  } catch (err: any) {
    if (err.code === "23503") {
      // foreign key violation: that status id doesn't exist
      return res.status(400).json({ error: "Invalid status" });
    }
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

export default router;
