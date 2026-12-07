import { useEffect, useMemo, useState } from 'react'
import { api } from '../services/api.js'
import {
  filterFountains,
  isWorking,
  pageCount as getPageCount,
  paginate,
  statusOptions,
} from '../utils/fountains.js'

const PAGE_SIZE = 10

export default function ListView() {
  const [fountains, setFountains] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  // Load every fountain once.
  useEffect(() => {
    api
      .get('/fountains')
      .then(setFountains)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  // Status names that exist in the data, for the filter dropdown.
  const statuses = useMemo(() => statusOptions(fountains), [fountains])

  // Apply the text search and status filter.
  const filtered = useMemo(
    () => filterFountains(fountains, searchText, statusFilter),
    [fountains, searchText, statusFilter],
  )

  // Back to page 1 whenever the filters change.
  useEffect(() => setPage(1), [searchText, statusFilter])

  const pageCount = getPageCount(filtered.length, PAGE_SIZE)
  const pageItems = paginate(filtered, page, PAGE_SIZE)

  return (
    <section className="list-view">
      <h3>List View</h3>

      {/* Result count and filters. */}
      <div className="results-header">
        <p>
          {loading
            ? 'Loading fountains...'
            : `${filtered.length} ${filtered.length === 1 ? 'fountain' : 'fountains'}`}
        </p>

        <div className="list-filters">
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search name or address"
            aria-label="Search fountains by name or address"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Fountain result entries. */}
      <div className="fountain-results">
        {error && <p>Could not load fountains: {error}</p>}
        {!loading && !error && filtered.length === 0 && <p>No fountains match your search.</p>}

        <ul className="fountain-list">
          {pageItems.map((f) => (
            <li key={f.id} className="fountain-item">
              <div className="fountain-item-heading">
                <strong>{f.name}</strong>
                {f.status && (
                  <span
                    className={
                      isWorking(f) ? 'status-badge working' : 'status-badge not-working'
                    }
                  >
                    {f.status}
                  </span>
                )}
              </div>
              {f.address && <div className="fountain-item-detail">{f.address}</div>}
              <div className="fountain-item-detail">
                Opening hours: {f.openingHours ?? 'Not listed'}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Pagination: only shown when there's more than one page. */}
      {pageCount > 1 && (
        <div className="pagination-section">
          <button onClick={() => setPage((p) => p - 1)} disabled={page === 1}>
            Previous
          </button>
          <span className="pagination-label">Page {page} of {pageCount}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={page === pageCount}>
            Next
          </button>
        </div>
      )}
    </section>
  )
}
