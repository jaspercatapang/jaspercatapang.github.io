import { createRoot, hydrateRoot } from 'react-dom/client'
import './site.css'
import Site from './Site.jsx'

// Links to sections of the previous one-page site still work
const OLD = { publications: '/research/', about: '/cv/', experience: '/cv/', education: '/cv/', research: '/cv/', grants: '/cv/', skills: '/cv/', media: '/cv/', projects: '/projects/kusabi/' }
const { pathname, hash } = window.location
const moved = pathname === '/' && OLD[hash.slice(1)]
if (moved) window.history.replaceState(null, '', moved)

const root = document.getElementById('root')
const site = <Site path={window.location.pathname} />
// Built pages already contain their own text, so React attaches to it. In development there is nothing to attach to.
if (root.firstElementChild && !moved) hydrateRoot(root, site)
else createRoot(root).render(site)
