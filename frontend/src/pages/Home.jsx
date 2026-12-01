import { useEffect, useState } from 'react'
import FountainMap from '../components/FountainMap.jsx'
import { api } from '../services/api.js'

export default function Home() {
  const [fountains, setFountains] = useState([])
  const [address, setAddress] = useState('')
  const [searchLocation, setSearchLocation] = useState(null)
  const [status, setStatus] = useState('Loading fountains...')

  // Load every fountain on first render
  useEffect(() => {
    api
      .get('/fountains')
      .then((data) => {
        setFountains(data)
        setStatus(`${data.length} fountains`)
      })
      .catch(() => setStatus('Could not load fountains (is the API running?)'))
  }, [])

  async function handleSearch(event) {
    event.preventDefault()
    const query = address.trim()
    if (!query) return

    setStatus('Searching...')
    try {
      // Backend turns the address into coordinates using the server key
      const location = await api.get(`/geocode?address=${encodeURIComponent(query)}`)
      const nearby = await api.get(`/fountains?lat=${location.lat}&lng=${location.lng}&radius=5`)

      setSearchLocation({ lat: location.lat, lng: location.lng })
      setFountains(nearby)
      setStatus(
        nearby.length
          ? `${nearby.length} fountains within 5 km of ${location.formattedAddress}`
          : `No fountains within 5 km of ${location.formattedAddress}`,
      )
    } catch {
      setStatus('Could not find that address')
    }
  }

  return (
    <section>
      <h2>Find a water fountain</h2>

      <form className="search" onSubmit={handleSearch}>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Enter an address or place"
          aria-label="Address"
        />
        <button type="submit">Search</button>
      </form>

      <p className="status">{status}</p>

      <FountainMap fountains={fountains} center={searchLocation} searchLocation={searchLocation} />
    </section>
  )
}
