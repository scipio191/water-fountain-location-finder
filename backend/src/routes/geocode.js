import { Router } from 'express'

const router = Router()

// GET /api/geocode?address=Grafton Street, Dublin
// -> { lat, lng, formattedAddress }
//
// Calls the Google Geocoding API with the server key, so the key never
// reaches the browser. Requires the Geocoding API to be enabled on your
// Google Cloud project and allowed on the server key.
router.get('/', async (req, res, next) => {
  const address = req.query.address?.trim()
  if (!address) {
    return res.status(400).json({ error: 'address is required' })
  }

  const key = process.env.GOOGLE_MAPS_SERVER_KEY
  if (!key) {
    return res.status(500).json({ error: 'GOOGLE_MAPS_SERVER_KEY is not set on the server' })
  }

  try {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json')
    url.searchParams.set('address', address)
    url.searchParams.set('key', key)

    const response = await fetch(url)
    const data = await response.json()

    if (data.status === 'ZERO_RESULTS') {
      return res.status(404).json({ error: 'No location found for that address' })
    }

    if (data.status !== 'OK') {
      // REQUEST_DENIED, OVER_QUERY_LIMIT, etc. The error_message explains why
      // (e.g. API not enabled, key restricted). Log it, don't send it to users.
      console.error('Geocoding failed:', data.status, data.error_message)
      return res.status(502).json({ error: 'Geocoding service error' })
    }

    const result = data.results[0]
    res.json({
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng,
      formattedAddress: result.formatted_address,
    })
  } catch (err) {
    next(err)
  }
})

export default router
