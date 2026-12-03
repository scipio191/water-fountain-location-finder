import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'

export default function App() {
  return (
    <>
      {/* Shared site header and page content area. */}
      <Header />
      <main>
        <Home />
      </main>
    </>
  )
}
