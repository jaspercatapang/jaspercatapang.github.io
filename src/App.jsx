import { useState, useEffect, useLayoutEffect, useMemo, useRef, useId } from 'react'
import { createPortal } from 'react-dom'
import { interpolate } from 'flubber'
import publicationReadingMinutes from './publicationReadingMinutes.json'
import publicationAbstracts from './publicationAbstracts.json'
import publicationLaySummaries from './publicationLaySummaries.json'

const THEME_KEY = 'portfolio-theme'

function readStoredTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY)
    if (v === 'light' || v === 'dark') return v
  } catch { /* ignore */ }
  return null
}

function getPreferredTheme() {
  if (typeof window === 'undefined') return 'light'
  const stored = readStoredTheme()
  if (stored) return stored
  return 'light'
}

function syncDomTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch { /* ignore */ }
  const meta = document.getElementById('theme-color-meta')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#161616' : '#ffffff')
}

/** Strip cache-busting query so keys match publicationAbstracts.json and related files. */
const publicationPdfKey = (pdfUrl) => (pdfUrl ? pdfUrl.split('?')[0] : '')

/** Bump when you replace any PDF under `public/publications/`. Format: `date +%Y%m%d%H%M%S` */
const PDF_CACHE_VERSION = '20261114032615'

/** Append global cache version for View/Download links (JSON keys use path-only). */
const publicationPdfHref = (pdfUrl) =>
  pdfUrl ? `${publicationPdfKey(pdfUrl)}?v=${PDF_CACHE_VERSION}` : pdfUrl

/**
 * Bump when replacing `public/Catapang_CV.pdf`. Shown next to [CV] and used as `?v=` so browsers
 * pick up the new PDF without a hard refresh (same idea as `PDF_CACHE_VERSION`).
 * Format: YYYY/M/D.
 */
const CV_AS_OF = '2026/11/14'
const cvPdfHref = `/Catapang_CV.pdf?v=${CV_AS_OF.split('/').map((p) => p.padStart(2, '0')).join('')}`

const Section = ({ id, title, children, className = '' }) => (
  <section id={id} className={`py-10 border-b border-gray-200 dark:border-charcoal-700 last:border-b-0 ${className}`}>
    <h2 className="font-sans text-xl font-semibold uppercase tracking-widest text-gray-600 dark:text-neutral-400 mb-6 pb-2 border-b border-gray-200 dark:border-charcoal-700">
      {title}
    </h2>
    {children}
  </section>
)

const SubsectionTitle = ({ children }) => (
  <h3 className="font-sans text-base font-semibold uppercase tracking-wide text-gray-600 dark:text-neutral-400 mt-5 mb-2.5 first:mt-0">
    {children}
  </h3>
)

const MediaCard = ({ title, url, outlet, domain, date, credit }) => (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    className="block p-4 rounded border border-gray-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-950 hover:border-accent hover:bg-accent/5 transition-colors group"
  >
    <div className="flex items-center gap-2 mb-2">
      <img
        src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`}
        alt=""
        width={20}
        height={20}
        className="w-5 h-5 shrink-0"
      />
      <span className="text-sm font-medium text-gray-600 dark:text-neutral-400">{outlet}</span>
      <span className="text-sm text-gray-400 dark:text-neutral-500">·</span>
      <span className="text-sm text-gray-500 dark:text-neutral-500">{date}</span>
    </div>
    <h4 className="font-sans text-[1rem] font-semibold text-black dark:text-neutral-200 group-hover:text-accent transition-colors mb-1">
      {title}
    </h4>
    {credit && <p className="text-sm text-gray-500 dark:text-neutral-500 m-0">{credit}</p>}
  </a>
)

const boldAuthor = (authorsStr, name = 'Catapang, J.K.') => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return authorsStr.replace(new RegExp(escaped, 'g'), `<strong>${name}</strong>`)
}

const citationToPlainText = (html) => {
  if (typeof document === 'undefined') return html.replace(/<[^>]*>/g, ' ')
  const div = document.createElement('div')
  div.innerHTML = html
  return (div.textContent || div.innerText || '').replace(/\s+/g, ' ').trim()
}

const EyeIcon = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const DownloadIcon = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
)

const CiteIcon = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2z" />
    <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2z" />
  </svg>
)

const TimerIcon = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
)

const FeaturedStarIcon = ({ className = 'h-5 w-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z"
    />
  </svg>
)

const CodeIcon = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
  </svg>
)

const CopyIcon = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
)

/** Open SDG hosts UN-style goal artwork for national SDG reporting sites (PNG). */
const openSdgGoalIconSrc = (goal) =>
  `https://open-sdg.org/translations-un-sdg/assets/img/goals/en/${goal}.png`

const SDG_GOAL_LABELS = [
  'No poverty',
  'Zero hunger',
  'Good health and well-being',
  'Quality education',
  'Gender equality',
  'Clean water and sanitation',
  'Affordable and clean energy',
  'Decent work and economic growth',
  'Industry, innovation and infrastructure',
  'Reduced inequalities',
  'Sustainable cities and communities',
  'Responsible consumption and production',
  'Climate action',
  'Life below water',
  'Life on land',
  'Peace, justice and strong institutions',
  'Partnerships for the goals',
]

const InfoIcon = ({ className = 'w-4 h-4' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </svg>
)

const THEME_ICON_MOON_PATH =
  'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'

function themeIconSunStarPath() {
  const cx = 12
  const cy = 12
  const outer = 8.15
  const inner = 5.35
  const rays = 8
  const step = Math.PI / rays
  let d = ''
  for (let i = 0; i < 2 * rays; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = i * step - Math.PI / 2
    const x = cx + r * Math.cos(a)
    const y = cy + r * Math.sin(a)
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(4)},${y.toFixed(4)}`
  }
  return `${d}Z`
}

const THEME_ICON_SUN_PATH = themeIconSunStarPath()

function ThemeToggleButton({ theme, setTheme, className = '' }) {
  const dark = theme === 'dark'
  const morph = useMemo(
    () =>
      interpolate(THEME_ICON_MOON_PATH, THEME_ICON_SUN_PATH, {
        maxSegmentLength: 0.45,
      }),
    [],
  )

  const target = dark ? 0 : 1
  const [t, setT] = useState(target)
  const tRef = useRef(target)

  useLayoutEffect(() => {
    const start = tRef.current
    if (Math.abs(start - target) < 1e-4) return

    let cancelled = false
    const duration = 340
    const t0 = performance.now()
    const easeInOutQuad = (x) =>
      x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2

    const tick = (now) => {
      if (cancelled) return
      const p = Math.min(1, (now - t0) / duration)
      const eased = easeInOutQuad(p)
      const val = start + (target - start) * eased
      tRef.current = val
      setT(val)
      if (p < 1) requestAnimationFrame(tick)
      else {
        tRef.current = target
        setT(target)
      }
    }
    requestAnimationFrame(tick)
    return () => {
      cancelled = true
    }
  }, [target])

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded border border-gray-200 dark:border-charcoal-600 bg-white dark:bg-charcoal-900 p-2 text-gray-600 dark:text-neutral-400 hover:border-accent hover:text-accent transition-colors ${className}`}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0 overflow-visible" viewBox="0 0 24 24" aria-hidden>
        <path d={morph(t)} fill="currentColor" />
      </svg>
    </button>
  )
}

const PublicationInfoModal = ({ title, laySummary, abstractText, sdgs, onClose }) => {
  const headingId = useId()
  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  const showSdgs = Array.isArray(sdgs) && sdgs.length > 0
  const showLay = typeof laySummary === 'string' && laySummary.trim().length > 0
  const showPdf = typeof abstractText === 'string' && abstractText.trim().length > 0
  return createPortal(
    <div className="fixed inset-0 z-[100] flex min-h-dvh w-full items-center justify-center p-4 bg-black/50 dark:bg-black/60" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby={headingId}>
      <div className="bg-white dark:bg-charcoal-950 rounded-lg shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-4 pt-4 pb-2 border-b border-gray-200 dark:border-charcoal-700 flex items-start justify-between gap-3">
          <h3 id={headingId} className="font-sans text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-neutral-400 m-0">Summary</h3>
          <button type="button" onClick={onClose} className="shrink-0 p-1 rounded text-gray-400 dark:text-neutral-500 hover:text-black dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-charcoal-800" aria-label="Close">✕</button>
        </div>
        <div className="p-4 overflow-auto flex-1 space-y-5">
          <p className="font-sans text-base font-semibold text-black dark:text-neutral-200 m-0 leading-snug">{title}</p>
          {showLay && (
            <div>
              <h4 className="font-sans text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-neutral-500 m-0 mb-1.5">TL;DR</h4>
              <p className="text-[0.95rem] text-gray-700 dark:text-neutral-300 m-0 leading-relaxed">{laySummary.trim()}</p>
            </div>
          )}
          {showPdf && (
            <div>
              <h4 className="font-sans text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-neutral-500 m-0 mb-1.5">Abstract</h4>
              <p className="text-[0.95rem] text-gray-700 dark:text-neutral-300 m-0 leading-relaxed">{abstractText.trim()}</p>
            </div>
          )}
          {showSdgs && (
            <div>
              <h4 className="font-sans text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-neutral-500 m-0 mb-2">SDG</h4>
              <p className="text-xs text-gray-500 dark:text-neutral-500 m-0 mb-2">
                Goal icons are for illustration. Learn more at{' '}
                <a href="https://www.un.org/sustainabledevelopment" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">un.org/sustainabledevelopment</a>
                {' '}and see the{' '}
                <a href="https://www.un.org/sustainabledevelopment/news/communications-material/" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">communications materials</a>.
              </p>
              <ul className="flex flex-wrap gap-2 list-none m-0 p-0">
                {sdgs.map((g) => {
                  const n = Number(g)
                  if (!Number.isInteger(n) || n < 1 || n > 17) return null
                  const label = SDG_GOAL_LABELS[n - 1]
                  return (
                    <li key={n} className="m-0">
                      <img
                        src={openSdgGoalIconSrc(n)}
                        alt={`SDG ${n}: ${label}`}
                        title={`SDG ${n}: ${label}`}
                        width={56}
                        height={56}
                        className="h-14 w-14 rounded object-contain ring-1 ring-black/5 dark:ring-white/10 bg-white dark:bg-charcoal-950"
                        loading="lazy"
                      />
                    </li>
                  )
                })}
              </ul>
              <p className="text-[0.65rem] leading-snug text-gray-500 dark:text-neutral-500 mt-3 m-0 border-t border-gray-100 dark:border-charcoal-700 pt-2">
                The content of this publication has not been approved by the United Nations and does not reflect the views of the United Nations or its officials or Member States.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

const CitationModal = ({ citationHtml, onClose }) => {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard.writeText(citationToPlainText(citationHtml)).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 300)
    })
  }
  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  return createPortal(
    <div className="fixed inset-0 z-[100] flex min-h-dvh w-full items-center justify-center p-4 bg-black/50 dark:bg-black/60" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="citation-modal-title">
      <div className="bg-white dark:bg-charcoal-950 rounded-lg shadow-xl max-w-xl w-full max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-4 pt-4 pb-2 border-b border-gray-200 dark:border-charcoal-700 flex items-center justify-between">
          <h3 id="citation-modal-title" className="font-sans text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-neutral-400">APA Citation</h3>
          <button type="button" onClick={onClose} className="p-1 rounded text-gray-400 dark:text-neutral-500 hover:text-black dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-charcoal-800" aria-label="Close">✕</button>
        </div>
        <div className="p-4 overflow-auto flex-1">
          <div className="relative">
            <div className="p-4 pr-12 rounded border border-gray-200 dark:border-charcoal-700 bg-gray-50 dark:bg-charcoal-900 text-[0.875rem] text-gray-700 dark:text-neutral-300 [&_a]:text-accent [&_a:hover]:underline [&_em]:italic" dangerouslySetInnerHTML={{ __html: citationHtml }} />
            <button
              id="citation-copy-btn"
              type="button"
              onClick={handleCopy}
              className={`absolute top-3 right-3 p-2 rounded border transition-colors ${copied ? 'bg-accent text-white border-accent' : 'text-gray-500 dark:text-neutral-500 hover:text-accent hover:bg-white dark:hover:bg-charcoal-900 border-gray-200 dark:border-charcoal-700 hover:border-accent'}`}
              aria-label={copied ? 'Copied' : 'Copy citation'}
              title="Copy citation"
            >
              <CopyIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function PublicationActions ({ codeUrl, pdfUrl, onCite, onInfo, showInfo, className = '' }) {
  return (
    <div className={`flex shrink-0 flex-wrap items-center gap-2 sm:gap-3 max-md:justify-start md:justify-end ${className}`}>
      {codeUrl ? (
        <a href={codeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline" title="Code / data">
          <CodeIcon />
          <span>Code</span>
        </a>
      ) : null}
      {pdfUrl ? (
        <a href={publicationPdfHref(pdfUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline" title="View PDF">
          <EyeIcon />
          <span>View PDF</span>
        </a>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-400 dark:text-neutral-500 cursor-not-allowed" aria-disabled="true">
          <EyeIcon />
          <span>View PDF</span>
        </span>
      )}
      {pdfUrl ? (
        <a href={publicationPdfHref(pdfUrl)} download={publicationPdfKey(pdfUrl).split('/').pop()} rel="noopener noreferrer" className="inline-flex items-center justify-center p-1 rounded text-accent hover:text-black dark:hover:text-neutral-200 hover:bg-accent/10 transition-colors" title="Download PDF" aria-label="Download PDF">
          <DownloadIcon className="w-4 h-4" />
        </a>
      ) : (
        <span className="inline-flex items-center justify-center p-1 text-gray-400 dark:text-neutral-500 cursor-not-allowed rounded" aria-disabled="true" aria-label="Download PDF unavailable" title="Download unavailable">
          <DownloadIcon className="w-4 h-4" />
        </span>
      )}
      {showInfo ? (
        <button
          type="button"
          onClick={onInfo}
          className="inline-flex items-center justify-center p-1 rounded text-accent hover:text-black dark:hover:text-neutral-200 hover:bg-accent/10 transition-colors"
          aria-label="Open TL;DR, abstract from PDF, and SDGs"
          title="TL;DR, abstract, SDGs"
        >
          <InfoIcon className="w-4 h-4" />
        </button>
      ) : null}
      <button type="button" onClick={onCite} className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">
        <CiteIcon />
        <span>Cite</span>
      </button>
    </div>
  )
}

function PublicationCard ({ title, authors, monthYear, venue, citation, pdfUrl, posterUrl, codeUrl, readMinutes, featured, sdgs }) {
  const [citeOpen, setCiteOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const pdfKey = publicationPdfKey(pdfUrl)
  const abstractFromPdf = pdfKey ? publicationAbstracts[pdfKey] : undefined
  const layFromCurator = pdfKey ? publicationLaySummaries[pdfKey] : undefined
  const hasAbstract = Boolean(pdfUrl && typeof abstractFromPdf === 'string' && abstractFromPdf.trim().length > 0)
  const hasLay = Boolean(pdfUrl && typeof layFromCurator === 'string' && layFromCurator.trim().length > 0)
  const hasSdgs = Array.isArray(sdgs) && sdgs.length > 0
  const showInfo = hasSdgs || hasAbstract || hasLay
  const showRead = typeof readMinutes === 'number' && readMinutes > 0
  const readTimeTooltip = showRead
    ? `It takes ${readMinutes} ${readMinutes === 1 ? 'minute' : 'minutes'} to read this paper.`
    : undefined
  return (
    <>
      <article
        className={`relative flex flex-col gap-2 rounded min-w-0 px-4 pb-4 pt-3 max-md:gap-1.5 max-md:px-3.5 max-md:pb-3 max-md:pt-2 md:p-4 bg-white dark:bg-charcoal-950 ${
          featured ? 'border-[3px] border-red-900 dark:border-accent' : 'border border-gray-200 dark:border-charcoal-700'
        }`}
        aria-label={featured ? 'Highlighted publication' : undefined}
      >
        {showRead && (
          <div
            className="md:hidden absolute top-0 right-0 z-10 flex items-center gap-0.5 rounded-bl-md bg-accent pl-1.5 pr-2 py-1 text-[0.7rem] font-semibold text-white shadow-sm ring-1 ring-black/5 dark:ring-white/10"
            title={readTimeTooltip}
            aria-label={readTimeTooltip}
          >
            <TimerIcon className="h-3.5 w-3.5 shrink-0 text-white" />
            <span>{readMinutes} min</span>
          </div>
        )}
        <div className={`w-full min-w-0 ${showRead ? 'max-md:pr-[4.85rem]' : ''}`}>
          <div className="flex flex-col gap-2 max-md:gap-1.5 md:flex-row md:flex-wrap md:items-start md:justify-between md:gap-x-3 md:gap-y-2">
            <div className={`flex min-w-0 w-full items-start md:flex-1 ${featured ? 'gap-2' : ''}`}>
              {featured && (
                <span className="mt-0.5 shrink-0 text-red-900 dark:text-accent" title="Highlighted">
                  <FeaturedStarIcon />
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0 pr-1">
                <h4 className="font-sans text-[1rem] font-semibold text-black dark:text-neutral-200 m-0 min-w-0">{title}</h4>
                {posterUrl ? (
                  <a
                    href={publicationPdfHref(posterUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-normal text-accent underline underline-offset-2 hover:opacity-90 shrink-0"
                  >
                    [Poster]
                  </a>
                ) : null}
              </span>
            </div>
            <PublicationActions
              className="w-full md:w-auto"
              codeUrl={codeUrl}
              pdfUrl={pdfUrl}
              onCite={() => setCiteOpen(true)}
              onInfo={() => setInfoOpen(true)}
              showInfo={showInfo}
            />
          </div>
          <p className="text-sm text-gray-600 dark:text-neutral-400 mt-0.5 mb-0 [&_strong]:font-semibold [&_strong]:text-black dark:[&_strong]:text-neutral-200" dangerouslySetInnerHTML={{ __html: boldAuthor(authors) }} />
          <div className="mt-0.5 flex w-full min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-sm text-gray-500 dark:text-neutral-500 m-0 min-w-0 flex-1">{monthYear}{venue && venue !== '—' ? ` · ${venue}` : ''}</p>
            {showRead && (
              <div
                className="group relative hidden shrink-0 cursor-default rounded outline-none md:inline-flex focus-visible:ring-2 focus-visible:ring-accent/35"
                tabIndex={0}
                aria-label={readTimeTooltip}
              >
                <span className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-neutral-400">
                  <TimerIcon className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                  <span>{readMinutes} min</span>
                </span>
                <span
                  role="tooltip"
                  className="pointer-events-none invisible absolute bottom-full right-0 z-20 mb-1.5 w-max max-w-[min(18rem,calc(100vw-2rem))] rounded-md border border-gray-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-950 px-2.5 py-1.5 text-left text-xs font-normal leading-snug text-gray-700 dark:text-neutral-300 opacity-0 shadow-lg transition-none group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"
                >
                  {readTimeTooltip}
                </span>
              </div>
            )}
          </div>
        </div>
      </article>
      {citeOpen && <CitationModal citationHtml={citation} onClose={() => setCiteOpen(false)} />}
      {infoOpen && (
        <PublicationInfoModal
          title={title}
          laySummary={hasLay ? layFromCurator : ''}
          abstractText={hasAbstract ? abstractFromPdf : ''}
          sdgs={hasSdgs ? sdgs : []}
          onClose={() => setInfoOpen(false)}
        />
      )}
    </>
  )
}

function FeaturedWorkingPaperCard({ title, subtitle, authors, monthYear, citation, pdfUrl, coverImage, abstract, tldr, sdgs, keywords }) {
  const [citeOpen, setCiteOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const pdfHref = pdfUrl ? publicationPdfHref(pdfUrl) : null
  const hasInfo = Boolean(abstract) || (Array.isArray(sdgs) && sdgs.length > 0)
  return (
    <>
      <article className="rounded border border-amber-200 dark:border-amber-700/50 bg-white dark:bg-charcoal-950 px-4 pb-4 pt-3 shadow-sm ring-1 ring-amber-100/60 dark:ring-amber-900/20">
        {/* Working paper badge */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-3">
          <span className="inline-flex items-center rounded-full bg-amber-600/10 dark:bg-amber-400/10 px-2.5 py-0.5 text-[0.63rem] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400 ring-1 ring-amber-300/70 dark:ring-amber-600/50">
            Working Paper
          </span>
          <span className="text-xs text-gray-500 dark:text-neutral-500">Preprint · not peer-reviewed · {monthYear}</span>
        </div>

        {/* Thumbnail + content row */}
        <div className="flex gap-4 items-start">
          {/* Small fully-visible thumbnail */}
          {coverImage && (
            <a
              href={pdfHref ?? coverImage}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 w-[100px] sm:w-[120px] rounded overflow-hidden shadow ring-1 ring-black/10 dark:ring-white/10 hover:opacity-90 transition-opacity"
              tabIndex={-1}
              aria-hidden
            >
              <img
                src={coverImage}
                alt="Working paper cover"
                className="w-full h-auto block"
                loading="lazy"
              />
            </a>
          )}

          {/* Right: text + tldr + actions */}
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <h4 className="font-sans text-[1rem] font-semibold text-black dark:text-neutral-200 m-0 mb-0.5 leading-snug">{title}</h4>
              {subtitle && <p className="text-sm italic text-gray-500 dark:text-neutral-400 m-0 mb-1">{subtitle}</p>}
              <p className="text-sm text-gray-600 dark:text-neutral-400 m-0" dangerouslySetInnerHTML={{ __html: boldAuthor(authors) }} />
            </div>

            {/* TL;DR — exposed */}
            {tldr && (
              <div>
                <h5 className="text-[0.63rem] font-bold uppercase tracking-widest text-accent m-0 mb-1">TL;DR</h5>
                <p className="text-[0.875rem] text-gray-700 dark:text-neutral-300 m-0 leading-relaxed">{tldr}</p>
              </div>
            )}

            {/* Keywords */}
            {keywords && keywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {keywords.map((kw) => (
                  <span key={kw} className="rounded-full bg-gray-100 dark:bg-charcoal-800 px-2.5 py-0.5 text-[0.7rem] text-gray-600 dark:text-neutral-400">{kw}</span>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-0.5">
              {pdfHref && (
                <a href={pdfHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline" title="View PDF">
                  <EyeIcon />
                  <span>View PDF</span>
                </a>
              )}
              {pdfHref && (
                <a href={pdfHref} download={pdfUrl.split('/').pop()} rel="noopener noreferrer" className="inline-flex items-center justify-center p-1 rounded text-accent hover:text-black dark:hover:text-neutral-200 hover:bg-accent/10 transition-colors" title="Download PDF" aria-label="Download PDF">
                  <DownloadIcon className="w-4 h-4" />
                </a>
              )}
              {hasInfo && (
                <button
                  type="button"
                  onClick={() => setInfoOpen(true)}
                  className="inline-flex items-center justify-center p-1 rounded text-accent hover:text-black dark:hover:text-neutral-200 hover:bg-accent/10 transition-colors"
                  aria-label="Open abstract and SDGs"
                  title="Abstract & SDGs"
                >
                  <InfoIcon className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCiteOpen(true)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
              >
                <CiteIcon />
                <span>Cite (temporary)</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      {citeOpen && <CitationModal citationHtml={citation} onClose={() => setCiteOpen(false)} />}
      {infoOpen && (
        <PublicationInfoModal
          title={title}
          laySummary=""
          abstractText={abstract}
          sdgs={sdgs}
          onClose={() => setInfoOpen(false)}
        />
      )}
    </>
  )
}

const Entry = ({ role, company, date, location, desc, bullets, meta }) => (
  <article className="pb-10 mb-10 border-b border-gray-200 dark:border-charcoal-700 last:border-b-0 last:pb-0 last:mb-0">
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-1">
      <h3 className="font-sans text-[1.15rem] font-semibold m-0">{role}</h3>
      <span className="font-medium text-black dark:text-neutral-200">{company}</span>
      <span className="ml-auto text-sm text-gray-600 dark:text-neutral-400 tabular-nums">{date}</span>
    </div>
    {location && <p className="text-sm text-gray-600 dark:text-neutral-400 mb-2">{location}</p>}
    {desc && <p className="mb-2.5">{desc}</p>}
    {bullets && (
      <ul className="my-2 pl-5 space-y-1.5">
        {bullets.map((item, i) => (
          <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
        ))}
      </ul>
    )}
    {meta && <p className="text-sm text-gray-600 dark:text-neutral-400 mt-3">{meta}</p>}
  </article>
)

const IconLink = ({ href, label, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={label}
    title={label}
    className="inline-flex items-center justify-center w-10 h-10 rounded text-accent hover:text-black dark:hover:text-neutral-200 hover:bg-accent/10 transition-colors"
  >
    {children}
  </a>
)

const LinkedInIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
)

const FacebookIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
)

const GoogleScholarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 3L1 9l4 2.18v2.81c0 .73.4 1.39 1 1.73l5 2.73 5-2.73c.6-.34 1-.99 1-1.73v-2.81l4-2.18-11-6z"/>
  </svg>
)

const OrcidIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256" fill="currentColor" fillRule="evenodd" aria-hidden>
    <path d="M256,128c0,70.7-57.3,128-128,128C57.3,256,0,198.7,0,128C0,57.3,57.3,0,128,0C198.7,0,256,57.3,256,128z M86.3,186.2H70.9V79.1h15.4v48.4V186.2z M108.9,79.1h41.6c39.6,0,57,28.3,57,53.6c0,27.5-21.5,53.6-56.8,53.6h-41.8V79.1z M124.3,172.4h24.5c34.9,0,42.9-26.5,42.9-39.7c0-21.5-13.7-39.7-43.7-39.7h-23.7V172.4z M88.7,56.8c0,5.5-4.5,10.1-10.1,10.1c-5.6,0-10.1-4.6-10.1-10.1c0-5.6,4.5-10.1,10.1-10.1C84.2,46.7,88.7,51.3,88.7,56.8z"/>
  </svg>
)

const HuggingFaceIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden>
    <path d="M16.781 3.277c2.997 1.704 4.844 4.851 4.844 8.258 0 .995-.155 1.955-.443 2.857a1.332 1.332 0 011.125.4 1.41 1.41 0 01.2 1.723c.204.165.352.385.428.632l.017.062c.06.222.12.69-.2 1.166.244.37.279.836.093 1.236-.255.57-.893 1.018-2.128 1.5l-.202.078-.131.048c-.478.173-.89.295-1.061.345l-.086.024c-.89.243-1.808.375-2.732.394-1.32 0-2.3-.36-2.923-1.067a9.852 9.852 0 01-3.18.018C9.778 21.647 8.802 22 7.494 22a11.249 11.249 0 01-2.541-.343l-.221-.06-.273-.08a16.574 16.574 0 01-1.175-.405c-1.237-.483-1.875-.93-2.13-1.501-.186-.4-.151-.867.093-1.236a1.42 1.42 0 01-.2-1.166c.069-.273.226-.516.447-.694a1.41 1.41 0 01.2-1.722c.233-.248.557-.391.917-.407l.078-.001a9.385 9.385 0 01-.44-2.85c0-3.407 1.847-6.554 4.844-8.258a9.822 9.822 0 019.687 0zM4.188 14.758c.125.687 2.357 2.35 2.14 2.707-.19.315-.796-.239-.948-.386l-.041-.04-.168-.147c-.561-.479-2.304-1.9-2.74-1.432-.43.46.119.859 1.055 1.42l.784.467.136.083c1.045.643 1.12.84.95 1.113-.188.295-3.07-2.1-3.34-1.083-.27 1.011 2.942 1.304 2.744 2.006-.2.7-2.265-1.324-2.685-.537-.425.79 2.913 1.718 2.94 1.725l.16.04.175.042c1.227.284 3.565.65 4.435-.604.673-.973.64-1.709-.248-2.61l-.057-.057c-.945-.928-1.495-2.288-1.495-2.288l-.017-.058-.025-.072c-.082-.22-.284-.639-.63-.584-.46.073-.798 1.21.12 1.933l.05.038c.977.721-.195 1.21-.573.534l-.058-.104-.143-.25c-.463-.799-1.282-2.111-1.739-2.397-.532-.332-.907-.148-.782.541zm14.842-.541c-.533.335-1.563 2.074-1.94 2.751a.613.613 0 01-.687.302.436.436 0 01-.176-.098.303.303 0 01-.049-.06l-.014-.028-.008-.02-.007-.019-.003-.013-.003-.017a.289.289 0 01-.004-.048c0-.12.071-.266.25-.427.026-.024.054-.047.084-.07l.047-.036c.022-.016.043-.032.063-.049.883-.71.573-1.81.131-1.917l-.031-.006-.056-.004a.368.368 0 00-.062.006l-.028.005-.042.014-.039.017-.028.015-.028.019-.036.027-.023.02c-.173.158-.273.428-.31.542l-.016.054s-.53 1.309-1.439 2.234l-.054.054c-.365.358-.596.69-.702 1.018-.143.437-.066.868.21 1.353.055.097.117.195.187.296.882 1.275 3.282.876 4.494.59l.286-.07.25-.074c.276-.084.736-.233 1.2-.42l.188-.077.065-.028.064-.028.124-.056.081-.038c.529-.252.964-.543.994-.827l.001-.036a.299.299 0 00-.037-.139c-.094-.176-.271-.212-.491-.168l-.045.01c-.044.01-.09.024-.136.04l-.097.035-.054.022c-.559.23-1.238.705-1.607.745h.006a.452.452 0 01-.05.003h-.024l-.024-.003-.023-.005c-.068-.016-.116-.06-.14-.142a.22.22 0 01-.005-.1c.062-.345.958-.595 1.713-.91l.066-.028c.528-.224.97-.483.985-.832v-.04a.47.47 0 00-.016-.098c-.048-.18-.175-.251-.36-.251-.785 0-2.55 1.36-2.92 1.36-.025 0-.048-.007-.058-.024a.6.6 0 01-.046-.088c-.1-.238.068-.462 1.06-1.066l.209-.126c.538-.32 1.01-.588 1.341-.831.29-.212.475-.406.503-.6l.003-.028c.008-.113-.038-.227-.147-.344a.266.266 0 00-.07-.054l-.034-.015-.013-.005a.403.403 0 00-.13-.02c-.162 0-.369.07-.595.18-.637.313-1.431.952-1.826 1.285l-.249.215-.033.033c-.08.078-.288.27-.493.386l-.071.037-.041.019a.535.535 0 01-.122.036h.005a.346.346 0 01-.031.003l.01-.001-.013.001c-.079.005-.145-.021-.19-.095a.113.113 0 01-.014-.065c.027-.465 2.034-1.991 2.152-2.642l.009-.048c.1-.65-.271-.817-.791-.493zM11.938 2.984c-4.798 0-8.688 3.829-8.688 8.55 0 .692.083 1.364.24 2.008l.008-.009c.252-.298.612-.46 1.017-.46.355.008.699.117.993.312.22.14.465.384.715.694.261-.372.69-.598 1.15-.605.852 0 1.367.728 1.562 1.383l.047.105.06.127c.192.396.595 1.139 1.143 1.68 1.06 1.04 1.324 2.115.8 3.266a8.865 8.865 0 002.024-.014c-.505-1.12-.26-2.17.74-3.186l.066-.066c.695-.684 1.157-1.69 1.252-1.912.195-.655.708-1.383 1.56-1.383.46.007.889.233 1.15.605.25-.31.495-.553.718-.694a1.87 1.87 0 01.99-.312c.357 0 .682.126.925.36.14-.61.215-1.245.215-1.898 0-4.722-3.89-8.55-8.687-8.55zm1.857 8.926l.439-.212c.553-.264.89-.383.89.152 0 1.093-.771 3.208-3.155 3.262h-.184c-2.325-.052-3.116-2.06-3.156-3.175l-.001-.087c0-1.107 1.452.586 3.25.586.716 0 1.379-.272 1.917-.526zm4.017-3.143c.45 0 .813.358.813.8 0 .441-.364.8-.813.8a.806.806 0 01-.812-.8c0-.442.364-.8.812-.8zm-11.624 0c.448 0 .812.358.812.8 0 .441-.364.8-.812.8a.806.806 0 01-.813-.8c0-.442.364-.8.813-.8zm7.79-.841c.32-.384.846-.54 1.33-.394.483.146.83.564.878 1.06.048.495-.212.97-.659 1.203-.322.168-.447-.477-.767-.585l.002-.003c-.287-.098-.772.362-.925.079a1.215 1.215 0 01.14-1.36zm-4.323 0c.322.384.377.92.14 1.36-.152.283-.64-.177-.925-.079l.003.003c-.108.036-.194.134-.273.24l-.118.165c-.11.15-.22.262-.377.18a1.226 1.226 0 01-.658-1.204c.048-.495.395-.913.878-1.059a1.262 1.262 0 011.33.394z" />
  </svg>
)

const SKILL_LINK_CLASSES = 'text-accent hover:underline'
const SKILL_LINK_PROPS = { className: SKILL_LINK_CLASSES, target: '_blank', rel: 'noopener noreferrer' }

const SKILLS = [
  { title: 'AI Governance & Assurance', text: 'Ethical Frameworks, Interpretability, Model Transparency, Evaluation & Assurance Methodology, Sociolinguistic Bias Analysis, AI Policy Analysis.' },
  { title: 'LLM & Post-Training', text: 'SFT, RLHF, Model Alignment, Prompt Engineering, RAG, Agentic AI, Evaluation Pipeline.' },
  {
    title: 'Frameworks & Tools',
    text: (
      <>
        <a href="https://pytorch.org/" {...SKILL_LINK_PROPS}>PyTorch</a>
        {', '}
        <a href="https://www.langchain.com/" {...SKILL_LINK_PROPS}>LangChain</a>
        {', '}
        <a href="https://huggingface.co/docs/transformers" {...SKILL_LINK_PROPS}>HuggingFace Transformers</a>
        {', '}
        <a href="https://azure.microsoft.com/" {...SKILL_LINK_PROPS}>Azure</a>
        {', '}
        <a href="https://aws.amazon.com/" {...SKILL_LINK_PROPS}>Amazon Web Services</a>
        {', '}
        <a href="https://wandb.ai/" {...SKILL_LINK_PROPS}>WandB</a>
        {', '}
        <a href="https://www.datadoghq.com/" {...SKILL_LINK_PROPS}>Datadog</a>
        {', '}
        <a href="https://rollbar.com/" {...SKILL_LINK_PROPS}>Rollbar</a>
        {', '}
        <a href="https://www.docker.com/" {...SKILL_LINK_PROPS}>Docker</a>
        {', '}
        <a href="https://cursor.com/" {...SKILL_LINK_PROPS}>Cursor</a>
        {', '}
        <a href="https://react.dev/" {...SKILL_LINK_PROPS}>React</a>
        {', '}
        <a href="https://tailwindcss.com/" {...SKILL_LINK_PROPS}>Tailwind</a>
        {', '}
        <a href="https://a2a-protocol.org/" {...SKILL_LINK_PROPS}>A2A</a>
        {', '}
        <a href="https://modelcontextprotocol.io/" {...SKILL_LINK_PROPS}>MCP</a>
        .
      </>
    ),
  },
  {
    title: 'Languages',
    text: (
      <>
        <a href="https://www.python.org/" {...SKILL_LINK_PROPS}>Python</a>
        {', '}
        <a href="https://en.wikipedia.org/wiki/SQL" {...SKILL_LINK_PROPS}>SQL</a>
        {', '}
        <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript" {...SKILL_LINK_PROPS}>JavaScript</a>
        {', '}
        <a href="https://isocpp.org/" {...SKILL_LINK_PROPS}>C++</a>
        .
      </>
    ),
  },
]

/** Newest first; only the first `RECENT_UPDATES_MAX` rows render. */
const RECENT_UPDATES_MAX = 5

const RECENT_UPDATES_ITEMS = [
  {
    key: '2026-12-20-eacl-2027',
    isoDate: '2026-12-20',
    date: 'December 20, 2026',
    body: (
      <>
        Our paper on a speech act typology of LLM agent failures in enterprise deployment was accepted to the EACL 2027 Industry Track.
      </>
    ),
  },
  {
    key: '2026-11-16-kusabi',
    isoDate: '2026-11-16',
    date: 'November 16, 2026',
    body: (
      <>
        I shared{' '}
        <a href="/projects/kusabi/" className="text-accent hover:underline">Kusabi</a>
        , a personal project: an AI desk companion with a calm face that holds conversations, interprets live and doubles as a mini PC, and a small study of where AI-assisted hardware design holds up.
      </>
    ),
  },
  {
    key: '2026-11-01-aites',
    isoDate: '2026-11-01',
    date: 'November 1, 2026',
    body: (
      <>
        I joined Money Forward's AI Transformation, Evaluation, and Safety Team, the company's in-house research lab, as an AI Safety Researcher.
      </>
    ),
  },
  {
    key: '2026-08-21-mmhrdc-health-ai-ethics',
    isoDate: '2026-08-21',
    date: 'August 21, 2026',
    body: (
      <>
        I gave a lecture on{' '}
        <a href="/lectures/current-issues-health-ai-ethics-2026.pdf" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">current issues in ethics in the integration of AI in healthcare</a>
        {' '}at the Metro Manila Health Research and Development Consortium.
      </>
    ),
  },
  {
    key: '2026-07-27-pax-silica',
    isoDate: '2026-07-27',
    date: 'July 27, 2026',
    body: (
      <>
        I released a{' '}
        <a href="/publications/pax-silica-esz-2026.pdf" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">working paper</a>
        {' '}on governance design for the Philippines' Pax Silica New Clark City AI hub.
      </>
    ),
  },
  {
    key: '2026-06-08-asian-englishes',
    isoDate: '2026-06-08',
    date: 'June 8, 2026',
    body: (
      <>
        I published an article on asymmetrical pluralism and how AI systems redistribute normative authority across Asian Englishes in{' '}
        <a href="/publications/asymmetrical-pluralism-normative-power-ai-asian-englishes.pdf" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer"><em>Asian Englishes</em></a>
        .
      </>
    ),
  },
]

const MEDIA_ITEMS = [
  {
    title: 'ACL 2026: On Building More Reliable and Trustworthy AI',
    url: 'https://global.moneyforward-dev.jp/2026/07/23/acl-2026/',
    outlet: 'Money Forward Engineering',
    domain: 'global.moneyforward-dev.jp',
    date: 'July 23, 2026',
    credit: 'Money Forward Developers',
  },
  {
    title: 'Breaking the illusion of language data scarcity in the Philippines',
    url: 'https://www.manilatimes.net/2024/11/10/opinion/columns/breaking-the-illusion-of-language-data-scarcity-in-the-philippines/2001098',
    outlet: 'The Manila Times',
    domain: 'manilatimes.net',
    date: 'November 10, 2024',
    credit: 'Guest column',
  },
  {
    title: 'Maya PH\'s open-source LLM, Godzilla 2, surpasses ChatGPT in truthfulness',
    url: 'https://www.rappler.com/technology/maya-philippines-open-source-llm-godzilla-2-surpasses-chatgpt-truthfulness/',
    outlet: 'Rappler',
    domain: 'rappler.com',
    date: 'September 6, 2023',
    credit: 'Reported by Jessica Bonifacio',
  },
  {
    title: 'Introducing: FinOPT by Maya PH',
    url: 'https://www.linkedin.com/posts/finopt-series-by-maya-ph-ugcPost-7086887981575278592-xmwf/',
    outlet: 'LinkedIn',
    domain: 'linkedin.com',
    date: 'June 2023',
    credit: 'Maya Philippines Public Affairs',
  },
]

const LECTURES = [
  { title: 'Current Issues in Ethics in the Integration of AI in Healthcare', date: 'August 21, 2026', venue: 'Metro Manila Health Research and Development Consortium', slides: '/lectures/current-issues-health-ai-ethics-2026.pdf' },
  { title: 'Ethics fatigue of the modern Sisyphus in the age of AI', date: 'April 12, 2026', venue: 'Association of Filipino Students in Japan', slides: '/lectures/ethics-fatigue-dunong-afsj-2026.pdf' },
  { title: 'Transformers for Natural Language Processing', date: 'February 9-11, 2026', venue: 'Tokyo University of Foreign Studies, Japan', slides: null },
  { title: 'Do the Models Hear Us? Artificial Intelligence and the (In)visibility of Migrant Voices and Languages', date: 'December 5, 2025', venue: '2nd International Conference on Migration Linguistics. University of Santo Tomas, Philippines', slides: '/lectures/do-the-models-hear-us-2025.pdf' },
  { title: 'LLM Theory to Practice Series', date: 'August 20, 2025', venue: 'Tokyo University of Foreign Studies, Japan', slides: ['/lectures/llm-theory-practice-1-rag-2025.pdf', '/lectures/llm-theory-practice-2-bert-2025.pdf'] },
  { title: 'Interpretability on how large language models process information', date: 'July 14, 2025', venue: 'De La Salle University, Philippines', slides: '/lectures/interpretability-llm-processing-2025.pdf' },
  { title: 'How does a machine know the matters of the heart? A lecture on emotion-based AI morality', date: 'June 6, 2024', venue: 'De La Salle University, Philippines', slides: '/lectures/matters-of-the-heart-2024.pdf' },
  { title: 'From generic to genius: Finetuning LLMs to enhance AI performance and reliability', date: 'May 30, 2024', venue: 'De La Salle University, Philippines', slides: '/lectures/generic-to-genius-2024.pdf' },
  { title: 'Text is superficial: Commonsense as dark matter of language', date: 'May 4, 2023', venue: 'University of the Philippines Manila', slides: '/lectures/text-is-superficial-2023.pdf' },
  { title: 'COVID-19 Guidelines in the Philippines, Singapore, the United Kingdom, and the United States: A Comparative Mixed Method Study', date: 'November 22, 2021', venue: 'Tokyo University of Foreign Studies, Singapore Association for Applied Linguistics, and Oxford Languages', slides: '/lectures/covid-19-guidelines-2021.pdf' },
  { title: 'Natural Language Processing 101: From Characters to Meaning', date: 'August 19, 2021', venue: 'NLPinas, University of the Philippines Diliman, and Philippine-California Advanced Research Institutes', slides: '/lectures/nlp-101-characters-to-meaning-2021.pdf' },
  { title: 'Artificial intelligence for natural language processing', date: 'March 6, 2020', venue: 'University of the Philippines Manila', slides: null },
]

const CONFERENCE_PRESENTATIONS = [
  {
    prefix: 'Catapang, J.K. (January 2026). ',
    title: 'Stance and Register Variation in Philippine English Journalism: Quantitative Evidence from Media Coverage of a National Controversy',
    suffix: '. The 56th Japanese Association of Asian Englishes (JAFAE) National Conference. Hiroshima, Japan.',
    slides: '/presentations/stance-reg-var-phe-journ-2026.pdf',
  },
  {
    prefix: 'Catapang, J.K. (June 2025). ',
    title: 'Explaining Lexical Innovations of Southeast Asian Englishes in Social Media: A Framework-Driven Survey',
    suffix: '. The 55th Japanese Association of Asian Englishes (JAFAE) National Conference. Chiba, Japan.',
    slides: '/presentations/lexical-innovations-sea-english-social-media-2025.pdf',
  },
]

const PUBLICATION_TAGS = ['LLMs', 'AI safety & evaluation', 'AI ethics & governance', 'Interpretability', 'World Englishes', 'Computational sociolinguistics', 'Migration linguistics', 'Applied ML & NLP']

const PUBLICATION_CARDS = [
  { category: 'workshop', title: 'Position: Toward a Metric Typology for Language Model Evaluation', authors: 'Catapang, J.K.', monthYear: 'July 2026', venue: 'GEM @ ACL 2026 · San Diego, CA, USA', citation: 'Catapang, J.K. (July 2026). <em>Position: Toward a Metric Typology for Language Model Evaluation</em>. Proceedings of the Fifth Workshop on Generation, Evaluation and Metrics (GEM). San Diego, California, USA. pp. 1015-1020. ACL.', pdfUrl: '/publications/metric-typology-gem-acl-2026.pdf', posterUrl: '/posters/metric-typology-gem-acl-2026-poster.pdf', tags: ['LLMs', 'AI safety & evaluation'], sdgs: [9, 17] },
  { category: 'workshop', title: 'When Image and Text Disagree: Cross-Modal Evidence Conflict in Multimodal Retrieval-Augmented Generation', authors: 'Catapang, J.K.', monthYear: 'July 2026', venue: 'MAGMaR @ ACL 2026 · San Diego, CA, USA', citation: 'Catapang, J.K. (July 2026). <em>When Image and Text Disagree: Cross-Modal Evidence Conflict in Multimodal Retrieval-Augmented Generation</em>. Proceedings of the 2nd Workshop on Multimodal Augmented Generation via MultimodAl Retrieval (MAGMaR 2026). San Diego, California, USA. pp. 1-10. ACL.', pdfUrl: '/publications/when-image-text-disagree-magmar-acl-2026.pdf', posterUrl: '/posters/when-image-text-disagree-magmar-acl-2026-poster.pdf', codeUrl: 'https://github.com/jaspercatapang/cmc-bench', tags: ['LLMs', 'AI safety & evaluation'], sdgs: [9, 10, 16] },
  { category: 'pending', order: 8, title: 'Simplified Before Automated: Social Media, Finish, and the Reception of Generative Images', authors: 'Catapang, J.K.', monthYear: 'Submitted', venue: '—', citation: 'Catapang, J.K. (submitted). <em>Simplified Before Automated: Social Media, Finish, and the Reception of Generative Images</em>.', pdfUrl: '', tags: ['LLMs', 'AI ethics & governance', 'Computational sociolinguistics'], sdgs: [8, 9, 10] },
  { category: 'pending', order: 1, title: 'Conyo English', authors: 'Borlongan, A.M., Catapang, J.K., Samejon, K., Asamura, S.', monthYear: 'In press · To be published December 2026', venue: 'Journal of English and Applied Linguistics, DLSU', citation: 'Borlongan, A.M., Catapang, J.K., Samejon, K., Asamura, S. (in press). <em>Conyo English</em>. Journal of English and Applied Linguistics. De La Salle University.', pdfUrl: '/publications/conyo-english.pdf', tags: ['World Englishes', 'Computational sociolinguistics'], sdgs: [4, 10] },
  { category: 'pending', order: 3, title: 'Orthogonality Is Not Disentanglement: Read Concepts with Filters, Not Patterns', authors: 'Catapang, J.K.', monthYear: 'Submitted', venue: '—', citation: 'Catapang, J.K. (submitted). <em>Orthogonality Is Not Disentanglement: Read Concepts with Filters, Not Patterns</em>.', pdfUrl: '/publications/orthogonality-is-not-disentanglement.pdf', codeUrl: 'https://github.com/jcatapang/car-orthogonality', tags: ['LLMs', 'Interpretability', 'AI safety & evaluation'], sdgs: [5, 10, 16] },
  { category: 'pending', order: 2, title: 'A Speech Act Typology of LLM Agent Failures in Enterprise Deployment', authors: 'Catapang, J.K., Nguyen, K.N., Benyous, K.B., Abrol, R., Cooray, R.', monthYear: 'Accepted', venue: 'EACL 2027 Industry Track', citation: 'Catapang, J.K., Nguyen, K.N., Benyous, K.B., Abrol, R., Cooray, R. (accepted). <em>A Speech Act Typology of LLM Agent Failures in Enterprise Deployment</em>. EACL 2027 Industry Track.', pdfUrl: '', tags: ['LLMs', 'AI safety & evaluation'], sdgs: [9, 16] },
  { category: 'pending', order: 4, title: 'Finkish Machines', authors: 'Catapang, J.K.', monthYear: 'Submitted', venue: '—', citation: 'Catapang, J.K. (submitted). <em>Finkish Machines</em>.', pdfUrl: '', tags: ['AI ethics & governance'] },
  { category: 'pending', order: 5, title: 'Self-Exercise Without Self-Government: Thinking for Yourself When Better Judgment Is No Longer Scarce', authors: 'Catapang, J.K.', monthYear: 'Submitted', venue: '—', citation: 'Catapang, J.K. (submitted). <em>Self-Exercise Without Self-Government: Thinking for Yourself When Better Judgment Is No Longer Scarce</em>.', pdfUrl: '', tags: ['AI ethics & governance'] },
  { category: 'pending', order: 6, title: 'Overruling the Editor: Large Language Model Proofreading and the Authority of Published Asian Englishes', authors: 'Catapang, J.K.', monthYear: 'Submitted', venue: '—', citation: 'Catapang, J.K. (submitted). <em>Overruling the Editor: Large Language Model Proofreading and the Authority of Published Asian Englishes</em>.', pdfUrl: '', tags: ['LLMs', 'AI ethics & governance', 'World Englishes'] },
  { category: 'pending', order: 7, title: 'Instrument, Object, Agent: Large Language Models and the Description of Variation and Change in World Englishes', authors: 'Catapang, J.K.', monthYear: 'Submitted', venue: '—', citation: 'Catapang, J.K. (submitted). <em>Instrument, Object, Agent: Large Language Models and the Description of Variation and Change in World Englishes</em>.', pdfUrl: '/publications/instrument-object-agent-world-englishes.pdf', tags: ['LLMs', 'World Englishes', 'Computational sociolinguistics'], sdgs: [4, 9, 10] },
  { category: 'journal', title: 'Asymmetrical Pluralism and the Normative Power of Artificial Intelligence in Asian Englishes', authors: 'Catapang, J.K.', monthYear: '2026', venue: 'Asian Englishes', citation: 'Catapang, J.K. (2026). <em>Asymmetrical Pluralism and the Normative Power of Artificial Intelligence in Asian Englishes</em>. Asian Englishes. <a href="https://doi.org/10.1080/13488678.2026.2685377" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1080/13488678.2026.2685377</a>', pdfUrl: '/publications/asymmetrical-pluralism-normative-power-ai-asian-englishes.pdf', codeUrl: 'https://doi.org/10.6084/m9.figshare.31354009', tags: ['LLMs', 'AI ethics & governance', 'World Englishes'], sdgs: [10, 16] },
  { category: 'journal', title: 'Building the Ethical AI Framework of the Future: From Philosophy to Practice', authors: 'Catapang, J.K.', monthYear: '2026', venue: 'AI and Ethics', citation: 'Catapang, J.K. (2026). <em>Building the Ethical AI Framework of the Future: From Philosophy to Practice</em>. AI and Ethics, 6, 150. <a href="https://doi.org/10.1007/s43681-026-01003-8" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1007/s43681-026-01003-8</a>', pdfUrl: '/publications/ethical-ai-framework-2026.pdf', tags: ['AI ethics & governance', 'AI safety & evaluation'], sdgs: [12, 13, 16, 17] },
  { category: 'journal', title: 'Language, Migration, and ChatGPT', authors: 'Catapang, J.K., Borlongan, A.M., & Go, M.A.C.', monthYear: '2025', venue: 'Journal of Modern Languages', citation: 'Catapang, J.K., Borlongan, A.M., & Go, M.A.C. (2025). <em>Language, Migration, and ChatGPT</em>. Journal of Modern Languages, 35(2), 167–189. <a href="https://doi.org/10.22452/jml.vol35no2.9" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">https://doi.org/10.22452/jml.vol35no2.9</a>', pdfUrl: '/publications/language-migration-chatgpt-2025.pdf', tags: ['LLMs', 'Migration linguistics', 'Computational sociolinguistics'], sdgs: [4, 8, 10] },
  { category: 'journal', title: 'Interdisciplinary Approach to Identify and Characterize COVID-19 Misinformation on Twitter: Mixed Methods Study', authors: 'Isip-Tan, I.T., Cleofas, J.V., Solano, G.A., Pillejera, J.G.A., Catapang, J.K.', monthYear: '2023', venue: 'JMIR Formative Research', citation: 'Isip-Tan, I.T., Cleofas, J.V., Solano, G.A., Pillejera, J.G.A., Catapang, J.K. (2023). <em>Interdisciplinary Approach to Identify and Characterize COVID-19 Misinformation on Twitter: Mixed Methods Study</em>. JMIR Formative Research, 7, e41134. <a href="https://formative.jmir.org/2023/1/e41134" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.2196/41134</a>', pdfUrl: '/publications/covid-misinformation-twitter-jmir-2023.pdf', tags: ['Computational sociolinguistics'], sdgs: [3, 9, 16] },
  { category: 'conference', title: 'Thesis Proposal: An Explainable Multimodal Framework for Detecting Harmful Content in Code-Switched Children\'s Media', authors: 'Guillermo, J.I.A., Catapang, J.K., & Oco, N.', monthYear: 'July 2026', venue: 'ACL 2026 (SRW) · San Diego, CA, USA', citation: 'Guillermo, J.I.A., Catapang, J.K., & Oco, N. (July 2026). <em>Thesis Proposal: An Explainable Multimodal Framework for Detecting Harmful Content in Code-Switched Children\'s Media</em>. Proceedings of the 64th Annual Meeting of the Association for Computational Linguistics (Volume 4: Student Research Workshop). San Diego, California, USA. pp. 450-462. ACL. <a href="https://aclanthology.org/2026.acl-srw.40/" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">aclanthology.org/2026.acl-srw.40</a>', pdfUrl: '/publications/thesis-proposal-multimodal-harmful-children-acl-2026.pdf', tags: ['AI safety & evaluation', 'Interpretability', 'Computational sociolinguistics'], sdgs: [3, 10, 16] },
  { category: 'conference', title: 'Explaining Bias in Internal Representations of Large Language Models via Concept Activation Vectors', authors: 'Catapang, J.K.', monthYear: 'July 2025', venue: 'NLDB 2025 · Kanazawa, Japan', citation: 'Catapang, J.K. (July 2025). <em>Explaining Bias in Internal Representations of Large Language Models via Concept Activation Vectors</em>. In: Ichise, R. (eds) Natural Language Processing and Information Systems. NLDB 2025. LNCS, vol 15836. Springer, Cham. <a href="https://doi.org/10.1007/978-3-031-97141-9_8" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1007/978-3-031-97141-9_8</a>', pdfUrl: '/publications/explaining-bias-cav-nldb-2025.pdf', codeUrl: 'https://github.com/jcatapang/bias-cavs', tags: ['LLMs', 'Interpretability', 'AI safety & evaluation'], sdgs: [5, 10, 16] },
  { category: 'conference', title: 'Can we repurpose multiple-choice question-answering models to rerank retrieved documents?', authors: 'Catapang, J.K.', monthYear: 'December 2024', venue: 'PACLIC 38 · Tokyo, Japan', citation: 'Catapang, J.K. (December 2024). <em>Can we repurpose multiple-choice question-answering models to rerank retrieved documents?</em> 38th Pacific Asia Conference on Language, Information and Computation. Tokyo, Japan. ACL. <a href="https://aclanthology.org/2024.paclic-1.85" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">aclanthology.org/2024.paclic-1.85</a>', pdfUrl: '/publications/paclic-38-rerank-2024.pdf', codeUrl: 'https://huggingface.co/jaspercatapang/R-star', tags: ['LLMs'], sdgs: [9] },
  { category: 'conference', title: 'Emotion-based Morality in Tagalog and English Scenarios (EMoTES-3K): A Parallel Corpus for Explaining (Im)morality of Actions', authors: 'Catapang, J.K., & Visperas, M.', monthYear: 'December 2023', venue: 'NLP4DH / IWCLUL 2023 · Tokyo, Japan', citation: 'Catapang, J.K., & Visperas, M. (December 2023). <em>Emotion-based Morality in Tagalog and English Scenarios (EMoTES-3K): A Parallel Corpus for Explaining (Im)morality of Actions</em>. Joint 3rd International Conference on Natural Language Processing for Digital Humanities and 8th International Workshop on Computational Linguistics for Uralic Languages. Tokyo, Japan. pp. 1-6. ACL. <a href="https://aclanthology.org/2023.nlp4dh-1.1" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">aclanthology.org/2023.nlp4dh-1.1</a>', pdfUrl: '/publications/emotes-3k-nlp4dh-2023.pdf', codeUrl: 'https://huggingface.co/collections/NLPinas/emotes-3k', tags: ['AI ethics & governance', 'Computational sociolinguistics'], sdgs: [4, 10, 16] },
  { category: 'conference', title: 'Improving detection of diabetic retinopathy in low-resolution images via latent diffusion', authors: 'Catapang, J.K., Santiago, D.E., & Isip-Tan, I.T.', monthYear: 'September 2023', venue: 'IEEE MIPR 2023 · Singapore', citation: 'Catapang, J.K., Santiago, D.E., & Isip-Tan, I.T. (September 2023). <em>Improving detection of diabetic retinopathy in low-resolution images via latent diffusion</em>. 2023 IEEE 6th International Conference on Multimedia Information Processing and Retrieval. Singapore, pp. 53-58. <a href="https://ieeexplore.ieee.org/document/10254404" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/MIPR59079.2023.00024</a>', pdfUrl: '/publications/diabetic-retinopathy-mipr-2023.pdf', codeUrl: 'https://github.com/jcatapang/AffiDAVIT', tags: ['Applied ML & NLP'], sdgs: [3, 9, 10] },
  { category: 'conference', title: 'On Modern Text-to-SQL Semantic Parsing Methodologies for Natural Language Interface to Databases: A Comparative Study', authors: 'Visperas, M., Adoptante, A.J., Borjal, C.J., Abia, M.T., Catapang, J.K., Peramo, E.', monthYear: 'February 2023', venue: 'ICAIIC 2023 · Bali, Indonesia', citation: 'Visperas, M., Adoptante, A.J., Borjal, C.J., Abia, M.T., Catapang, J.K., Peramo, E. (February 2023). <em>On Modern Text-to-SQL Semantic Parsing Methodologies for Natural Language Interface to Databases: A Comparative Study</em>. 2023 International Conference on Artificial Intelligence in Information and Communication. Bali, Indonesia. pp. 390-396. <a href="https://ieeexplore.ieee.org/document/10067134" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ICAIIC57133.2023.10067134</a>', pdfUrl: '/publications/text-to-sql-comparative-study-icaiic-2023.pdf', tags: ['Applied ML & NLP'], sdgs: [4, 9] },
  { category: 'conference', title: 'Parallel Corpus Curation for Filipino Text-to-SQL Semantic Parsing', authors: 'Borjal, C.J., Visperas, M., Adoptante, A.J., Abia, M.T., Catapang, J.K., Peramo, E.', monthYear: 'February 2023', venue: 'ICAIIC 2023 · Bali, Indonesia', citation: 'Borjal, C.J., Visperas, M., Adoptante, A.J., Abia, M.T., Catapang, J.K., Peramo, E. (February 2023). <em>Parallel Corpus Curation for Filipino Text-to-SQL Semantic Parsing</em>. 2023 International Conference on Artificial Intelligence in Information and Communication. Bali, Indonesia. pp. 163-169. IEEE. <a href="https://ieeexplore.ieee.org/document/10066976" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ICAIIC57133.2023.10066976</a>', pdfUrl: '/publications/parallel-corpus-filipino-text-to-sql-2023.pdf', tags: ['Applied ML & NLP'], sdgs: [4, 9, 10] },
  { category: 'conference', title: 'Hadamard Estimated Attention Transformer (HEAT): Fast Approximation of Dot Product Self-attention for Transformers Using Low-Rank Projection of Hadamard Product', authors: 'Catapang, J.K.', monthYear: 'November 2022', venue: 'IEEE ISCMI 2022 · Toronto, Canada', citation: 'Catapang, J.K. (November 2022). <em>Hadamard Estimated Attention Transformer (HEAT): Fast Approximation of Dot Product Self-attention for Transformers Using Low-Rank Projection of Hadamard Product</em>. 2022 International Conference on Soft Computing & Machine Intelligence. Toronto, Canada. pp. 203-206. IEEE. <a href="https://ieeexplore.ieee.org/document/10068484" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ISCMI56532.2022.10068484</a>', pdfUrl: '/publications/heat-iscmi-2022.pdf', tags: ['LLMs'], sdgs: [7, 9] },
  { category: 'conference', title: 'Optimizing Speed and Accuracy Trade-off in Machine Learning Models via Stochastic Gradient Descent Approximation', authors: 'Catapang, J.K.', monthYear: 'November 2022', venue: 'IEEE ISCMI 2022 · Toronto, Canada', citation: 'Catapang, J.K. (November 2022). <em>Optimizing Speed and Accuracy Trade-off in Machine Learning Models via Stochastic Gradient Descent Approximation</em>. 2022 International Conference on Soft Computing & Machine Intelligence. Toronto, Canada. pp. 124-128. IEEE. <a href="https://ieeexplore.ieee.org/document/10068476" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ISCMI56532.2022.10068476</a>', pdfUrl: '/publications/speed-accuracy-sgd-iscmi-2022.pdf', tags: ['Applied ML & NLP'], sdgs: [9] },
  { category: 'conference', title: 'Identification and Analysis of COVID-19-related Misinformation Tweets via Kullback-Leibler Divergence for Informativeness and Phraseness and Biterm Topic Modeling', authors: 'Clamor, T.D.S., Solano, G.A., Oco, N., Catapang, J.K., Cleofas, J.V., & Isip-Tan, I.T.', monthYear: 'February 2022', venue: 'ICAIIC 2022 · Jeju, South Korea', citation: 'Clamor, T.D.S., Solano, G.A., Oco, N., Catapang, J.K., Cleofas, J.V., & Isip-Tan, I.T. (February 2022). <em>Identification and Analysis of COVID-19-related Misinformation Tweets via Kullback-Leibler Divergence for Informativeness and Phraseness and Biterm Topic Modeling</em>. 2022 International Conference on Artificial Intelligence in Information and Communication. Jeju, South Korea. pp. 451-456. IEEE. <a href="https://ieeexplore.ieee.org/document/9722623" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ICAIIC54071.2022.9722623</a>', pdfUrl: '/publications/covid-misinformation-tweets-icaiic-2022.pdf', tags: ['Computational sociolinguistics'], sdgs: [3, 9, 16] },
  { category: 'conference', title: 'Topic Modeling, Clade-assisted Sentiment Analysis, and Vaccine Brand Reputation Analysis of COVID-19 Vaccine-related Facebook Comments in the Philippines', authors: 'Catapang, J.K., & Cleofas, J.V.', monthYear: 'January 2022', venue: 'IEEE ICSC 2022 · Laguna Hills, CA, USA', citation: 'Catapang, J.K., & Cleofas, J.V. (January 2022). <em>Topic Modeling, Clade-assisted Sentiment Analysis, and Vaccine Brand Reputation Analysis of COVID-19 Vaccine-related Facebook Comments in the Philippines</em>. 2022 IEEE International Conference on Semantic Computing. Laguna Hills, California, USA. pp. 123-130. IEEE. <a href="https://ieeexplore.ieee.org/document/9736280" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ICSC52841.2022.00026</a>', pdfUrl: '/publications/topic-modeling-vaccine-facebook-icsc-2022.pdf', codeUrl: 'https://github.com/jcatapang/COVID-19-VERTEBRATE', tags: ['Computational sociolinguistics'], sdgs: [3, 12, 16] },
  { category: 'conference', title: 'A Floyd-Warshall-based Reoptimization of Q Matrix on the Single DVRPPD with On-demand Cancellations', authors: 'Catapang, J.K., & Solano, G.A.', monthYear: 'October 2021', venue: 'ICTC 2021 · Jeju, South Korea', citation: 'Catapang, J.K., & Solano, G.A. (October 2021). <em>A Floyd-Warshall-based Reoptimization of Q Matrix on the Single DVRPPD with On-demand Cancellations</em>. 2021 International Conference on Information and Communication Technology Convergence. Jeju, South Korea. pp. 172-177. IEEE. <a href="https://ieeexplore.ieee.org/document/9621108" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ICTC52510.2021.9621108</a>', pdfUrl: '/publications/floyd-warshall-dvrppd-ictc-2021.pdf', codeUrl: 'https://colab.research.google.com/drive/1t9QDIdOj56NdllEwR2vHX45aQB4cWR8t', tags: ['Applied ML & NLP'], sdgs: [9, 11] },
  { category: 'conference', title: 'A Bilingual Chatbot Using Support Vector Classifier on an Automatic Corpus Engine Dataset', authors: 'Catapang, J.K., Solano, G.A., & Oco, N.', monthYear: 'February 2020', venue: 'ICAIIC 2020 · Fukuoka, Japan', citation: 'Catapang, J.K., Solano, G.A., & Oco, N. (February 2020). <em>A Bilingual Chatbot Using Support Vector Classifier on an Automatic Corpus Engine Dataset</em>. 2020 International Conference on Artificial Intelligence in Information and Communication. Fukuoka, Japan. pp. 187-192. IEEE. <a href="https://ieeexplore.ieee.org/document/9065208" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">DOI: 10.1109/ICAIIC48513.2020.9065208</a>', pdfUrl: '/publications/bilingual-chatbot-icaiic-2020.pdf', tags: ['Applied ML & NLP'], sdgs: [8, 9, 10] },
]

const PAX_SILICA_PAPER = {
  title: "Governance Design for the Philippines' Pax Silica Economic Security Zone",
  subtitle: 'A Constraints-Before-Compensation Framework for AI Infrastructure Host Agreements',
  authors: 'Catapang, J.K.',
  monthYear: 'July 2026',
  citation: "Catapang, J.K. (2026). <em>Governance Design for the Philippines' Pax Silica Economic Security Zone: A Constraints-Before-Compensation Framework for AI Infrastructure Host Agreements</em>. Working paper. Graduate School of Global Studies, Tokyo University of Foreign Studies. <em style=\"color:inherit;opacity:.6\">[Temporary citation — preprint, venue not yet assigned.]</em>",
  pdfUrl: '/publications/pax-silica-esz-2026.pdf',
  coverImage: '/publications/pax-silica-esz-2026-cover.png',
  abstract: 'The November 2026 framework agreement for New Clark City will make the Philippines the first country to host a physical facility of the Pax Silica economic security bloc: a 1,618-hectare AI infrastructure zone on a former United States military base in Tarlac Province. These negotiations are not only about whether to proceed, but about what proceeding means. This paper takes a conditional-proceed position — neither cancellation nor acceleration — occupying the middle ground that no existing government document or coalition has yet articulated rigorously. The central analytical device is a three-way cost taxonomy: compensable costs (relocation, lost income) answerable with money; mitigable costs (water stress, grid pressure, pollution) answerable with engineering; and non-compensable costs (extinguished ancestral domain claims, irreversible aquifer loss, foreclosed ways of life) answerable by neither. Standard cost-benefit analysis converts the third category into the first by pricing everything; this paper argues the error is analytical, not merely ethical. The corrective is the Constraints-Before-Compensation (CBC) framework: a three-gate evaluation architecture requiring rights preconditions and critical natural capital screening to be settled before any distributional analysis begins. Twelve draft instruments translate the framework into agreement language.',
  tldr: "Standard cost-benefit analysis can price relocation and lost income, but cannot price the extinguishment of ancestral domain or irreversible aquifer depletion. This paper proposes the Constraints-Before-Compensation (CBC) framework — a three-gate governance architecture requiring rights preconditions and environmental caps to be locked into the agreement before any distributional negotiation begins. Whatever the Philippines signs by November 2026 becomes the template every subsequent Pax Silica host country is offered.",
  keywords: ['AI governance', 'Pax Silica', 'indigenous rights', 'FPIC', 'sovereign AI', 'Philippines'],
  sdgs: [10, 15, 16, 17],
}

/** Pending: explicit order when set, otherwise highlighted → dated → in press → submitted → title A→Z. */
const comparePendingPublications = (a, b) => {
  if (a.order !== undefined && b.order !== undefined) return a.order - b.order
  if (a.order !== undefined) return -1
  if (b.order !== undefined) return 1
  const rank = (p) => {
    if (p.featured) return 0
    if (p.monthYear === 'July 2026') return 1
    if (p.monthYear === 'In press') return 2
    return 3
  }
  const d = rank(a) - rank(b)
  return d !== 0 ? d : a.title.localeCompare(b.title)
}

const EXPERIENCE_ENTRIES = [
  {
    role: 'AI Safety Researcher',
    company: 'Money Forward',
    date: 'Nov 2026 – Present',
    location: 'Tokyo, Japan',
    desc: 'I research AI safety at the AI Transformation, Evaluation, and Safety Team, Money Forward’s in-house research lab for AI transformation, evaluation, and safety.',
    bullets: [
      'Transitioned from AI Agent Development Lead to AI safety research starting Nov 2026.',
      '<strong>Model Context &amp; Harness R&amp;D:</strong> Drive research and development from ideation through implementation to evaluation on model context and agent harness design—how the context supplied to a model, and the harness that orchestrates it, shape its safety and reliability.',
    ],
  },
  {
    role: 'AI Agent Development Lead',
    company: 'Money Forward',
    date: 'Jan 2026 – Oct 2026',
    location: 'Tokyo, Japan',
    desc: 'I lead the design, development, and delivery of internal AI modules at Money Forward, overseeing cross-team execution while ensuring alignment among product intent, technical architecture, and operational constraints.',
    bullets: [
      'Expanded scope from lead AI decision quality to end-to-end ownership of internal products’ AI agent development and delivery across multiple initiatives.',
      'Work closely with product managers, engineering leads, platform teams, and senior stakeholders to define agent roadmaps, prioritize features, and coordinate releases.',
      '<strong>AI Cowork:</strong> Lead cross-functional execution of high-impact AI agent initiatives; DAG-based planning, multi-agent interfacing, and orchestration. <a href="https://corp.moneyforward.com/en/news/release/service/20260407-mf-press-1/" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">[press]</a>',
      '<strong>Accounting Agent:</strong> Architected and shipped a production-grade accounting automation agent—owned the full lifecycle from design through enterprise deployment; scaled automation coverage and throughput while driving step-change gains in reliability and quality (task completion rate, error reduction).',
    ],
    meta: 'Python, Azure, A2A, MCP, PyTorch, Cursor, GPT-5 · Japanese, English',
  },
  {
    role: 'AI Evaluation Lead',
    company: 'Money Forward',
    date: 'Sep 2025 – Dec 2025',
    location: 'Tokyo, Japan',
    desc: 'Led AI quality enforcement and research for the Expense AI Agent, ensuring robust schema design, reliable rule retrieval, and agent performance benchmarking.',
    bullets: [
      '<strong>Valid8R (LLM Evaluation Suite):</strong> Architected a scalable pipeline to benchmark agent performance; automated regression testing reduced iteration time for model alignment experiments by 75%; reduced manual QA by ~40%.',
      '<strong>Expense Agent:</strong> Spearheaded schema development and quality evaluation pipelines in the expense agent; achieved 45% improvement in rule retrieval precision.',
      'Screened ~10 candidates for Principal AI QA Engineer roles.',
    ],
    meta: 'Python, Azure, A2A, MCP, PyTorch, Cursor, GPT-5 · Japanese, English',
  },
  {
    role: 'Senior AI Engineer',
    company: 'Money Forward',
    date: 'Aug 2024 – Aug 2025',
    location: 'Tokyo, Japan',
    desc: 'Researched and developed components and modules for the internal AI assistant project, powered by state-of-the-art generative AI technologies.',
    bullets: [
      '<strong>AI Agent Platform:</strong> Developed modular A2A hybrid architecture; reduced MTTR for internal AI assistant tasks by 60%.',
      '<strong>SQL Generator:</strong> Reduced engineering toil by 40% and boosted query generation speed by 5x via RAG-like architecture.',
      '<strong>GraphQL Generator:</strong> Scaled automation to cover 150% more production database schemas; handled over 70% of common query types.',
    ],
    meta: 'Python, Azure, Cursor, LangChain, GPT-5, GPT-4o, Docker, Ruby, Kotlin, Gradle, Redis',
  },
  {
    role: 'NLP Lead',
    company: 'Maya Philippines',
    date: 'Apr 2023 – Jul 2024',
    location: 'Mandaluyong City, Philippines',
    desc: 'Researched and developed ethical NLP technologies for the Maya fintech app; supervised the Chatbot (NLP) team in the Data Science department.',
    bullets: [
      '<strong>GodziLLa-2:</strong> Achieved rank #2 on the Hugging Face Open LLM leaderboard with local media coverage; surpassed GPT-3.5 and GPT-4 on a truthfulness benchmark.',
      '<strong>FinOPT:</strong> Led the release of a family of open-source financial LLMs (125M, 350M, and 1.3B parameters) fine-tuned on a financial question-answering dataset; published on Hugging Face to advance AI and ML literacy in Philippine fintech. <a href="https://huggingface.co/MayaPH/FinOPT-Franklin" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">[models]</a>',
      '<strong>Mayari:</strong> Developed and deployed an LLM-powered RAG agent handling ~40k daily active sessions. Achieved a 95% resolution rate (up from 61% manual), resulting in a 58% gain in support efficiency, a 56% reduction in ticket costs, and a 1.8x increase in stakeholder promoter score.',
      'Supervised a cross-functional NLP team of 4 engineers.',
    ],
    meta: 'Python, PyTorch, Hugging Face, LangChain, spaCy, LanceDB, AWS · Filipino, English',
  },
  {
    role: 'Lead Machine Learning Engineer',
    company: 'Docquity',
    date: 'May 2022 – Nov 2022',
    location: 'Bonifacio Global City, Philippines',
    desc: 'Researched and developed ethical ML, NLP, and biology-inspired technologies for the SEA region; led NLP projects and prompt engineering for LLMs (e.g. GPT-3).',
    bullets: [
      '<strong>Actionome:</strong> Analysis of over 300,000 users\' behavior through genome-like processing of in-app actions; shortened delivery of user behavior reports from 1 week to less than an hour.',
    ],
    meta: 'Python, GPT-3, PyTorch, Hugging Face, AWS, Amazon Redshift, Whisper · English, Indonesian, Malaysian, Vietnamese, Thai',
  },
  {
    role: 'Machine Learning Lead',
    company: 'Augmented Intelligence Pros',
    date: 'Feb 2021 – Apr 2022',
    location: 'Silicon Valley, CA, USA',
    desc: 'Researched and developed AI and NLP frameworks and models across the company\'s product modules in online gaming and learning management systems.',
    bullets: [
      '<strong>Chat Deviation Handler:</strong> Transformer-based handling of conversation deviation via PPO reinforcement learning; lessened unhandled user message cases by 75%.',
    ],
    meta: 'Python, PyTorch, TensorFlow, Hugging Face, wav2vec, spaCy · Chinese, English',
  },
  {
    role: 'Machine Learning Lead',
    company: 'Alfafusion',
    date: 'Jul 2020 – Jan 2021',
    location: 'Quezon City, Philippines',
    desc: 'Managed all operations in AI, NLP, and analytics; pioneered the company’s first AI Lab; recruited and mentored junior engineers.',
    meta: 'Python, RasaNLU, Scikit-Learn, Statsmodels, spaCy, Flask · Filipino, English',
  },
  {
    role: 'AI Engineer',
    company: 'Monster Group (UK)',
    date: 'Aug 2020 – Dec 2020',
    location: 'York, UK',
    desc: 'Developed tools to improve SEO and to reverse engineer search result algorithms through deep learning and NLP.',
    meta: 'Python, Scikit-Learn, imblearn, Beautiful Soup, SciPy, JavaScript',
  },
  {
    role: 'Business Intelligence Engineer',
    company: 'Roxas Holdings, Inc.',
    date: 'May 2019 – Dec 2019',
    location: 'Taguig City, Philippines',
    desc: 'Developed and maintained administrative dashboards regarding the company\'s production data.',
    meta: 'Python, PHP, MySQL, MS SQL, Power BI, Statsmodels',
  },
  {
    role: 'Analytics Lecturer',
    company: 'De La Salle - College of Saint Benilde',
    date: 'Aug 2021 – May 2024',
    location: 'Manila, Philippines',
    desc: 'Advised and paneled for undergraduate theses and defenses under the Business Intelligence and Analytics Programme. Taught classes in data analytics and AI ethics.',
  },
]

function MobileIntro({ theme, setTheme }) {
  const navItems = [
    { href: '#skills', label: 'Technical skills' },
    { href: '#about', label: 'About' },
    { href: '#recent-updates', label: 'Updates' },
    { href: '#experience', label: 'Experience' },
    { href: '#research', label: 'Research' },
    { href: '#projects', label: 'Projects' },
    { href: '#grants', label: 'Grants' },
    { href: '#publications', label: 'Publications' },
    { href: '#media', label: 'Media' },
  ]
  return (
    <div className="md:hidden print:hidden px-6 py-8 border-b border-gray-200 dark:border-charcoal-700 bg-surface">
      <div className="flex flex-col items-center text-center mb-6">
        <img src="/professional_headshot.jpeg?v=2" alt="Jasper Kyle Catapang" width={88} height={88} className="w-[88px] h-[88px] shrink-0 rounded-full object-cover mb-4" />
        <h1 className="font-sans text-2xl font-bold tracking-tight text-black dark:text-neutral-200 mb-2">Jasper Kyle Catapang</h1>
        <p className="text-base text-gray-600 dark:text-neutral-400 mb-1">Explainable AI · LLM Post-Training · AI Governance</p>
        <p className="text-sm text-gray-600 dark:text-neutral-400 italic mb-2">PhD Candidate, Tokyo University of Foreign Studies</p>
        <p className="text-sm text-gray-600 dark:text-neutral-400 mb-4">
          <a href={cvPdfHref} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">[CV]</a>
          {' '}(as of {CV_AS_OF})
        </p>
        <div className="space-y-2 flex flex-col items-center">
          <a href="mailto:jasperkylecatapang@gmail.com" className="font-medium text-accent hover:underline text-sm">jasperkylecatapang@gmail.com</a>
          <div className="flex flex-wrap gap-1 justify-center items-center">
            <ThemeToggleButton theme={theme} setTheme={setTheme} />
            <IconLink href="https://www.linkedin.com/in/jcatapang/" label="LinkedIn"><LinkedInIcon /></IconLink>
            <IconLink href="https://www.facebook.com/jcatapang07/" label="Facebook"><FacebookIcon /></IconLink>
            <IconLink href="https://scholar.google.com/citations?user=yNIX3HQAAAAJ" label="Google Scholar"><GoogleScholarIcon /></IconLink>
            <IconLink href="https://orcid.org/0000-0002-4510-0975" label="ORCID"><OrcidIcon /></IconLink>
            <IconLink href="https://huggingface.co/jaspercatapang" label="Hugging Face"><HuggingFaceIcon /></IconLink>
          </div>
          <p className="text-sm text-gray-600 dark:text-neutral-400 m-0">Suginami, Tokyo, Japan</p>
        </div>
      </div>
      <nav className="flex flex-wrap gap-3 justify-center">
        {navItems.map(({ href, label }) => (
          <a key={href} href={href} className="text-sm font-medium uppercase tracking-widest text-gray-600 dark:text-neutral-400 hover:text-accent transition-colors">
            {label}
          </a>
        ))}
        <a href="/notes/" className="text-sm font-medium uppercase tracking-widest text-gray-600 dark:text-neutral-400 hover:text-accent transition-colors">
          Notes ↗
        </a>
      </nav>
    </div>
  )
}

function Sidebar({ theme, setTheme }) {
  return (
    <aside className="hidden md:block print:hidden w-72 shrink-0 border-r border-gray-200 dark:border-charcoal-700 bg-surface min-h-screen sticky top-0 py-8 px-6">
      <div className="space-y-10">
        <div>
          <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b border-gray-200 dark:border-charcoal-700">
            <h2 className="font-sans text-sm font-semibold uppercase tracking-widest text-gray-600 dark:text-neutral-400 m-0">
              Contact
            </h2>
            <ThemeToggleButton theme={theme} setTheme={setTheme} className="shrink-0" />
          </div>
          <div className="space-y-3">
            <a href="mailto:jasperkylecatapang@gmail.com" className="block font-medium text-accent hover:underline text-sm">jasperkylecatapang@gmail.com</a>
            <div className="flex flex-wrap gap-1 pt-1">
              <IconLink href="https://www.linkedin.com/in/jcatapang/" label="LinkedIn">
                <LinkedInIcon />
              </IconLink>
              <IconLink href="https://www.facebook.com/jcatapang07/" label="Facebook">
                <FacebookIcon />
              </IconLink>
              <IconLink href="https://scholar.google.com/citations?user=yNIX3HQAAAAJ" label="Google Scholar">
                <GoogleScholarIcon />
              </IconLink>
              <IconLink href="https://orcid.org/0000-0002-4510-0975" label="ORCID">
                <OrcidIcon />
              </IconLink>
              <IconLink href="https://huggingface.co/jaspercatapang" label="Hugging Face">
                <HuggingFaceIcon />
              </IconLink>
            </div>
            <p className="text-sm text-gray-600 dark:text-neutral-400 m-0">Suginami, Tokyo, Japan</p>
          </div>
        </div>
        <div>
          <h2 className="font-sans text-sm font-semibold uppercase tracking-widest text-gray-600 dark:text-neutral-400 mb-4 pb-2 border-b border-gray-200 dark:border-charcoal-700">
            Technical Skills
          </h2>
          <div className="space-y-4">
            {SKILLS.map(({ title, text }) => (
              <div key={title} className="p-3 pl-4 bg-white dark:bg-charcoal-950 rounded border-l-4 border-accent">
                <h4 className="font-sans text-xs font-semibold uppercase tracking-wide text-accent m-0 mb-1">{title}</h4>
                <p className="text-[0.875rem] m-0 text-gray-700 dark:text-neutral-300">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}

/** Newest-first vertical timeline capped at {@link RECENT_UPDATES_MAX} entries; spine fades below the oldest shown row. Section title lives on the wrapping {@link Section}. */
function RecentUpdatesTimeline() {
  const items = RECENT_UPDATES_ITEMS.slice(0, RECENT_UPDATES_MAX)

  return (
    <div className="max-w-[38rem]">
      <ul className="m-0 list-none p-0" aria-label="Recent updates timeline">
        {items.map((item, i) => {
          const isLast = i === items.length - 1
          return (
            <li key={item.key} className={`relative m-0 ${isLast ? 'pb-0' : 'pb-8'} pl-10`}>
              <span
                className="absolute left-0 top-[0.4375rem] z-[1] box-border h-3 w-3 rounded-full border-2 border-accent bg-white ring-4 ring-white dark:bg-charcoal-950 dark:ring-charcoal-950"
                aria-hidden
              />
              {!isLast && (
                <span
                  className="pointer-events-none absolute left-[5px] top-[calc(0.4375rem+0.75rem)] bottom-0 z-0 w-0.5 bg-gray-300 dark:bg-charcoal-600"
                  aria-hidden
                />
              )}
              {isLast && (
                <span
                  className="pointer-events-none absolute left-[5px] top-[calc(0.4375rem+0.75rem)] z-0 h-16 w-0.5 bg-gradient-to-b from-gray-300 to-transparent dark:from-charcoal-600 dark:to-transparent"
                  aria-hidden
                />
              )}
              <time className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-neutral-500 mb-1.5 tabular-nums" dateTime={item.isoDate}>
                {item.date}
              </time>
              <p className="m-0 text-[0.95rem] leading-relaxed text-gray-700 dark:text-neutral-300">{item.body}</p>
            </li>
          )
        })}
      </ul>
      <p className="m-0 mt-3 pl-10 text-lg leading-none text-gray-400 dark:text-neutral-600 select-none" aria-hidden>…</p>
    </div>
  )
}

export default function App() {
  const [theme, setTheme] = useState(getPreferredTheme)
  const [showAllExperience, setShowAllExperience] = useState(false)
  const [pubTagFilter, setPubTagFilter] = useState([])
  useEffect(() => {
    syncDomTheme(theme)
  }, [theme])
  const firstExperience = EXPERIENCE_ENTRIES[0]
  const matchesTagFilter = (pub) => !pubTagFilter.length || (pub.tags && pubTagFilter.some((t) => pub.tags.includes(t)))
  const restExperience = EXPERIENCE_ENTRIES.slice(1)

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      <a
        href="#main-content"
        className="absolute left-4 top-4 -translate-y-[200%] z-[100] px-4 py-2 bg-accent text-white font-medium rounded focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-charcoal-950 focus:ring-accent transition-transform print:hidden"
      >
        Skip to main content
      </a>
      <MobileIntro theme={theme} setTheme={setTheme} />
      <Sidebar theme={theme} setTheme={setTheme} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="hidden md:block print:hidden sticky top-0 z-10 bg-white/92 dark:bg-charcoal-950/92 backdrop-blur-md border-b border-gray-200 dark:border-charcoal-700">
          <nav className="px-8 py-6 flex flex-wrap gap-4">
            {[
              ['About', 'about'],
              ['Updates', 'recent-updates'],
              ['Experience', 'experience'],
              ['Research', 'research'],
              ['Projects', 'projects'],
              ['Grants', 'grants'],
              ['Publications', 'publications'],
              ['Media', 'media'],
            ].map(([label, id]) => (
              <a
                key={id}
                href={`#${id}`}
                className="text-sm font-medium uppercase tracking-widest text-gray-600 dark:text-neutral-400 hover:text-accent transition-colors"
              >
                {label}
              </a>
            ))}
            <a
              href="/notes/"
              className="text-sm font-medium uppercase tracking-widest text-gray-600 dark:text-neutral-400 hover:text-accent transition-colors"
            >
              Notes ↗
            </a>
          </nav>
        </header>

        <main id="main-content" className="flex-1 px-6 md:px-8 pb-10 max-w-4xl" tabIndex={-1}>
          <section id="hero" className="hidden md:block py-12 border-b border-gray-200 dark:border-charcoal-700">
            <div className="flex gap-6 items-center">
              <img src="/professional_headshot.jpeg?v=2" alt="Jasper Kyle Catapang" width={128} height={128} className="w-32 h-32 shrink-0 rounded-full object-cover aspect-square" />
              <div className="min-w-0">
                <h1 className="font-sans text-3xl md:text-4xl font-bold tracking-tight text-black dark:text-neutral-200 mb-1.5">
                  Jasper Kyle Catapang
                </h1>
                <p className="text-lg text-gray-600 dark:text-neutral-400 mb-1">Explainable AI · LLM Post-Training · AI Governance</p>
                <p className="text-[0.95rem] text-gray-600 dark:text-neutral-400 italic mb-1">PhD Candidate, Tokyo University of Foreign Studies</p>
                <p className="text-sm text-gray-600 dark:text-neutral-400">
                  <a href={cvPdfHref} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">[CV]</a>
                  {' '}(as of {CV_AS_OF})
                </p>
              </div>
            </div>
          </section>

          <Section id="about" title="About">
            <div className="max-w-[38rem] space-y-4">
              <p>
                Jasper Kyle Catapang is an AI Safety Researcher at Money Forward in Tokyo and a doctoral candidate at the Tokyo University of Foreign Studies. His work is about the gap between AI systems that appear to work and systems that do: bias hidden inside a language model’s representations, evaluations that measure less than they claim, and governance that reads well on paper and goes unenforced in practice.
              </p>
              <p>
                The same question runs through his research on language. He studies how large language models quietly acquire authority over how people write, with a focus on Philippine and other Asian Englishes, and what that does to language, culture, and power.
              </p>
              <p>
                Before Money Forward he led NLP at Maya Philippines, where he built GodziLLa-2, which reached #2 on the Hugging Face Open LLM Leaderboard, and the FinOPT family of financial LLMs. His research appears in AI and Ethics, Asian Englishes, and ACL workshop proceedings.
              </p>
            </div>
          </Section>

          <Section id="recent-updates" title="Recent updates">
            <RecentUpdatesTimeline />
          </Section>

          <section id="skills" className="md:hidden py-8 border-b border-gray-200 dark:border-charcoal-700">
            <h2 className="font-sans text-xl font-semibold uppercase tracking-widest text-gray-600 dark:text-neutral-400 mb-4 pb-2 border-b border-gray-200 dark:border-charcoal-700">Technical Skills</h2>
            <div className="space-y-4">
              {SKILLS.map(({ title, text }) => (
                <div key={title} className="p-3 pl-4 bg-surface rounded border-l-4 border-accent">
                  <h4 className="font-sans text-xs font-semibold uppercase tracking-wide text-accent m-0 mb-1">{title}</h4>
                  <p className="text-[0.875rem] m-0 text-gray-700 dark:text-neutral-300">{text}</p>
                </div>
              ))}
            </div>
          </section>

          <Section id="experience" title="Experience">
            <Entry
              role={firstExperience.role}
              company={firstExperience.company}
              date={firstExperience.date}
              location={firstExperience.location}
              desc={firstExperience.desc}
              bullets={firstExperience.bullets}
              meta={firstExperience.meta}
            />
            {restExperience.length > 0 && (
              <>
                {showAllExperience ? (
                  restExperience.map((entry, i) => (
                    <Entry
                      key={i}
                      role={entry.role}
                      company={entry.company}
                      date={entry.date}
                      location={entry.location}
                      desc={entry.desc}
                      bullets={entry.bullets}
                      meta={entry.meta}
                    />
                  ))
                ) : null}
                <button
                  type="button"
                  onClick={() => setShowAllExperience(!showAllExperience)}
                  className="flex items-center gap-2 text-sm font-medium text-accent hover:underline mt-2"
                  aria-expanded={showAllExperience}
                >
                  {showAllExperience ? (
                    <>Show less</>
                  ) : (
                    <>
                      <span className="text-lg leading-none">⋯</span>
                      View more experience ({restExperience.length})
                    </>
                  )}
                </button>
              </>
            )}
          </Section>

          <Section id="education" title="Education">
            <Entry
              role="Doctor of Philosophy, Global Studies"
              company="Tokyo University of Foreign Studies"
              date="Oct 2024 – Present"
              location="Tokyo, Japan"
              desc={<>Language and Culture Program.<br />Dissertation: A Computational Theory of Lexical Stabilization in World Englishes.</>}
              meta={
                <>
                  Supervisor:{' '}
                  <a href="https://www.tufs.ac.jp/research/researcher/people/english/ariane_macalinga_borlongan.html" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">Dr. Ariane Macalinga Borlongan</a>
                </>
              }
            />
            <Entry
              role="Master of Arts, Applied Linguistics"
              company="University of Birmingham"
              date="Dec 2020 – Jul 2023"
              location="Birmingham, United Kingdom"
              desc={<>Student Representative 2021/2022.<br />Dissertation: A cross-cultural corpus analysis of honorifics in spoken and written text corpora of American, British, Philippine, and Singapore Englishes.</>}
              meta={
                <>
                  Supervisor:{' '}
                  <a href="https://www.birmingham.ac.uk/staff/profiles/elal/adriano-lorraine" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">Prof. Lorraine Adriano</a>
                </>
              }
            />
            <Entry
              role="Bachelor of Science, Computer Science"
              company="University of the Philippines"
              date="Aug 2015 – Jan 2020"
              location="Manila, Philippines"
              desc="Thesis: SmartRetail: A bilingual retail chatbot using support vector machine."
              meta={
                <>
                  Supervisor:{' '}
                  <a href="https://scholar.google.com/citations?user=FDIZgt0AAAAJ&hl=en" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">Dr. Geoffrey A. Solano</a>
                </>
              }
            />
            <p className="text-sm text-gray-600 dark:text-neutral-400 mt-4">ALPS 2021: Advanced Language Processing School, Université Grenoble Alpes, L’Escandille, France (Jan 2021).</p>
          </Section>

          <Section id="research" title="Research & Consulting">
            <Entry
              role="Expert Assessor (AI)"
              company="UKRI Metascience Novelty Indicators Challenge"
              date="March 2026"
              meta={
                <>
                  <a href="https://www.ukri.org/" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">UK Research and Innovation</a>
                  {' · '}
                  <a href="https://www.sussex.ac.uk/business-school/research/spru/" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">University of Sussex SPRU</a>
                  {' · '}
                  <a href="https://www.randeurope.org/" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">RAND Europe</a>
                </>
              }
            />
            <Entry
              role="NLI Consultant"
              company="DOST-ASTI"
              date="Jun 2022 – Dec 2022"
              location="Quezon City, Philippines"
              desc="Advised on semantic parsing, prompt engineering, and machine translation for a natural language querying engine for government use. Technologies: GPT-3, Python."
            />
            <Entry
              role="Research Assistant"
              company="University of the Philippines"
              date="Sep 2020 – Apr 2021"
              location="Manila, Philippines"
              desc="Advised and assisted on NLP code-switching research about COVID-19 misinformation in the Philippines. Technologies: Python, scikit-learn."
            />
          </Section>

          <Section id="projects" title="Projects">
            <a
              href="/projects/kusabi/"
              className="group flex flex-col sm:flex-row gap-5 p-4 rounded border border-gray-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-950 hover:border-accent transition-colors no-underline"
            >
              <img
                src="/projects/kusabi/img/card.webp"
                alt="Kusabi, a small sage-green desk robot with a calm face on its screen"
                width={800}
                height={450}
                loading="lazy"
                className="w-full sm:w-64 shrink-0 rounded object-cover aspect-video"
              />
              <div className="min-w-0">
                <h4 className="font-sans text-base font-semibold m-0 mb-1 text-black dark:text-neutral-200 group-hover:text-accent">
                  Kusabi: a small wedge of calm
                </h4>
                <p className="text-sm text-gray-600 dark:text-neutral-400 m-0 mb-2">Personal project · 2026 · Robotics, AI-assisted design</p>
                <p className="text-[0.95rem] m-0 text-gray-700 dark:text-neutral-300">
                  An AI desk companion with a calm face: it holds conversations, interprets live and doubles as a mini PC. My own design, with the software and AI built by me and the hardware designed with Claude Fable 5.2 as an assistant. Also a small study of where AI-assisted design holds up for a non-specialist, and where it quietly goes wrong.
                </p>
                <span className="inline-block mt-3 text-sm font-medium text-accent group-hover:underline">View project →</span>
              </div>
            </a>
          </Section>

          <Section id="grants" title="Grants and Funding">
            <div className="p-5 rounded border border-gray-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-950">
              <h4 className="font-sans text-base font-semibold m-0 mb-2">UP ISC Research Grant 2027–2028</h4>
              <p className="text-[0.95rem] m-0">
                UP Intelligent Systems Center. Research Project: Design, Development, and Evaluation of a Filipino Conversational Agent for the Self-management of Type 2 Diabetes Mellitus. Co-investigator.
              </p>
            </div>
          </Section>

          <Section id="publications" title="Publications" className="pb-10">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-gray-600 dark:text-neutral-400">Filter by:</span>
              {PUBLICATION_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setPubTagFilter((prev) => (prev.includes(tag) ? prev : [...prev, tag]))}
                  className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${pubTagFilter.includes(tag) ? 'bg-accent text-white' : 'bg-gray-100 dark:bg-charcoal-800 text-gray-700 dark:text-neutral-300 hover:bg-gray-200 dark:hover:bg-charcoal-700'}`}
                >
                  {tag}
                </button>
              ))}
              {pubTagFilter.length > 0 && (
                <>
                  <span className="text-gray-400 dark:text-neutral-500">|</span>
                  {pubTagFilter.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-3 py-1 text-sm text-accent">
                      {tag}
                      <button type="button" onClick={() => setPubTagFilter((prev) => prev.filter((t) => t !== tag))} className="hover:opacity-80" aria-label={`Remove ${tag}`}>×</button>
                    </span>
                  ))}
                  <button type="button" onClick={() => setPubTagFilter([])} className="text-sm font-medium text-gray-600 dark:text-neutral-400 hover:text-accent underline">Clear all</button>
                </>
              )}
            </div>
            <SubsectionTitle>Pending</SubsectionTitle>
            <div className="space-y-3 mb-6">
              {PUBLICATION_CARDS.filter(p => p.category === 'pending' && matchesTagFilter(p)).sort(comparePendingPublications).map((pub, i) => (
                <PublicationCard
                  key={`pending-${i}`}
                  title={pub.title}
                  authors={pub.authors}
                  monthYear={pub.monthYear}
                  venue={pub.venue}
                  citation={pub.citation}
                  pdfUrl={pub.pdfUrl}
                  posterUrl={pub.posterUrl}
                  codeUrl={pub.codeUrl}
                  readMinutes={pub.pdfUrl ? publicationReadingMinutes[publicationPdfKey(pub.pdfUrl)] : undefined}
                  featured={pub.featured}
                  sdgs={pub.sdgs}
                />
              ))}
            </div>
            <SubsectionTitle>Journal Articles</SubsectionTitle>
            <div className="space-y-3 mb-6">
              {PUBLICATION_CARDS.filter(p => p.category === 'journal' && matchesTagFilter(p)).map((pub, i) => (
                <PublicationCard
                  key={`journal-${i}`}
                  title={pub.title}
                  authors={pub.authors}
                  monthYear={pub.monthYear}
                  venue={pub.venue}
                  citation={pub.citation}
                  pdfUrl={pub.pdfUrl}
                  posterUrl={pub.posterUrl}
                  codeUrl={pub.codeUrl}
                  readMinutes={pub.pdfUrl ? publicationReadingMinutes[publicationPdfKey(pub.pdfUrl)] : undefined}
                  featured={pub.featured}
                  sdgs={pub.sdgs}
                />
              ))}
            </div>
            <SubsectionTitle>Conference Proceedings</SubsectionTitle>
            <div className={`space-y-3 ${PUBLICATION_CARDS.some((p) => p.category === 'workshop') ? 'mb-6' : 'mb-10'}`}>
              {PUBLICATION_CARDS.filter(p => p.category === 'conference' && matchesTagFilter(p)).map((pub, i) => (
                <PublicationCard
                  key={`conference-${i}`}
                  title={pub.title}
                  authors={pub.authors}
                  monthYear={pub.monthYear}
                  venue={pub.venue}
                  citation={pub.citation}
                  pdfUrl={pub.pdfUrl}
                  posterUrl={pub.posterUrl}
                  codeUrl={pub.codeUrl}
                  readMinutes={pub.pdfUrl ? publicationReadingMinutes[publicationPdfKey(pub.pdfUrl)] : undefined}
                  featured={pub.featured}
                  sdgs={pub.sdgs}
                />
              ))}
            </div>
            {PUBLICATION_CARDS.some((p) => p.category === 'workshop') && (
              <>
                <SubsectionTitle>Workshop Proceedings</SubsectionTitle>
                <div className="space-y-3 mb-10">
                  {PUBLICATION_CARDS.filter((p) => p.category === 'workshop' && matchesTagFilter(p)).map((pub, i) => (
                    <PublicationCard
                      key={`workshop-${i}`}
                      title={pub.title}
                      authors={pub.authors}
                      monthYear={pub.monthYear}
                      venue={pub.venue}
                      citation={pub.citation}
                      pdfUrl={pub.pdfUrl}
                      posterUrl={pub.posterUrl}
                      codeUrl={pub.codeUrl}
                      readMinutes={pub.pdfUrl ? publicationReadingMinutes[publicationPdfKey(pub.pdfUrl)] : undefined}
                      featured={pub.featured}
                      sdgs={pub.sdgs}
                    />
                  ))}
                </div>
              </>
            )}
            <SubsectionTitle>Conference Presentations</SubsectionTitle>
            <ul className="pl-5 space-y-1.5 text-sm">
              {CONFERENCE_PRESENTATIONS.map((item, i) => (
                <li key={i}>
                  {item.prefix}
                  <em>{item.title}</em>
                  {item.suffix}
                  {item.slides && (
                    <>
                      {' '}
                      <a href={item.slides} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">[Slides]</a>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <SubsectionTitle>Preprints</SubsectionTitle>
            <ul className="pl-5 space-y-1.5 text-sm mb-6">
              <li>
                Catapang, J.K. (2026). <em>Governance Design for the Philippines&rsquo; Pax Silica Economic Security Zone: A Constraints-Before-Compensation Framework for AI Infrastructure Host Agreements</em>. Working paper. Graduate School of Global Studies, Tokyo University of Foreign Studies.{' '}
                <a href="https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7186820" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">[SSRN]</a>
              </li>
            </ul>
            <SubsectionTitle>Lectures</SubsectionTitle>
            <ul className="pl-5 space-y-1.5 text-sm">
              {LECTURES.map((lecture, i) => (
                <li key={i}>
                  {lecture.title}. ({lecture.date}). {lecture.venue}.
                  {lecture.slides && (
                    <>
                      {' '}
                      {Array.isArray(lecture.slides) ? (
                        <>
                          <a href={lecture.slides[0]} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">[Slides 1]</a>
                          {' '}
                          <a href={lecture.slides[1]} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">[Slides 2]</a>
                        </>
                      ) : (
                        <a href={lecture.slides} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">[Slides]</a>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
            <SubsectionTitle>Speaking Engagements</SubsectionTitle>
            <ul className="pl-5 space-y-1.5 text-sm">
              <li>Eskwelabs Data Science Sprint Judging. (April 18, 2026). Eskwelabs.</li>
              <li>MARISTory: A Homecoming Odyssey. (January 26, 2024). Marist School Marikina, Philippines.</li>
              <li>ML/AI Unleashed: Exploring Potential and Impact. (July 29, 2023). Amazon Web Services Philippines.</li>
              <li>Eskwelabs Data Science Sprint Judging. (April 13, 2023). Eskwelabs.</li>
              <li>DPSM Science e-Camp 2021. (August 3, 2021). University of the Philippines Manila.</li>
              <li>Eskwelabs Data Science Sprint Judging & Fireside Chat. (July 10, 2021). Eskwelabs.</li>
              <li>Data Talk: Open Citizens Data with NLPinas. (May 15, 2021). Eskwelabs.</li>
              <li>Life of AI 2.0. (March 19, 2021). De La Salle - College of Saint Benilde.</li>
            </ul>
          </Section>

          <Section id="media" title="Media" className="pb-10">
            <div className="grid gap-4 sm:grid-cols-2">
              {MEDIA_ITEMS.map((item) => (
                <MediaCard
                  key={item.url}
                  title={item.title}
                  url={item.url}
                  outlet={item.outlet}
                  domain={item.domain}
                  date={item.date}
                  credit={item.credit}
                />
              ))}
            </div>
          </Section>
        </main>

        <footer className="print:hidden px-8 py-6 border-t border-gray-200 dark:border-charcoal-700 text-sm text-gray-600 dark:text-neutral-400">
          © {new Date().getFullYear()} Jasper Kyle Catapang
        </footer>
      </div>
    </div>
  )
}
