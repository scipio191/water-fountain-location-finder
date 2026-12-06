import { Router } from 'express'

const router = Router()

// Sample data so the map has something to show. Replace with a query against
// your fountain database when it's ready; keep the same response shape:
//   { id, name, lat, lng, description }
const fountains = [
  { id: 1, name: 'Sample fountain A', lat: 53.3498, lng: -6.2603, description: 'Placeholder location' },
  { id: 2, name: 'Sample fountain B', lat: 53.3438, lng: -6.2546, description: 'Placeholder location' },
  { id: 3, name: 'Sample fountain C', lat: 53.3561, lng: -6.2702, description: 'Placeholder location' },
]

// Great-circle distance in kilometres between two lat/lng points
function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// GET /api/fountains                         -> all fountains
// GET /api/fountains?lat=..&lng=..&radius=2  -> fountains within `radius` km
//                                               (default 5), nearest first
router.get('/', (req, res) => {
  const { lat, lng, radius } = req.query

  if (lat === undefined && lng === undefined) {
    return res.json(fountains)
  }

  const latNum = Number(lat)
  const lngNum = Number(lng)
  const radiusKm = radius === undefined ? 5 : Number(radius)

  if (
    !Number.isFinite(latNum) || latNum < -90 || latNum > 90 ||
    !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180 ||
    !Number.isFinite(radiusKm) || radiusKm <= 0
  ) {
    return res.status(400).json({ error: 'lat, lng and radius must be valid numbers' })
  }

  const nearby = fountains
    .map((f) => ({ ...f, distanceKm: distanceKm(latNum, lngNum, f.lat, f.lng) }))
    .filter((f) => f.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map((f) => ({ ...f, distanceKm: Math.round(f.distanceKm * 100) / 100 }))

  res.json(nearby)
})

export default router
