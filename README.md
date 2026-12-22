# jaspercatapang.github.io

Personal site of Jasper Kyle Catapang. **Live:** https://jaspercatapang.github.io

One cloud of points spells a word on every page. The top bar turns the cloud, and links fly into it.
Built with [Vite](https://vitejs.dev/) and [React](https://react.dev/), served by GitHub Pages from `docs/`.

## Everyday use

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # writes docs/, one real HTML file per page
```

Commit `docs/` together with the source. GitHub Pages is set to branch `main`, folder `/docs`.

## Where things are

| To change | Edit |
| --- | --- |
| Papers and talks | `src/content/publications.json` |
| The six featured papers (demo pages) | `src/content/featured.json` |
| Jobs on the CV page | `src/content/experience.json` |
| Notes | add a Markdown file to `posts/` |
| Everything else on the pages (bio, education, grants, skills, press, Kusabi) | `src/Site.jsx`, in `render()` |
| Home, Safety, Language, and Hello text | `this.views` at the top of `src/Site.jsx` |
| The CV file | `public/Catapang_CV.pdf` |
| Colors and type | `src/site.css` |

## Adding a paper or talk

Add an entry to `src/content/publications.json` in the position you want it listed:

```json
{
  "title": "Paper Title",
  "slug": "paper-title",
  "type": "Published",
  "year": "2027",
  "authors": "Catapang, J.K.",
  "venue": "Conference 2027, City, Country",
  "topics": ["LLMs"],
  "word": "title",
  "citation": "Full APA citation",
  "plain": "Two to five sentences in plain words.",
  "links": [{ "label": "PDF", "url": "/publications/file.pdf" }]
}
```

- `type` is `Published`, `Forthcoming`, or `Talk`. The totals on the research page count themselves.
- For `Forthcoming`, set `year` to `Forthcoming` and add `"status": "Submitted"`, `"Accepted"`, or `"In press"`.
- `word` is what the cloud spells. Keep it to about nine letters.
- `slug` is the page address, `/research/<slug>/`. Do not change it after publishing.
- With no `plain`, a paper shows "TBA" and a talk shows only its title, date, and venue.
- `"underReview": true` keeps the page out of search engines and the sitemap. This repository is public, so do not store
  a summary here before you are ready for people to read it.

Style: American English, series commas, no em dashes.

## Adding a note

Create `posts/my-note.md` (see the existing one for the format). It gets a page at `/notes/my-note/`, a place in the
list, and an RSS entry. The note "Where bilingual speakers can switch" has its own hand-made layout in `src/Site.jsx`,
so edits to its Markdown file change only the list and the feed.

## Older pages

- `/projects/kusabi/original.html` is the first Kusabi page, with all the clips. It is kept but not linked or indexed.
- `legacy/` holds the previous one-page site. It is not built.
