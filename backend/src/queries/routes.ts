import { Router } from "express";
import { getFountains, updateFountainStatus } from "./items.ts";

const router = Router();

// GET /api/fountains
router.get("/", async (_req, res) => {
  try {
    const fountains = await getFountains();
    res.json(fountains);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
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