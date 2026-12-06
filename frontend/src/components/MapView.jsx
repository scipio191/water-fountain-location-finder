import { useEffect, useRef, useState } from 'react'
import FountainMap from './FountainMap.jsx'
import { api } from '../services/api.js'

// How far around a searched starting location to look for fountains (km).
const SEARCH_RADIUS_KM = 5
// Status 1 is "Ok"; directions only go to working fountains automatically.
const WORKING_STATUS_ID = 1

export default function MapView() {
  const [fountains, setFountains] = useState([])
  const [address, setAddress] = useState('')
  const [searchLocation, setSearchLocation] = useState(null)
  const [selectedFountain, setSelectedFountain] = useState(null)
  const [status, setStatus] = useState('Loading fountains...')

  // Walking directions to the selected fountain
  const [directions, setDirections] = useState(null)
  const [directionsStatus, setDirectionsStatus] = useState('Search for a starting location to get directions')
  // Ignore responses from older requests if the user picks another fountain quickly
  const latestDirectionsRequest = useRef(0)

  // Load every fountain on first render.
  useEffect(() => {
    api
      .get('/fountains')
      .then((data) => {
        setFountains(data)
        setStatus(`${data.length} fountains`)
      })
      .catch((err) => setStatus(`Could not load fountains: ${err.message}`))
  }, [])

  // Fetch walking directions from `from` to `fountain` and show them.
  async function loadDirections(from, fountain) {
    const requestId = ++latestDirectionsRequest.current
    setDirections(null)
    setDirectionsStatus(`Getting directions to ${fountain.name}...`)

    try {
      const route = await api.get(
        `/directions?fromLat=${from.lat}&fromLng=${from.lng}&toLat=${fountain.lat}&toLng=${fountain.lng}`,
      )
      if (requestId !== latestDirectionsRequest.current) return
      setDirections({ ...route, fountainName: fountain.name })
      setDirectionsStatus('')
    } catch (err) {
      if (requestId !== latestDirectionsRequest.current) return
      setDirectionsStatus(`Could not get directions: ${err.message}`)
    }
  }

  // Starting location search: the backend geocodes the address, we load the
  // fountains near that point, then get directions to the nearest working one.
  async function handleSearch(event) {
    event.preventDefault()
    const query = address.trim()
    if (!query) return

    setStatus('Searching...')
    try {
      const location = await api.get(`/geocode?address=${encodeURIComponent(query)}`)
      const nearby = await api.get(
        `/fountains?lat=${location.lat}&lng=${location.lng}&radius=${SEARCH_RADIUS_KM}`,
      )
      const start = { lat: location.lat, lng: location.lng }

      setSearchLocation(start)
      setFountains(nearby)

      // `nearby` is sorted nearest first
      const nearest = nearby.find((f) => f.statusId === WORKING_STATUS_ID)
      if (nearest) {
        setSelectedFountain(nearest)
        setStatus(`Nearest working fountain: ${nearest.name} (${nearest.distanceKm} km away)`)
        loadDirections(start, nearest)
      } else {
        latestDirectionsRequest.current++
        setSelectedFountain(null)
        setDirections(null)
        setStatus(`No working fountains within ${SEARCH_RADIUS_KM} km of ${location.formattedAddress}`)
        setDirectionsStatus('No fountain to give directions to')
      }
    } catch (err) {
      // Shows the backend's reason, e.g. "No location found for that address"
      // or "GOOGLE_MAPS_SERVER_KEY is not set on the server".
      setStatus(`Search failed: ${err.message}`)
    }
  }

  // Clicking a marker after a search gives directions to that fountain instead.
  function handleSelect(fountain) {
    setSelectedFountain(fountain)
    if (fountain && searchLocation) {
      loadDirections(searchLocation, fountain)
    }
  }

  return (
    <section className="map-view">
      {/* Starting point search and the selected destination fountain. */}
      <div className="navigation-section">
        <div className="navigation-placeholder">
          <label className="navigation-label" htmlFor="starting-location">
            Starting Location
          </label>
          <form className="navigation-search" onSubmit={handleSearch}>
            <input
              id="starting-location"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter an address or place"
            />
            <button type="submit">Search</button>
          </form>
        </div>

        <div className="navigation-placeholder">
          <span className="navigation-label">
            Destination
          </span>
          <p>{selectedFountain ? selectedFountain.name : 'Select a fountain on the map'}</p>
        </div>
      </div>

      {/* Map and directions panels share the responsive layout. */}
      <div className="map-layout">
        <section className="map-panel">
          <h3>Map View</h3>
          <p className="map-status">{status}</p>

          <FountainMap
            fountains={fountains}
            center={searchLocation}
            searchLocation={searchLocation}
            selected={selectedFountain}
            onSelect={handleSelect}
            routePath={directions?.path ?? null}
          />
        </section>

        <section className="directions-section">
          <h3>Directions</h3>

          {directions ? (
            <div className="directions-content">
              {/* Route summary, then the turn-by-turn walking steps. */}
              <p className="directions-summary">
                Walk to <strong>{directions.fountainName}</strong>
                {directions.distanceText && <> · {directions.distanceText}</>}
                {directions.durationText && <> · {directions.durationText}</>}
              </p>
              <ol className="directions-steps">
                {directions.steps.map((step, i) => (
                  <li key={i}>
                    <span>{step.instruction}</span>
                    {step.distanceText && <span className="step-distance">{step.distanceText}</span>}
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="directions-placeholder">
              <p>{directionsStatus}</p>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
