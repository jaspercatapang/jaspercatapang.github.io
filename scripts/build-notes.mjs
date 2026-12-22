/**
 * Reads posts/*.md and writes:
 *
 *   src/content/notes.json   the notes, shown by the site at /notes/ and /notes/<slug>/
 *   public/notes/feed.xml    RSS feed
 *
 * Post format: a front-matter block (title, date, tags, summary, files, word) followed by Markdown.
 * "word" is the word the cloud spells on that page. Leave it out to use the title's first long word.
 * Supported Markdown: ## / ### headings, paragraphs, - and 1. lists, > quotes, ``` code fences,
 * --- rules, and inline **bold**, *italic*, `code`, [text](url).
 * Each files entry reads "path | label | note" and the path is relative to public/notes/.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import katex from 'katex'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const postsDir = path.join(root, 'posts')
const outDir = path.join(root, 'public', 'notes')
const SITE = 'https://jaspercatapang.github.io'
// Content hash in the stylesheet URL so a changed notes.css is never served stale from a cache.
const NAME = 'Jasper Kyle Catapang'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function parsePost (file) {
  const raw = fs.readFileSync(path.join(postsDir, file), 'utf8').replace(/\r\n/g, '\n')
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) throw new Error(`${file}: missing front matter`)
  const meta = { files: [] }
  let key = null
  for (const line of m[1].split('\n')) {
    const item = line.match(/^\s+-\s+(.*)$/)
    if (item && key === 'files') {
      const [p, label, note = ''] = item[1].split('|').map((x) => x.trim())
      if (!p || !label) throw new Error(`${file}: bad files entry "${item[1]}"`)
      meta.files.push({ path: p, label, note })
      continue
    }
    const kv = line.match(/^(\w+):\s*(.*)$/)
    if (kv) { key = kv[1]; if (key !== 'files') meta[key] = kv[2].trim() }
  }
  for (const k of ['title', 'date', 'summary']) if (!meta[k]) throw new Error(`${file}: missing ${k}`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${file}: date must be YYYY-MM-DD`)
  meta.tags = (meta.tags || '').split(',').map((t) => t.trim()).filter(Boolean)
  meta.slug = file.replace(/\.md$/, '')
  meta.body = m[2].trim()
  meta.minutes = Math.max(1, Math.ceil(m[2].replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length / 200))
  return meta
}

let mathUsed = false
let anyMath = false

function renderMath (tex, display) {
  mathUsed = true
  return katex.renderToString(tex, { displayMode: display, throwOnError: true })
}

function inline (text) {
  // Code spans and math are lifted out first so their contents are never touched by the other rules.
  const codes = []
  const maths = []
  let s = text.replace(/`([^`]+)`/g, (_, c) => { codes.push(esc(c)); return `\u0000${codes.length - 1}\u0000` })
  // $...$ is math only when it hugs its content and is not followed by a digit, so "$5 and $10" stays prose.
  s = s.replace(/\$([^\s$](?:[^$\n]*[^\s$])?)\$(?!\d)/g, (_, tex) => { maths.push(renderMath(tex, false)); return `\u0001${maths.length - 1}\u0001` })
  s = esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const external = /^https?:/.test(u)
    return `<a href="${u}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${t}</a>`
  })
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
  return s
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`)
    .replace(/\u0001(\d+)\u0001/g, (_, i) => maths[Number(i)])
}

function markdown (src) {
  const lines = src.split('\n')
  const out = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (line.startsWith('```')) {
      const buf = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++])
      i++
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`)
      continue
    }
    if (line.trim().startsWith('$$')) {
      const buf = [line.trim().slice(2)]
      while (!/\$\$\s*$/.test(buf[buf.length - 1]) && i + 1 < lines.length) buf.push(lines[++i])
      i++
      const tex = buf.join('\n').replace(/\$\$\s*$/, '').trim()
      out.push(`<div class="math">${renderMath(tex, true)}</div>`)
      continue
    }
    const h = line.match(/^(#{2,3})\s+(.*)$/)
    if (h) { out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); i++; continue }
    if (/^---+$/.test(line.trim())) { out.push('<hr>'); i++; continue }
    if (line.startsWith('>')) {
      const buf = []
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''))
      out.push(`<blockquote><p>${inline(buf.join(' '))}</p></blockquote>`)
      continue
    }
    const list = line.match(/^(-|\d+\.)\s+/)
    if (list) {
      const tag = list[1] === '-' ? 'ul' : 'ol'
      const items = []
      while (i < lines.length && /^(-|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^(-|\d+\.)\s+/, ''))
      out.push(`<${tag}>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</${tag}>`)
      continue
    }
    const buf = []
    while (i < lines.length && lines[i].trim() && !/^(```|\$\$|#{2,3}\s|>|---+$|-\s|\d+\.\s)/.test(lines[i])) buf.push(lines[i++])
    out.push(`<p>${inline(buf.join(' '))}</p>`)
  }
  return out.join('\n')
}

const fmtDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const fmtSize = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`)

function feed (posts) {
  const items = posts.map((p) => `<item><title>${esc(p.title)}</title><link>${SITE}/notes/${p.slug}/</link><guid isPermaLink="true">${SITE}/notes/${p.slug}/</guid><pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Notes · ${NAME}</title>
<link>${SITE}/notes/</link>
<description>Short notes on language models, code-switching and World Englishes.</description>
<language>en</language>
${items}
</channel></rss>
`
}

const posts = fs.readdirSync(postsDir)
  .filter((f) => f.endsWith('.md'))
  .map(parsePost)
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)))

fs.writeFileSync(path.join(outDir, 'feed.xml'), feed(posts))
const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const notes = posts.map((p) => {
  mathUsed = false
  const html = markdown(p.body)
  const math = mathUsed
  anyMath = anyMath || math
  const files = p.files.map((f) => {
    const disk = path.join(outDir, f.path)
    if (!fs.existsSync(disk)) throw new Error(`${p.slug}: file not found: public/notes/${f.path}`)
    return { url: `/notes/${f.path}`, label: f.label, note: [f.note, fmtSize(fs.statSync(disk).size)].filter(Boolean).join(', ') }
  })
  const word = p.word || (p.title.split(/[^\p{L}]+/u).find((w) => w.length > 4) || p.title.split(' ')[0]).toLowerCase()
  return { slug: p.slug, title: p.title, date: p.date, dateLong: longDate(p.date), minutes: p.minutes, summary: p.summary, tags: p.tags, word, math, files, html }
})
fs.writeFileSync(path.join(root, 'src', 'content', 'notes.json'), JSON.stringify(notes, null, 2) + '\n')

// KaTeX stylesheet and its woff2 fonts, copied from the installed package so they match the renderer.
const katexOut = path.join(outDir, 'katex')
fs.rmSync(katexOut, { recursive: true, force: true })
if (anyMath) {
  const dist = path.join(root, 'node_modules', 'katex', 'dist')
  fs.mkdirSync(path.join(katexOut, 'fonts'), { recursive: true })
  fs.copyFileSync(path.join(dist, 'katex.min.css'), path.join(katexOut, 'katex.min.css'))
  for (const f of fs.readdirSync(path.join(dist, 'fonts')).filter((x) => x.endsWith('.woff2'))) {
    fs.copyFileSync(path.join(dist, 'fonts', f), path.join(katexOut, 'fonts', f))
  }
}
console.log(`Notes: ${posts.length} post(s) ready`)
