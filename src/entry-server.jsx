import { renderToString } from 'react-dom/server'
import Site from './Site.jsx'
import { pageMeta, SITE } from './meta.js'
import notes from './content/notes.json'

export { SITE }
export const pages = () => new Site({ path: '/' }).views.map((v) => ({ path: v.path, meta: pageMeta(v), item: v.entry || null, paper: v.paper || null, note: notes.find((n) => v.path === `/notes/${n.slug}/`) || null }))
export const items = () => new Site({ path: '/' }).data.items
export const render = (path) => renderToString(<Site path={path} />)
