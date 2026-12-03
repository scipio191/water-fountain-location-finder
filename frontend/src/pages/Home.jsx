import MapView from '../components/MapView.jsx'
import ListView from '../components/ListView.jsx'

export default function Home({ view = 'map' }) {
  return (
    <section className="home-page">
      {/* Page title and short purpose statement. */}
      <div className="page-heading">
        <h2>Home</h2>
        <p>Find your nearest drinking water fountain.</p>
      </div>

      {/* The map is the default; the list can be previewed with the view prop. */}
      {view === 'map' ? <MapView /> : <ListView />}
    </section>
  )
}
