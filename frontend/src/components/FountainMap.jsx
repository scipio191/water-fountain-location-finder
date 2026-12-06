import { useEffect, useState } from 'react'
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps'

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY
// Advanced markers need a Map ID. DEMO_MAP_ID works for development;
// create a real one in Google Cloud (Map Management) for production.
const MAP_ID = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID'

// Moves the map when `center` changes (e.g. after an address search),
// while still letting the user pan and zoom freely.
function Recenter({ center }) {
  const map = useMap()
  useEffect(() => {
    if (map && center) {
      map.panTo(center)
      map.setZoom(15)
    }
  }, [map, center])
  return null
}

// fountains: [{ id, name, lat, lng, description?, distanceKm? }]
// center:    { lat, lng } to move the map to, or null
// searchLocation: { lat, lng } to mark the searched address, or null
export default function FountainMap({ fountains, center, searchLocation }) {
  const [selected, setSelected] = useState(null)

  if (!API_KEY) {
    return (
      <p className="map-error">
        Map unavailable: set VITE_GOOGLE_MAPS_API_KEY in frontend/.env.local and restart the dev server.
      </p>
    )
  }

  return (
    <APIProvider apiKey={API_KEY}>
      <div className="map-container">
        <Map
          mapId={MAP_ID}
          defaultCenter={{ lat: 54.5964, lng:  -5.9300 }}
          defaultZoom={13}
          gestureHandling="greedy"
          disableDefaultUI={false}
        >
          <Recenter center={center} />

          {searchLocation && (
            <AdvancedMarker position={searchLocation} title="Searched location">
              <Pin background="#d93025" borderColor="#a50e0e" glyphColor="#fff" />
            </AdvancedMarker>
          )}

          {fountains.map((f) => (
            <AdvancedMarker
              key={f.id}
              position={{ lat: f.lat, lng: f.lng }}
              title={f.name}
              onClick={() => setSelected(f)}
            >
              <Pin background="#1a73e8" borderColor="#0b57d0" glyphColor="#fff" />
            </AdvancedMarker>
          ))}

          {selected && (
            <InfoWindow
              position={{ lat: selected.lat, lng: selected.lng }}
              onCloseClick={() => setSelected(null)}
            >
              <strong>{selected.name}</strong>
              {selected.description && <div>{selected.description}</div>}
              {selected.distanceKm !== undefined && <div>{selected.distanceKm} km away</div>}
            </InfoWindow>
          )}
        </Map>
      </div>
    </APIProvider>
  )
}
