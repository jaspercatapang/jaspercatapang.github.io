/**
 * Runs after `vite build`. Writes one real HTML file per page into docs/, with the page's own text,
 * title, description, and Google Scholar tags, plus docs/sitemap.xml and docs/404.html.
 * GitHub Pages serves these directly, so every address can be opened, shared, and indexed.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const docs = path.join(root, 'docs')
const { pages, items, render, SITE } = await import(pathToFileURL(path.join(root, '.ssr', 'entry-server.js')).href)
const shell = fs.readFileSync(path.join(docs, 'index.html'), 'utf8')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const all = items()
const seen = new Set()

// Google Scholar reads these. "Catapang, J.K., & Oco, N." becomes two authors.
function scholar (p) {
  const item = p.paper ? all.find((i) => i.f === p.paper.id) : p.item
  const pdf = item && item.l.find((l) => l.t === 'PDF')
  if (!item || !pdf || item.k === 'Talk') return ''
  const names = [...item.a.matchAll(/([^,&]+),\s*((?:[A-Z]\.-?)+)/g)].map((m) => `${m[1].trim()}, ${m[2]}`)
  const year = (item.y.match(/\d{4}/) || item.v.match(/20\d{2}/) || [])[0]
  return [['citation_title', item.t], ...names.map((n) => ['citation_author', n]), ...(year ? [['citation_publication_date', year]] : []), ['citation_pdf_url', new URL(pdf.h, SITE).href]]
    .map(([k, v]) => `<meta name="${k}" content="${esc(v)}" />`).join('\n    ')
}

function noteTags (n) {
  if (!n) return ''
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: n.title, description: n.summary, datePublished: n.date, mainEntityOfPage: `${SITE}/notes/${n.slug}/`, author: { '@type': 'Person', name: 'Jasper Kyle Catapang', url: `${SITE}/` }, keywords: n.tags.join(', ') }
  return `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>${n.math ? '\n    <link rel="stylesheet" href="/notes/katex/katex.min.css" />' : ''}`
}

function html (p, extra = '') {
  const m = p.meta
  let out = shell
  const set = (re, to) => { if (!re.test(out)) throw new Error(`index.html is missing ${re}`); out = out.replace(re, () => to) }
  set(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`)
  for (const n of ['description', 'twitter:description']) set(new RegExp(`<meta name="${n}" content="[^"]*" />`), `<meta name="${n}" content="${esc(m.description)}" />`)
  set(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(m.description)}" />`)
  set(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(m.title)}" />`)
  set(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(m.title)}" />`)
  set(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${esc(m.url)}" />`)
  set(/<meta property="og:type" content="[^"]*" \/>/, `<meta property="og:type" content="${m.type}" />`)
  set(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${esc(m.url)}" />`)
  if (m.hold) set(/<meta name="robots" content="[^"]*" \/>/, '<meta name="robots" content="noindex, follow" />')
  const tags = [scholar(p), noteTags(p.note), extra].filter(Boolean).join('\n    ')
  if (tags) out = out.replace('</head>', () => `  ${tags}\n  </head>`)
  set(/<div id="root"><\/div>/, `<div id="root">${render(p.path)}</div>`)
  return out
}

const list = pages()
for (const p of list) {
  if (!p.path || seen.has(p.path)) throw new Error(`Two pages share the address ${p.path}. Give one of them a different "slug" in src/content/publications.json.`)
  seen.add(p.path)
  const dir = path.join(docs, p.path)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), html(p))
}

const home = list.find((p) => p.path === '/')
fs.writeFileSync(path.join(docs, '404.html'), html({ ...home, meta: { ...home.meta, title: 'Page not found · Jasper Kyle Catapang', hold: true } }))

const urls = [...list.filter((p) => !p.meta.hold).map((p) => p.meta.url), `${SITE}/Catapang_CV.pdf`]
fs.writeFileSync(path.join(docs, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`)
fs.rmSync(path.join(root, '.ssr'), { recursive: true, force: true })

// Every internal link on every page has to lead to a file that exists.
const broken = new Set()
for (const p of list) {
  const page = fs.readFileSync(path.join(docs, p.path, 'index.html'), 'utf8')
  for (const [, u] of page.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) if (!u.startsWith('//') && !fs.existsSync(path.join(docs, decodeURI(u)))) broken.add(`${p.path} -> ${u}`)
}
if (broken.size) throw new Error(`Broken links:\n${[...broken].join('\n')}`)
console.log(`Pages: ${list.length} written to docs/, ${urls.length} in the sitemap, no broken internal links`)
