export default function ListView() {
  return (
    <section className="list-view">
      <h3>List View</h3>

      {/* Static placeholders for result count and filters. */}
      <div className="results-header">
        <p>Number of Results</p>
        <p>Filters</p>
      </div>

      {/* Fountain result entries will be added separately. */}
      <div className="fountain-results">
        <p>Fountain Results</p>
      </div>

      {/* Pagination placeholder; no controls are wired yet. */}
      <div className="pagination-section">
        <p>Pagination</p>
      </div>
    </section>
  )
}
