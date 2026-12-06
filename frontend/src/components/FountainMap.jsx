import { useEffect } from 'react'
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

// Draws the walking route as a line and zooms the map to fit it.
// path: [{ lat, lng }, ...] or null to remove the line.
function RoutePath({ path }) {
  const map = useMap()
  useEffect(() => {
    if (!map || !path?.length) return

    const line = new window.google.maps.Polyline({
      path,
      strokeColor: '#1e40af',
      strokeOpacity: 0.85,
      strokeWeight: 5,
      map,
    })

    const bounds = new window.google.maps.LatLngBounds()
    path.forEach((point) => bounds.extend(point))
    map.fitBounds(bounds, 60)

    // Remove the old line when the route changes or is cleared
    return () => line.setMap(null)
  }, [map, path])
  return null
}

// fountains: [{ id, name, lat, lng, address, openingHours, statusId, status, distanceKm? }]
// center:    { lat, lng } to move the map to, or null
// searchLocation: { lat, lng } to mark the searched address, or null
// selected:  the fountain whose info box is open, or null
// onSelect:  called with a fountain when its marker is clicked, or null when the box closes
// routePath: [{ lat, lng }, ...] walking route to draw, or null
export default function FountainMap({ fountains, center, searchLocation, selected, onSelect, routePath }) {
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
          style={{ width: '100%', height: '100%' }}
          defaultCenter={{ lat: 54.5964, lng:  -5.9300 }}
          defaultZoom={13}
          gestureHandling="greedy"
          disableDefaultUI={false}
        >
          <Recenter center={center} />
          <RoutePath path={routePath} />

          {searchLocation && (
            <AdvancedMarker position={searchLocation} title="Searched location">
              <Pin background="#d93025" borderColor="#a50e0e" glyphColor="#fff" />
            </AdvancedMarker>
          )}

          {fountains.map((f) => {
            // Status 1 is "Ok"; anything else (closed, maintenance, damaged) is greyed out.
            const working = f.statusId === 1
            return (
              <AdvancedMarker
                key={f.id}
                position={{ lat: f.lat, lng: f.lng }}
                title={f.name}
                onClick={() => onSelect(f)}
              >
                <Pin
                  background={working ? '#1a73e8' : '#9aa0a6'}
                  borderColor={working ? '#0b57d0' : '#70757a'}
                  glyphColor="#fff"
                />
              </AdvancedMarker>
            )
          })}

          {selected && (
            <InfoWindow
              position={{ lat: selected.lat, lng: selected.lng }}
              onCloseClick={() => onSelect(null)}
            >
              <strong>{selected.name}</strong>
              {selected.address && <div>{selected.address}</div>}
              {selected.openingHours && <div>Open: {selected.openingHours}</div>}
              {selected.status && <div>Status: {selected.status}</div>}
              {selected.distanceKm !== undefined && <div>{selected.distanceKm} km away</div>}
            </InfoWindow>
          )}
        </Map>
      </div>
    </APIProvider>
  )
}
