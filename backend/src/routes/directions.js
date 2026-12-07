import { Router } from 'express'

const router = Router()

// Google's encoded polyline format -> [{ lat, lng }, ...]
// https://developers.google.com/maps/documentation/utilities/polylinealgorithm
export function decodePolyline(encoded) {
  const points = []
  let index = 0
  let lat = 0
  let lng = 0

  while (index < encoded.length) {
    for (const axis of ['lat', 'lng']) {
      let result = 0
      let shift = 0
      let byte
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20)
      const delta = result & 1 ? ~(result >> 1) : result >> 1
      if (axis === 'lat') lat += delta
      else lng += delta
    }
    points.push({ lat: lat / 1e5, lng: lng / 1e5 })
  }
  return points
}

function parseCoord(value, min, max) {
  const n = Number(value)
  return Number.isFinite(n) && n >= min && n <= max ? n : null
}

// GET /api/directions?fromLat=..&fromLng=..&toLat=..&toLng=..
// -> {
//      distanceMeters, distanceText, durationText,
//      path:  [{ lat, lng }, ...]         (line to draw on the map)
//      steps: [{ instruction, distanceText }, ...]
//    }
//
// Walking directions from the Google Routes API, called with the server key.
// Requires the Routes API to be enabled and allowed on the server key.
router.get('/', async (req, res, next) => {
  const fromLat = parseCoord(req.query.fromLat, -90, 90)
  const fromLng = parseCoord(req.query.fromLng, -180, 180)
  const toLat = parseCoord(req.query.toLat, -90, 90)
  const toLng = parseCoord(req.query.toLng, -180, 180)

  if ([fromLat, fromLng, toLat, toLng].includes(null)) {
    return res.status(400).json({ error: 'fromLat, fromLng, toLat and toLng must be valid coordinates' })
  }

  const key = process.env.GOOGLE_MAPS_SERVER_KEY
  if (!key) {
    return res.status(500).json({ error: 'GOOGLE_MAPS_SERVER_KEY is not set on the server' })
  }

  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        // Only ask for the fields we use (the Routes API requires a field mask)
        'X-Goog-FieldMask': [
          'routes.distanceMeters',
          'routes.duration',
          'routes.localizedValues',
          'routes.polyline.encodedPolyline',
          'routes.legs.steps.navigationInstruction',
          'routes.legs.steps.localizedValues',
        ].join(','),
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: fromLat, longitude: fromLng } } },
        destination: { location: { latLng: { latitude: toLat, longitude: toLng } } },
        travelMode: 'WALK',
        languageCode: 'en-GB',
        units: 'METRIC',
      }),
    })
    const data = await response.json()

    if (!response.ok) {
      // e.g. Routes API not enabled, or not allowed on this key.
      // Log Google's reason; don't send it to users.
      console.error('Directions failed:', data.error?.status, data.error?.message)
      return res.status(502).json({ error: 'Directions service error' })
    }

    const route = data.routes?.[0]
    if (!route?.polyline?.encodedPolyline) {
      return res.status(404).json({ error: 'No walking route found' })
    }

    const steps = (route.legs ?? []).flatMap((leg) => leg.steps ?? [])

    res.json({
      distanceMeters: route.distanceMeters ?? null,
      distanceText: route.localizedValues?.distance?.text ?? null,
      durationText: route.localizedValues?.duration?.text ?? null,
      path: decodePolyline(route.polyline.encodedPolyline),
      steps: steps
        .filter((step) => step.navigationInstruction?.instructions)
        .map((step) => ({
          instruction: step.navigationInstruction.instructions,
          distanceText: step.localizedValues?.distance?.text ?? null,
        })),
    })
  } catch (err) {
    next(err)
  }
})

export default router
