import { Router } from "express";
import { findNearby, getFountains, updateFountainStatus } from "./items.ts";

const router = Router();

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

  res.json(findNearby(fountains, latNum, lngNum, radiusKm));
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
