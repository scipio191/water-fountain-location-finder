export default function MapView() {
  return (
    <section className="map-view">
      {/* Static starting point and destination placeholders. */}
      <div className="navigation-section">
        <div className="navigation-placeholder">
          <span className="navigation-label">
            Starting Location
          </span>
          <p>Navigate From</p>
        </div>

        <div className="navigation-placeholder">
          <span className="navigation-label">
            Destination
          </span>
          <p>Navigate To</p>
        </div>
      </div>

      {/* Map and directions panels share the responsive layout. */}
      <div className="map-layout">
        <section className="map-panel">
          <h3>Map View</h3>

          {/* Placeholder for a future interactive map. */}
          <div className="map-container">
            <p>Map</p>
          </div>
        </section>

        <section className="directions-section">
          <h3>Directions</h3>

          {/* Reserved for future route details. */}
          <div className="directions-placeholder">
            <p>Directions will appear here</p>
          </div>
        </section>
      </div>
    </section>
  )
}
