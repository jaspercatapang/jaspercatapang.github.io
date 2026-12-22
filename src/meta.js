// Title, description, and scholarly tags for every page. Used in the browser and by scripts/prerender.mjs.
export const SITE = 'https://jaspercatapang.github.io'
const NAME = 'Jasper Kyle Catapang'
const cut = (s) => { const x = s.replace(/\s+/g, ' ').trim(); return x.length <= 158 ? x : x.slice(0, 156).replace(/\s+\S*$/, '') + '…' }
const HOME = 'Jasper Kyle Catapang is an AI Safety Researcher at Money Forward in Tokyo and a PhD candidate at Tokyo University of Foreign Studies.'

export function pageMeta (v) {
  const full = (v.line || '').replace(/\u00a0/g, ' ')
  const name = v.path === '/' ? '' : v.paper || v.entry || v.post || v.id === 'note' ? full : v.name
  const item = v.entry
  const about = v.about || (item ? `${full}. ${(v.note || '').replace(/\n/g, '. ')}` : v.path === '/' ? HOME : `${full} ${v.path.length < 12 && !v.id ? HOME : v.note || ''}`)
  return {
    title: name ? `${name} · ${NAME}` : NAME, description: cut(about.replace(/\u00a0/g, ' ')), url: SITE + v.path,
    type: v.paper || v.post || v.id === 'note' ? 'article' : 'website', hold: !!(item && item.hold)
  }
}
