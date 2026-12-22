// Reads the JSON files in this folder. Edit those, not this file.
import publications from './publications.json'
import featured from './featured.json'
import experience from './experience.json'

const link = (l) => ({ t: l.label, h: l.url })

export function loadContent () {
  const papers = featured.map((p) => ({ id: p.id, word: p.word, area: p.area === 'Safety' ? 1 : 2, title: p.title, venue: p.shortVenue, pdf: p.pdf, links: p.links.map((l) => [l.label, l.url]), plain: p.plain, limits: p.limits, cite: p.citation }))
  const items = publications.map((p) => {
    const f = p.featured && papers.find((x) => x.id === p.featured)
    return { t: p.title, slug: p.slug, k: p.type, y: p.year, a: p.authors || '', v: p.venue || '', s: p.status || '', g: p.topics || [], f: p.featured, w: p.word || p.title.split(/\W/)[0].toLowerCase(), c: p.citation || '', p: f ? f.plain : p.plain || '', l: p.links.map(link), hold: !!p.underReview }
  })
  const xp = experience.map((e) => ({ r: e.role, c: e.company, d: e.dates, p: e.place, s: e.summary, m: e.tools || '', b: (e.details || []).map((b) => ({ h: b.heading, t: b.text })) }))
  return { items, papers, xp }
}

export function countLine (items) {
  const n = (k) => items.filter((i) => i.k === k).length
  return `${n('Published')} published papers, ${n('Forthcoming')} on the way, and ${n('Talk')} talks.`
}
