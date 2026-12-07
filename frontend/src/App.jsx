import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'
import FountainList from './pages/FountainList.jsx'
import { useHashRoute } from './hooks/useHashRoute.js'

// Pages reachable from the top bar. Add a page here and in Header.jsx.
const PAGES = {
  '/': Home,
  '/list': FountainList,
}

export default function App() {
  const route = useHashRoute()
  // Unknown addresses fall back to the map page.
  const Page = PAGES[route] ?? Home

  return (
    <>
      {/* Shared site header and page content area. */}
      <Header route={route} />
      <main>
        <Page />
      </main>
    </>
  )
}
