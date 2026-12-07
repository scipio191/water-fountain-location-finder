// Top bar links. `route` is the part of the URL after "#" (see App.jsx).
const NAV_LINKS = [
  { route: '/', label: 'Map' },
  { route: '/list', label: 'All Fountains' },
]

export default function Header({ route = '/' }) {
  return (
    <header className="header">
      {/* Shared site branding. */}
      <h1>Water Fountain Finder</h1>

      {/* Page navigation; the current page is highlighted. */}
      <nav className="header-nav" aria-label="Main">
        {NAV_LINKS.map((link) => (
          <a
            key={link.route}
            href={`#${link.route}`}
            className={route === link.route ? 'nav-link active' : 'nav-link'}
            aria-current={route === link.route ? 'page' : undefined}
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  )
}
