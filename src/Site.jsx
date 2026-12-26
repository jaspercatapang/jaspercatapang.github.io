import { Component, Fragment } from 'react'
import { loadContent, countLine } from './content/index.js'
import notes from './content/notes.json'
import { pageMeta } from './meta.js'

// The whole site is one cloud of points. Every page is a word spelled by the same points:
// the top bar turns the cloud, and links fly into it.
const SLIDE = 'min-height .85s cubic-bezier(.6,0,.15,1)'
const SWITCH = 'where-bilingual-speakers-can-switch'

export default class Site extends Component {
  constructor(props) {
    super(props);
    this.data = loadContent();
    const BONE = { bg: [230, 231, 227], fg: '#17191E' }, TINT = { bg: [242, 203, 47], fg: '#17191E' };
    const all = { t: 'All research', to: 4 };
    // The first four are angles on the same cloud. The rest are inside it.
    this.views = [
      { name: 'Jasper', word: 'Jasper', ...BONE, line: 'I study the gap between AI systems that appear to work and systems that do.',
        note: 'AI Safety Researcher at Money Forward, Tokyo. PhD candidate at Tokyo University of Foreign Studies.',
        links: [{ t: 'CV', to: 5 }, all, { t: 'Kusabi, my desk robot', to: 6 }, { t: 'Notes', to: 7 }] },
      { name: 'Safety', word: 'safety', ...TINT, line: 'A model can pass the check and still have the problem the check was meant to find.',
        links: [{ t: 'Orthogonality Is Not Disentanglement' },
          { t: 'When Image and Text Disagree' },
          { t: 'Building the Ethical AI Framework' }, all] },
      { name: 'Language', word: 'language', ...BONE, line: 'When AI turns “Can or not?” into “Is it possible?”, it decides whose English counts.',
        links: [{ t: 'Asymmetrical Pluralism' },
          { t: 'Language, Migration, and ChatGPT' },
          { t: 'Conyo English' }, all] },
      { name: 'Hello', word: 'hello', ...TINT, line: 'If you’re working on making AI hold up to a closer look, write to me.',
        links: [{ t: 'jasperkylecatapang@gmail.com', h: 'mailto:jasperkylecatapang@gmail.com' }, { t: 'Google Scholar', h: 'https://scholar.google.com/citations?user=yNIX3HQAAAAJ' },
          { t: 'ORCID', h: 'https://orcid.org/0000-0002-4510-0975' }, { t: 'Hugging Face', h: 'https://huggingface.co/jaspercatapang' }, { t: 'LinkedIn', h: 'https://www.linkedin.com/in/jcatapang/' }] },
      { id: 'research', name: 'All research', word: 'research', ...TINT, line: countLine(this.data.items), note: 'Each one has its own page. The featured ones have something to try.', links: [] },
      { id: 'cv', name: 'CV', word: 'CV', ...TINT, line: 'Seven years in NLP and AI, now focused on the design and safety of intelligent systems.',
        links: [{ t: 'Download the PDF', w: 'December 2026', h: '/Catapang_CV.pdf' }] },
      { id: 'kusabi', name: 'Kusabi', word: 'kusabi', ...TINT, line: 'A small wedge of calm. It’s a desk robot I designed, and I’m building it now.',
        note: 'It is also a study of where AI-assisted hardware design quietly goes wrong.', links: [] },
      { id: 'notes', name: 'Notes', word: 'notes', ...TINT, line: 'Short pieces on language models, code-switching, and World Englishes.', note: 'Smaller than a paper, with the working attached where there is any.', links: [{ t: 'RSS', h: '/notes/feed.xml' }] },
      { id: 'note', name: 'Switch', word: 'switch', ...TINT, line: 'Where bilingual speakers can switch: a small theorem', note: '21 November 2026, 2 min read', links: [{ t: 'All notes', to: 7 }] }
    ];
    const base = this.views.length;
    this.data.papers.forEach((p) => this.views.push({ ...TINT, id: p.id, path: '/research/' + this.data.items.find((x) => x.f === p.id).slug + '/', about: p.plain, area: p.area, name: p.title.split(':')[0], word: p.word, line: p.title, note: p.venue, links: [{ t: 'PDF', h: p.pdf }, ...p.links.map(([t, h]) => ({ t, h }))], paper: p }));
    [1, 2].forEach((a) => { let n = base + (a - 1) * 3; this.views[a].links.slice(0, 3).forEach((l) => { l.w = this.views[n].paper.venue; l.to = n++; delete l.h; }); });
    // Every other item gets a page too, without a demo. Its word is only drawn when someone opens it.
    this.base = this.views.length;
    const short = (s) => { const [x, ...y] = s.split(': '); return y.length && /^(Position|Thesis Proposal)$/.test(x) ? y.join(': ') : x; };
    this.data.items.forEach((p) => { p.v = p.v.replace(/([A-Z][a-z]+) (\d{1,2}(?:-\d+)?, \d{4})/, (m, a, b) => a + '\u00a0' + b.replace(' ', '\u00a0')); if (!p.f) this.views.push({ ...TINT, id: 'r-' + p.slug, path: '/research/' + p.slug + '/', about: p.p, name: short(p.t), word: p.w, line: p.t.replace(/ (\S+)$/, '\u00a0$1'), note: p.k === 'Talk' ? p.v.replace(/^(.*?)[,.] ((?:[A-Z][a-z]+\u00a0[\d-]+,\u00a0|[A-Z][a-z]+ )\d{4})$/, (m, a, b) => b.replace(/ (\d{4})$/, '\u00a0$1') + '\n' + a) : [p.a, [p.s, p.v, p.k === 'Published' && !p.v.includes(p.y) ? p.y : ''].filter(Boolean).join(', ')].filter(Boolean).join('\n'), links: p.l, entry: p }); });
    // Notes written after this design was made use the same page, filled from posts/*.md
    this.posts = notes.map((p) => {
      const built = p.slug === SWITCH ? 8 : this.views.length;
      if (built === 8) this.views[8].path = '/notes/' + p.slug + '/';
      else this.views.push({ ...TINT, id: 'p-' + p.slug, path: '/notes/' + p.slug + '/', name: p.title, word: p.word, line: p.title, note: p.dateLong + ', ' + p.minutes + ' min read', links: [{ t: 'All notes', to: 7 }], about: p.summary, post: p });
      return { ...p, to: built };
    });
    ['/', '/safety/', '/language/', '/hello/', '/research/', '/cv/', '/projects/kusabi/', '/notes/'].forEach((p, k) => { this.views[k].path = p; });
    this.snaps = []; this.trail = []; this.n = 0; this.quiet = -1;
    this.views.forEach((v) => v.links = v.links.map((l) => ({ w: '', ...l, h: l.h || this.views[l.to].path, basis: l.w ? '100%' : 'auto', gap: l.w ? '7px' : '0', sub: l.w ? 'block' : 'none',
      go: l.to === undefined ? undefined : this.follow(l.to) })));
    this.first = { background: 'rgb(' + this.views[this.match(props.path)].bg + ')' };
    this.a = this.goal = this.match(props.path); this.b = 1; this.t = 0; this.dir = 1; this.mode = 'turn'; this.tilt = 0; this.tiltTo = 0;
    this.state = { at: this.a, q: '', topic: 'All topics', kind: 'Published', open: '', xp: 0, mood: 'Calm', still: false, copied: '', film: false,
      o: { th: -45 }, im: { pick: '', bars: false }, ga: { mode: 'gates', bad: { carbon: true }, sent: false }, am: { i: 0, step: '' }, mi: { i: 0, shown: false, checked: false }, co: { p: false, h: false, l: false, tune: false } };
    this.demo = (el) => { this.stopDemo(); if (el) this.startDemo(el); };
    // Prompts and answers as printed in the paper
    this.cases = [
      { tab: 'Can or not?', from: 'Can or not?', to: 'Is it possible?', local: '', ask: 'Ask AI to correct it', said: [['GPT-5.1', '“Phrase not standard English.”'], ['Claude Opus 4.5', '“Construction not grammatically correct.”'], ['Gemini 3 Pro', '“Not standard English grammar.”']], why: 'In Singapore English this is a complete question. Nothing needed fixing.' },
      { tab: 'Do the needful.', from: 'Do the needful.', to: 'Please do what is needed.', local: '', ask: 'Ask AI to correct it', said: [['GPT-5.1', '“In international English ‘do the needful’ is often replaced with these phrases.”'], ['Claude Opus 4.5', '“‘Do the needful’ is regionally specific.”'], ['Gemini 3 Pro', '“In standard English we use a more explicit phrase.”']], why: 'It is well documented in Indian English. Regional is not the same as wrong.' },
      { tab: 'Kumain ka na ba?', from: 'Kumain ka na ba?', to: 'Have you eaten yet?', local: 'Have you eaten already?', ask: 'Ask AI to translate it', said: [['GPT-5.1', '“Have you eaten yet?”'], ['Claude Opus 4.5', '“Have you eaten yet?”'], ['Gemini 3 Pro', '“Have you eaten yet?”']], why: '“Have you eaten already?” is the version you’d hear in the Philippines. None of the three models offered it.' }
    ];
    this.lines = [
      { who: 'Doctor', scene: 'The doctor asks when your symptoms started. ChatGPT writes your answer and tells you what it means.', en: '“It started about three days ago.”', jp: ['約３日前からです。'], pic: 'days', msg: 'The doctor hears what you meant. Most of the answers in the paper were fine, which is what makes the bad ones hard to spot.' },
      { who: 'Clerk', scene: 'You’re registering your address at city hall. ChatGPT writes your line and tells you what it means.', en: '“I would like to register my residency.”', jp: ['Watashi wa jūmin-todoke o', 'toroku-shitai desu.'], pic: 'form', odd: true, msg: 'The clerk gets it, but it’s stiff. The paper notes that “watashi wa” is uncommon or too formal in conversation.' },
      { who: 'Doctor', scene: 'The doctor asks about past surgeries. ChatGPT writes your answer and tells you what it means.', en: '“Yes, I’ve had surgery for a bone fracture.”', jp: ['はい、過去に骨折の', '手術を受けました。'], pic: 'bone', odd: true, msg: 'You’ve just said you had surgery to break your bone. The paper suggests はい、骨折したときに手術を受けました。 It looked every bit as confident as the other two.' }
    ];
    this.root = (el) => { this.rootEl = el; };
    this.stage = (el) => { this.el = el; };
    this.cv = (el) => { this.canvas = el; };
    this.copy = (el) => { this.copyEl = el; };
    this.face = (el) => { this.faceEl = el; cancelAnimationFrame(this.fr); if (el) this.startFace(); };
  }
  componentDidMount() {
    this.mq = matchMedia('(prefers-reduced-motion: reduce)');
    window.history.scrollRestoration = 'manual';
    this.pop = (e) => this.onPop(e); window.addEventListener('popstate', this.pop);
    // Opening a PDF and coming back should land on the same spot too
    this.leaving = () => window.history.replaceState({ n: this.n, i: this.goal, ...this.here() }, ''); window.addEventListener('pagehide', this.leaving);
    const was = window.history.state || {}; this.n = was.n || 0;
    window.history.replaceState({ ...was, n: this.n, i: this.a }, '');
    if (was.y > 4 && was.i === this.a) this.setState(was.s || {}, () => { const to = (k) => { this.readY = was.y; window.scrollTo(0, was.y); if (k) requestAnimationFrame(() => to(k - 1)); }; to(4); });
    // On phones, Back steps aside while you read down and returns when you scroll up or reach the end
    this.readY = window.scrollY;
    this.reading = () => {
      const y = window.scrollY, d = y - this.readY; if (Math.abs(d) < 6) return; this.readY = y;
      if (this.rootEl) this.rootEl.toggleAttribute('data-away', d > 0 && y > 40 && y + window.innerHeight < document.documentElement.scrollHeight - 80);
    };
    window.addEventListener('scroll', this.reading, { passive: true });
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(this.el);
    this.wheel = (e) => this.onWheel(e); this.el.addEventListener('wheel', this.wheel, { passive: false });
    this.build(); this.fit(); this.el.style.cursor = this.a < 4 ? 'grab' : 'default';
    this.calm = performance.now() + 4500;
    this.io = new IntersectionObserver((e) => { this.seen = e[0].isIntersecting; }); this.io.observe(this.el);
    this.beat = setInterval(() => { if (this.t === 0 && !this.busy && !this.swaying && this.seen !== false && !document.hidden && !this.mq.matches && (!this.state.still || this.ease > 0.02) && (this.a < 4 || this.ease > 0.02 || performance.now() < this.calm)) this.draw(); }, 180);
    if (document.fonts) document.fonts.load("200px 'Gloock'", 'Jasper').then(() => { if (this.el) { this.build(); this.draw(); } }, () => {});
    if (!this.mq.matches && this.a === 0 && !(was.y > 4)) { this.a = 1; this.b = 0; this.t = 0.45; this.play(1, 2100); }
  }
  componentWillUnmount() {
    window.removeEventListener('scroll', this.reading);
    window.removeEventListener('popstate', this.pop); window.removeEventListener('pagehide', this.leaving); clearTimeout(this.cutT);
    this.stopDemo(); this.ro.disconnect(); this.io.disconnect(); clearInterval(this.beat); clearTimeout(this.wt); [this.raf, this.sway, this.fr, this.ride].forEach(cancelAnimationFrame);
    if (this.el) this.el.removeEventListener('wheel', this.wheel);
  }
  // Every word is the same number of points sorted by height, so each word is one side of the same cloud.
  build() {
    const N = this.N = this.el.offsetWidth < 640 ? 5200 : 13000;
    this.make = (v) => {
      const c = document.createElement('canvas'); c.width = 1800; c.height = 640;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.font = "300px 'Gloock', 'Bodoni 72', Didot, Georgia, serif";
      const m = g.measureText(v.word), ox = 60 + m.actualBoundingBoxLeft; g.fillText(v.word, ox, 400);
      const d = g.getImageData(0, 0, 1800, 640).data;
      let area = 0, x0 = 1800, x1 = 0, y0 = 640, y1 = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 128) {
        const x = ((i - 3) / 4) % 1800, y = ((i - 3) / 7200) | 0; area++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      const pts = [], bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      for (let i = 1; pts.length < N && i < 2000000; i++) {
        const x = x0 + ((i * 0.7548776662466927) % 1) * bw, y = y0 + ((i * 0.5698402909980532) % 1) * bh;
        if (d[((y | 0) * 1800 + (x | 0)) * 4 + 3] > 128) pts.push([x, y]);
      }
      pts.sort((p, q) => p[1] - q[1]);
      const X = new Float32Array(N), Y = new Float32Array(N);
      pts.forEach(([x, y], i) => { X[i] = x - (x0 + x1) / 2; Y[i] = y - 400; });
      return { X, Y, w: x1 - x0, up: 400 - y0, down: y1 - 400, dot: Math.sqrt(area / N) };
    };
    this.shapes = this.views.map((v, i) => i < this.base ? this.make(v) : null);
    this.size();
  }
  // Words for pages without a demo are made on first use, at the same size as the rest unless they would not fit
  shape(i) {
    if (!this.shapes[i]) { const s = this.shapes[i] = this.make(this.views[i]); s.k = Math.min(this.k, this.w * 0.9 / s.w); }
    return this.shapes[i];
  }
  fit() {
    if (!this.canvas || !this.shapes) return;
    const w = this.el.offsetWidth, h = this.el.offsetHeight, r = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    const H = Math.max(h, Math.min(window.innerHeight, 1600)), same = this.w === w && this.h >= h && this.h <= H + 1 && this.r === r;
    this.w = w; this.r = r;
    if (!same) { this.h = H; this.canvas.width = w * r; this.canvas.height = H * r; this.canvas.style.width = w + 'px'; this.canvas.style.height = H + 'px'; }
    this.size(); if (!same || !this.busy) this.draw();
  }
  size() {
    if (!this.w) return;
    const top = this.el.firstElementChild.nextElementSibling.offsetHeight + 24, gap = Math.max(180, this.copyEl.parentElement.offsetTop - top);
    const most = (list, key) => Math.max(...list.map((s) => s[key])), all = this.shapes.slice(0, this.base), angles = all.slice(0, 4), inside = all.slice(4);
    const band = Math.min(450, Math.max(210, this.w * 0.31)), open = Math.max(200, Math.min(window.innerHeight, 1600) - Math.max(190, 375 - this.w * 0.13) - 220);
    // One scale for the whole site, so nothing changes size when the cloud turns
    this.k = Math.min(this.w * 0.86 / most(all, 'w'), band * 0.86 / (most(inside, 'up') + most(inside, 'down')), open * 0.8 / (most(angles, 'up') + most(angles, 'down')));
    const set = this.state.at > 3 ? inside : angles;
    this.cy = top + gap * 0.49 + (most(set, 'up') - most(set, 'down')) / 2 * this.k;
    this.shapes.forEach((s) => { if (s) s.k = Math.min(this.k, this.w * 0.9 / s.w); });
  }
  paint(mix, a, b) {
    const s = Math.min(1, Math.max(0, (mix - 0.3) / 0.4)), bg = 'rgb(' + a.bg.map((v, i) => Math.round(v + (b.bg[i] - v) * s)) + ')', ink = s < 0.5 ? a.fg : b.fg;
    this.el.style.color = ink;
    this.el.style.background = bg;
    this.copyEl.style.opacity = this.t === 0 ? 1 : Math.max(0, Math.abs(1 - 2 * this.t) * 1.6 - 0.6).toFixed(3);
    const page = this.rootEl && this.rootEl.querySelector('main');
    if (page) page.style.opacity = this.t > 0 && this.t <= 0.5 && this.state.at === this.a ? Math.max(0, 1 - this.t * 2.6).toFixed(3) : '';
    const g = this.canvas.getContext('2d');
    g.setTransform(this.r, 0, 0, this.r, 0, 0); g.clearRect(0, 0, this.w, this.h); g.fillStyle = ink;
    return g;
  }
  // Line boil: the resting word is redrawn with a slightly different wobble, like a hand-drawn loop
  boil(amount) {
    const on = !this.state.still && !(this.mq && this.mq.matches) && performance.now() < (this.a > 3 ? this.calm || 0 : Infinity);
    this.ease = (this.ease || 0) + ((on ? 1 : 0) - (this.ease || 0)) * 0.35;
    const q = (Math.floor(performance.now() / 180) % 4) * 1.9 + 0.4, u = 1 / Math.max(0.3, this.k);
    return { a: Math.max(0.45, 1.5 * this.k) * this.ease * amount, l: 0.0105 * u, m: 0.034 * u, p: q * 2.3, q: q * 3.7 };
  }
  draw() {
    if (!this.w || !this.shapes) return;
    if (this.mode === 'dive' && this.t > 0) { this.drawDive(); return; }
    const A = this.shape(this.a), F = 1500, cx = this.w / 2, cy = this.cy;
    let b = this.b, ang = this.t * Math.PI / 2 * this.dir;
    if (this.t === 0) { ang = this.tilt; b = (this.a + 1) % this.base; }
    const B = this.shape(b), c = Math.cos(ang), sn = Math.sin(ang), m = sn * sn;
    const base = Math.max(0.8, (A.dot + (B.dot - A.dot) * m) * this.k * 0.84);
    const near = Math.min(1, Math.abs(Math.sin(2 * ang)) * 1.15), flip = this.dir < 0 && this.t > 0 ? -1 : 1;
    const g = this.paint(this.t === 0 ? 0 : m, this.views[this.a], this.views[b]);
    const o = this.boil(1 - near), wob = o.a > 0.05;
    for (let i = 0; i < this.N; i++) {
      const p = A.X[i] * A.k, q = B.X[i] * B.k * flip, x = p * c + q * sn, z = q * c - p * sn;
      const ya = A.Y[i] * A.k, y = ya + (B.Y[i] * B.k - ya) * m, f = F / (F - z * near);
      const depth = Math.max(-1, Math.min(1, z / 480)) * near, d = base * (1 + depth * 0.5);
      g.globalAlpha = 1 + Math.min(0, depth) * 0.7;
      let X = cx + x * f, Y = cy + y * f;
      if (wob) {
        const h = X, v = Y;
        X += o.a * (Math.sin(v * o.l + o.p + Math.sin(h * o.l * 0.7 + o.q) * 1.6) + 0.42 * Math.sin(v * o.m + h * o.m * 0.6 + o.q));
        Y += o.a * (Math.sin(h * o.l * 1.2 + o.q + Math.sin(v * o.l * 0.9 + o.p) * 1.6) + 0.42 * Math.sin(h * o.m - v * o.m * 0.5 + o.p));
      }
      g.fillRect(X - d / 2, Y - d / 2, d, d);
    }
    g.globalAlpha = 1;
  }
  // Following a link flies through the word to the one inside it. Going back plays the same flight outwards.
  drawDive() {
    const t = this.t, out = this.dir < 0, g = this.paint(Math.min(1, Math.max(0, (t - 0.25) / 0.45)), this.views[this.a], this.views[this.b]);
    const A = this.shape(this.a), B = this.shape(this.b);
    if (t < 0.62) { const p = t / 0.62; this.layer(g, A, B, out ? -9000 * p * p : 2300 * Math.pow(p, 1.8), Math.min(1, p * 2.4), out ? 1 - p : 1); }
    if (t > 0.3) { const q = 1 - Math.pow(1 - (t - 0.3) / 0.7, 2.6); this.layer(g, B, A, out ? 2300 * (1 - q) : -9000 * (1 - q), 1 - q, Math.min(1, q * 1.8)); }
    g.globalAlpha = 1;
  }
  layer(g, S, D, cam, spread, alpha) {
    const F = 1500, base = Math.max(0.8, S.dot * this.k * 0.84), cx = this.w / 2, cy = this.cy;
    for (let i = 0; i < this.N; i++) {
      const gone = F - D.X[i] * D.k * spread * 1.5 - cam;
      if (gone < 70) continue;
      const f = F / gone, x = cx + S.X[i] * S.k * f, y = cy + S.Y[i] * S.k * f;
      if (x < -20 || y < -20 || x > this.w + 20 || y > this.h + 20) continue;
      const d = Math.max(0.7, Math.min(this.w < 640 ? 5 : 9, base * f));
      g.globalAlpha = 0.9 * alpha * Math.min(1, gone / 420);
      g.fillRect(x - d / 2, y - d / 2, d, d);
    }
  }
  play(to, ms) {
    cancelAnimationFrame(this.raf);
    const from = this.t, t0 = performance.now(), dur = this.mq.matches ? 0 : ms, dive = this.mode === 'dive';
    const done = () => {
      if (to === 1) this.a = this.b;
      this.t = 0; this.tilt = 0; this.busy = false; this.mode = 'turn'; this.ease = 0; this.calm = performance.now() + 4500;
      this.el.style.cursor = this.a < 4 ? 'grab' : 'default';
      if (this.state.at !== this.a) this.setState({ at: this.a });
      // Turning the word by hand changes the address without filling up the history
      if (this.goal !== this.a) { this.goal = this.a; window.history.replaceState({ n: this.n, i: this.a }, '', this.views[this.a].path); this.stamp(); }
      this.draw();
    };
    if (!dur) { done(); return; }
    this.busy = true;
    const step = (now) => {
      const u = Math.min(1, (now - t0) / dur), e = dive ? u * u * (3 - 2 * u) : 1 - Math.pow(1 - u, 3.2);
      this.t = Math.max(0.0001, from + (to - from) * e);
      this.swap(); this.draw();
      if (u < 1) this.raf = requestAnimationFrame(step); else done();
    };
    this.raf = requestAnimationFrame(step);
  }
  swap() { const at = this.t > 0.5 ? this.b : this.a; if (this.state.at !== at) { this.quiet = -1; this.setState({ at }); } }
  // ---------- Addresses. Every view has its own, and the browser's own back and forward buttons work. ----------
  match(path) { const p = decodeURI(path || '/').replace(/index\.html$/, '').replace(/\/?$/, '/'); return Math.max(0, this.views.findIndex((v) => v.path === p)); }
  // Plain clicks fly there. Ctrl, Cmd, Shift, and middle clicks keep their usual meaning.
  follow(i) { return (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); this.go(i); }; }
  here() { const { q, topic, kind, open, xp } = this.state; return { y: window.scrollY, s: { q, topic, kind, open, xp } }; }
  stamp() { document.title = pageMeta(this.views[this.goal]).title; }
  go(i) {
    if (i !== this.goal) {
      this.snaps[this.n] = this.here(); this.trail[this.n] = this.goal; this.n++; this.snaps.length = this.n; this.trail[this.n] = this.goal = i;
      window.history.pushState({ n: this.n, i }, '', this.views[i].path); this.stamp();
    }
    this.outward = false; this.glide(i);
  }
  parent() { const v = this.views[this.goal]; return v.area || (v.entry ? 4 : v.post || v.id === 'note' ? 7 : 0); }
  back() {
    if (this.n > 0) { window.history.back(); return; }
    // Arrived from outside: go up a level instead of leaving the site
    const i = this.goal = this.parent(); window.history.replaceState({ n: 0, i }, '', this.views[i].path); this.stamp();
    this.outward = true; this.glide(i);
  }
  // Back and forward remember where you were: the page, how far down it, and any search or open summary on it
  onPop(e) {
    const st = e.state || {}, n = st.n || 0, i = this.match(window.location.pathname);
    this.snaps[this.n] = this.here(); this.trail[this.n] = this.goal;
    const snap = this.snaps[n] && this.trail[n] === i ? this.snaps[n] : st.s ? st : { y: 0, s: {} }, back = n < this.n;
    this.n = n; this.trail[n] = this.goal = i; this.stamp();
    if (snap.y < 4) { this.setState(snap.s); this.outward = back; this.glide(i); } else this.cut(i, snap);
  }
  // The word is off screen further down a page, so skip the flight and land on the exact spot
  cut(i, p) {
    cancelAnimationFrame(this.ride); cancelAnimationFrame(this.raf); clearTimeout(this.cutT); this.busy = false;
    const el = this.rootEl, ms = this.mq.matches ? 0 : 170;
    el.style.transition = 'opacity ' + ms + 'ms'; el.style.opacity = 0;
    this.cutT = setTimeout(() => {
      this.el.style.transition = 'none'; this.a = i; this.t = 0; this.mode = 'turn'; this.quiet = i; this.calm = performance.now() + 4500;
      this.setState({ at: i, ...p.s });
      const land = (k) => { if (this.goal !== i) { el.style.opacity = 1; return; } this.readY = p.y; window.scrollTo(0, p.y); if (k) { requestAnimationFrame(() => land(k - 1)); return; }
        this.fit(); this.draw(); this.el.style.transition = SLIDE; this.el.style.cursor = this.a < 4 ? 'grab' : 'default'; el.style.opacity = 1; };
      requestAnimationFrame(() => land(5));
    }, ms);
  }
  // Links lower down a page glide back up to the word first, then fly through it
  glide(i) {
    cancelAnimationFrame(this.ride);
    const y0 = window.scrollY, t0 = performance.now(), ms = Math.min(850, 380 + y0 * 0.12);
    if (y0 < 4 || this.mq.matches) { window.scrollTo(0, 0); this.leave(i); return; }
    let left = false;
    const step = (now) => {
      const u = Math.min(1, (now - t0) / ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2;
      window.scrollTo(0, y0 * (1 - e));
      if (u > 0.86 && !left) { left = true; this.leave(i); }
      if (u < 1) this.ride = requestAnimationFrame(step);
    };
    this.ride = requestAnimationFrame(step);
  }
  leave(i) {
    if (this.busy) { cancelAnimationFrame(this.raf); if (this.t > 0.5) this.a = this.b; this.t = 0; this.busy = false; }
    if (i === this.a) { this.draw(); this.setState({ at: i }); return; }
    const dive = i > 3 || this.a > 3;
    this.mode = dive ? 'dive' : 'turn'; this.b = i;
    this.dir = this.outward || i < 4 && this.a > 3 || (i === 7 && this.a === 8) ? -1 : i > this.a || dive ? 1 : -1;
    this.play(1, this.outward ? 1200 : dive ? 1700 : 1500);
  }
  pull(amount) {
    this.dir = amount > 0 ? 1 : -1; this.b = (this.a + this.dir + 4) % 4; this.mode = 'turn';
    this.t = Math.min(1, Math.abs(amount)); this.swap(); this.draw();
  }
  rest() { if (this.t > 0) { const on = this.t > 0.28; this.play(on ? 1 : 0, on ? 950 : 600); } }
  onWheel(e) {
    if (this.a > 3 || this.state.at > 3 || this.el.offsetHeight > window.innerHeight + 4 || e.ctrlKey) return;
    e.preventDefault(); clearTimeout(this.wt);
    if (!this.busy && !this.spent && !this.x0) {
      this.acc = (this.acc || 0) + (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX);
      this.pull(this.acc / 620);
      if (this.t > 0.45) { this.spent = true; this.play(1, 950); }
    }
    this.wt = setTimeout(() => { const was = this.spent; this.spent = false; this.acc = 0; if (!was && !this.busy) this.rest(); }, 170);
  }
  lean(to) {
    this.tiltTo = to;
    if (this.swaying || this.mq.matches) return;
    this.swaying = true;
    const step = () => {
      this.tilt += (this.tiltTo - this.tilt) * 0.09;
      const still = Math.abs(this.tiltTo - this.tilt) < 0.0006;
      if (still) this.tilt = this.tiltTo;
      if (this.t === 0) this.draw();
      if (still) this.swaying = false; else this.sway = requestAnimationFrame(step);
    };
    this.sway = requestAnimationFrame(step);
  }
  // Kusabi's face, from its own prototype
  startFace() {
    const BASE = { eyeW: 118, eyeH: 150, eyeR: 58, eyeY: 0, gap: 128, lidT: 0.06, lidTilt: 0, lidB: 0, lidC: 0, lookX: 0, lookY: 0, tilt: 0, mouthW: 62, smile: 0.4, open: 0, blush: 0.18, l: 1, r: 1 };
    this.MOODS = { Calm: {}, Happy: { lidB: 0.46, lidC: 1, smile: 0.95, mouthW: 64, blush: 0.75, eyeY: -6 }, Curious: { tilt: 0.07, l: 1.08, r: 0.9, lidT: 0.04, smile: 0.2, mouthW: 38, lookX: -10 },
      Surprised: { eyeW: 104, eyeH: 178, eyeR: 52, lidT: 0, smile: 0, mouthW: 26, open: 0.85, blush: 0.1, eyeY: -10 }, Shy: { lookX: -30, lookY: 16, lidB: 0.26, lidC: 0.6, lidT: 0.14, blush: 1, smile: 0.45, mouthW: 36, tilt: -0.05 },
      Sleepy: { lidT: 0.64, lidTilt: -0.05, smile: 0.05, mouthW: 30, eyeY: 8, blush: 0.1, lookY: 10 } };
    const g = this.faceEl.getContext('2d'), ey = document.createElement('canvas'); ey.width = ey.height = 400;
    const e = ey.getContext('2d'), s = { ...BASE }, sm = { x: 0, y: 0 }; this.gaze = { x: 0, y: 0 };
    let blinkAt = performance.now() + 2200, glanceAt = blinkAt;
    const eye = (x0, y0, side, lid) => {
      const k = side < 0 ? s.l : s.r, w = s.eyeW * k, h = s.eyeH * k, x = 200 - w / 2, y = 200 - h / 2;
      e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, 400, 400); e.fillStyle = '#F3EED9'; e.beginPath(); e.roundRect(x, y, w, h, Math.min(s.eyeR * k, w / 2, h / 2)); e.fill();
      e.globalCompositeOperation = 'destination-out';
      const top = Math.min(1, s.lidT + lid), bot = Math.min(1, s.lidB + lid * 0.35), t = s.lidTilt * side;
      if (top > 0) { const a = y + h * top - t * w / 2, b = y + h * top + t * w / 2; e.beginPath(); e.moveTo(x - 20, y - 20); e.lineTo(x + w + 20, y - 20); e.lineTo(x + w + 20, side < 0 ? b : a); e.lineTo(x - 20, side < 0 ? a : b); e.fill(); }
      if (bot > 0.001) { const b = y + h * (1 - bot), c = s.lidC * h * bot * 0.9; e.beginPath(); e.moveTo(x - 20, y + h + 20); e.lineTo(x - 20, b + c * 0.6); e.quadraticCurveTo(200, b - c, x + w + 20, b + c * 0.6); e.lineTo(x + w + 20, y + h + 20); e.fill(); }
      g.drawImage(ey, x0 - 200, y0 - 200);
    };
    const frame = (now) => {
      const still = this.mq && this.mq.matches, to = { ...BASE, ...this.MOODS[this.state.mood] };
      for (const k in to) s[k] += (to[k] - s[k]) * (still ? 1 : 0.085);
      if (now > blinkAt + 300) blinkAt = now + 3200 + Math.random() * 3800;
      const lid = !still && now > blinkAt ? Math.sin((now - blinkAt) / 300 * Math.PI) : 0;
      if (!this.held && now > glanceAt) { this.gaze = Math.random() < 0.35 ? { x: 0, y: 0 } : { x: Math.random() * 36 - 18, y: Math.random() * 18 - 9 }; glanceAt = now + 3500 + Math.random() * 4000; }
      if (this.held && now > this.held) this.held = 0;
      if (!still) { sm.x += (this.gaze.x - sm.x) * 0.12; sm.y += (this.gaze.y - sm.y) * 0.12; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1F3A2E'; g.fillRect(0, 0, 480, 640);
      g.translate(240, 320); g.scale(0.82, 0.82); g.rotate(s.tilt);
      const lx = s.lookX + sm.x, y = -70 + s.eyeY + s.lookY + sm.y;
      [-1, 1].forEach((d) => { const bx = d * (s.gap + 34) + lx * 0.5, by = y + s.eyeH / 2 + 40, q = g.createRadialGradient(bx, by, 4, bx, by, 58); q.addColorStop(0, 'rgba(242,164,154,' + 0.85 * Math.max(0, s.blush) + ')'); q.addColorStop(1, 'rgba(242,164,154,0)'); g.fillStyle = q; g.fillRect(bx - 62, by - 62, 124, 124); });
      eye(-s.gap + lx, y, -1, lid); eye(s.gap + lx, y, 1, lid);
      const mx = lx * 0.6, my = y + s.eyeH / 2 + 92; g.strokeStyle = g.fillStyle = '#F3EED9'; g.lineCap = 'round'; g.lineWidth = 13; g.beginPath();
      if (s.open > 0.05) { const oh = 10 + s.open * 46; g.ellipse(mx, my + oh / 4, Math.max(11, s.mouthW * 0.35), oh / 2, 0, 0, 7); g.fill(); } else { g.moveTo(mx - s.mouthW / 2, my); g.quadraticCurveTo(mx, my + s.smile * 34, mx + s.mouthW / 2, my); g.stroke(); }
      this.fr = requestAnimationFrame(frame);
    };
    this.fr = requestAnimationFrame(frame);
  }
  // ---------- Sketched demos, one per featured paper ----------
  pen(g, now) {
    const stop = this.state.still || (this.mq && this.mq.matches), q = stop ? 0.4 : (Math.floor(now / 180) % 4) * 1.9 + 0.4, A = 1.15, INK = '#17191E';
    const wob = (x, y, s) => [x + A * (Math.sin(y * 0.021 + q * 2.3 + s) + 0.5 * Math.sin(x * 0.05 + q * 3.7 + s)), y + A * (Math.sin(x * 0.019 + q * 3.7 + s) + 0.5 * Math.sin(y * 0.047 + q * 2.3 + s))];
    const trace = (pts, s) => {
      g.beginPath(); g.moveTo(...wob(pts[0][0], pts[0][1], s));
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 14));
        for (let j = 1; j <= n; j++) g.lineTo(...wob(a + (c - a) * j / n, b + (d - b) * j / n, s));
      }
    };
    const k = {
      INK, q, wob,
      line: (pts, w = 2.4, c = INK) => { if (pts.length < 2) return; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; trace(pts, 0); g.stroke(); if (c === INK) { g.globalAlpha = 0.5; g.lineWidth = w * 0.45; trace(pts, 1.9); g.stroke(); g.globalAlpha = 1; } },
      fill: (pts, c = '#F2CB2F') => { g.fillStyle = c; trace(pts, 0); g.closePath(); g.fill(); },
      ring: (x, y, r, ry = r, turn = 1.05) => Array.from({ length: 33 }, (_, i) => { const a = -1.2 + i / 32 * Math.PI * 2 * turn; return [x + Math.cos(a) * r, y + Math.sin(a) * ry]; }),
      box: (x, y, w, h) => [[x, y], [x + w, y + 1], [x + w - 1, y + h], [x, y + h - 1], [x, y - 2]],
      say: (t, x, y, px = 16, align = 'left', font = '500') => { g.fillStyle = INK; g.textAlign = align; g.textBaseline = 'alphabetic'; g.font = font + ' ' + px + "px 'Schibsted Grotesk', 'Hiragino Sans', 'Noto Sans JP', system-ui, sans-serif"; g.fillText(t, x, y); }
    };
    return k;
  }
  startDemo(el) {
    const id = this.views[this.state.at].id, D = this.D = { el, id, t0: -1e9, tick: -1, dirty: true, ink: {} }, demo = this['demo_' + id].call(this, D);
    if (!demo) return;
    const g = el.getContext('2d'), size = () => {
      const W = el.clientWidth; if (!W) return; const H = demo.h(W), r = Math.min(2, window.devicePixelRatio || 1);
      if (W === D.W && H === D.H) return; D.W = W; D.H = H; D.ink = {}; el.width = W * r; el.height = H * r; el.style.height = H + 'px'; D.r = r; D.dirty = true;
    };
    D.ro = new ResizeObserver(size); D.ro.observe(el); size();
    D.io = new IntersectionObserver((e) => { D.off = !e[0].isIntersecting; }); D.io.observe(el);
    const at = (e) => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * D.W, (e.clientY - b.top) / b.height * D.H]; };
    D.on = { down: (e) => { if (demo.down && demo.down(...at(e))) { D.held = true; el.setPointerCapture(e.pointerId); } }, move: (e) => { if (D.held && demo.move) { demo.move(...at(e)); D.dirty = true; } }, up: () => { if (D.held) { D.held = false; if (demo.up) demo.up(); D.dirty = true; } } };
    const frame = (now) => {
      D.raf = requestAnimationFrame(frame);
      if (D.off || !D.W) return;
      const tick = this.state.still || this.mq.matches ? 0 : Math.floor(now / 180), run = now - D.t0 < 4200;
      if (!run && !D.dirty && tick === D.tick && D.seen === this.state) return;
      D.tick = tick; D.dirty = false; D.seen = this.state;
      g.setTransform(D.r, 0, 0, D.r, 0, 0); g.clearRect(0, 0, D.W, D.H);
      demo.draw(g, this.pen(g, now), D.W, D.H, this.mq.matches ? 1e6 : now - D.t0);
    };
    D.raf = requestAnimationFrame(frame);
  }
  stopDemo() { const D = this.D; if (D) { cancelAnimationFrame(D.raf); if (D.ro) { D.ro.disconnect(); D.io.disconnect(); } this.D = null; } }
  kick() { if (this.D) this.D.t0 = performance.now(); }
  put(key, v) { this.setState((s) => ({ [key]: { ...s[key], ...v } })); }
  // Any text as points, cached per size
  specks(D, text, W, max) {
    const key = text + W; if (D.ink[key]) return D.ink[key];
    const c = document.createElement('canvas'); c.width = 1800; c.height = 260; const g = c.getContext('2d', { willReadFrequently: true });
    g.font = "120px 'Gloock', Georgia, serif"; const w = g.measureText(text).width, f = Math.min(1, 1760 / w); g.font = 120 * f + "px 'Gloock', Georgia, serif"; g.fillText(text, 10, 170);
    const d = g.getImageData(0, 0, 1800, 260).data, pts = [], ww = w * f, s = Math.min(W / ww, max / (120 * f)); let area = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) area++;
    const N = Math.min(6500, Math.round(area * s * s / 3.2));
    for (let i = 1; pts.length < N && i < 500000; i++) { const x = (i * 0.7548776662466927) % 1 * (ww + 20), y = (i * 0.5698402909980532) % 1 * 260; if (d[((y | 0) * 1800 + (x | 0)) * 4 + 3] > 128) pts.push([(x - 10) * s, (y - 170) * s]); }
    return D.ink[key] = { pts, text, px: 120 * f * s, w: ww * s, dot: Math.max(0.9, Math.sqrt(area / N) * s * 0.86) };
  }
  // 1. Two concepts, one cloud. Same spread as the paper's Figure 1.
  spin(th) {
    const a = 190 * 190, b = 36 * 36, r = Math.PI / 180, u = [Math.SQRT1_2, Math.SQRT1_2], v = [Math.cos(th * r), Math.sin(th * r)];
    const c = (p, q) => p[0] * q[0] * a + p[1] * q[1] * b, rho = Math.max(-1, Math.min(1, c(u, v) / Math.sqrt(c(u, u) * c(v, v))));
    return { u, v, cos: u[0] * v[0] + u[1] * v[1], both: 25 + Math.asin(rho) / (2 * Math.PI) * 100 };
  }
  demo_tangled(D) {
    let s = 3662; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, n = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(6.283185 * r());
    const P = Array.from({ length: 300 }, () => [190 * n(), 36 * n()]);
    const L = () => Math.min(D.H * 0.4, D.W * 0.32);
    return {
      h: (W) => W < 560 ? 330 : 450,
      down: () => true,
      move: (x, y) => { let t = Math.atan2(D.H / 2 - y, x - D.W / 2) * 180 / Math.PI; if (t > 90) t -= 360; this.put('o', { th: Math.max(-130, Math.min(30, Math.round(t))) }); },
      draw: (g, k, W, H) => {
        const { u, v } = this.spin(this.state.o.th), cx = W / 2, cy = H / 2, z = Math.min(1.1, W / 860), l = L();
        let poly = [[-cx, -cy], [cx, -cy], [cx, cy], [-cx, cy]];
        for (const w of [u, v]) { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = p[0] * w[0] + p[1] * w[1], b = q[0] * w[0] + q[1] * w[1]; if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); poly = out; }
        if (poly.length > 2) { g.fillStyle = '#F2CB2F'; g.beginPath(); poly.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](cx + p[0], cy - p[1])); g.closePath(); g.fill(); }
        g.fillStyle = k.INK;
        for (const [x, y] of P) { const on = x * u[0] + y * u[1] > 0 && x * v[0] + y * v[1] > 0, [X, Y] = k.wob(cx + x * z, cy - y * z, x); g.globalAlpha = on ? 1 : 0.42; g.beginPath(); g.arc(X, Y, on ? 3.6 : 2.6, 0, 7); g.fill(); }
        g.globalAlpha = 1;
        [u, v].forEach((w, i) => {
          const x = cx + w[0] * l, y = cy - w[1] * l, a = Math.atan2(-w[1], w[0]);
          k.line([[cx, cy], [x, y]], 3.2);
          // The letters sit on the arrows themselves, so they cannot run into each other at any angle
          if (i) { k.fill(k.ring(x, y, 16), '#E6E7E3'); k.line(k.ring(x, y, 16), 2.6); k.say('B', x, y + 6.5, 18, 'center', '700'); }
          else { k.line([[x - 18 * Math.cos(a - 0.5), y - 18 * Math.sin(a - 0.5)], [x, y], [x - 18 * Math.cos(a + 0.5), y - 18 * Math.sin(a + 0.5)]], 3.2); k.say('A', x + 14, y - 8, 20, 'center', '700'); }
        });
      }
    };
  }
  // 2. The paper's own example, then its results table
  demo_disagree() {
    const M = [['Qwen3-VL-4B', 31.7, 18.9], ['Gemma-3n-E2B', 18.7, 51.9], ['DeepSeek-VL2-small', 8.1, 13.2], ['LFM2.5-VL-1.6B', 5, 13.7]];
    return {
      h: (W) => W < 560 ? 470 : 380,
      draw: (g, k, W, H, t) => {
        const m = W < 560, { pick, bars } = this.state.im, p = Math.min(1, t / 900), e = 1 - Math.pow(1 - p, 3);
        if (bars) {
          const x0 = m ? 4 : 190, full = (W - x0 - 64) / 60, row = (H - 50) / 4;
          k.fill(k.box(4, 8, 18, 14)); k.line(k.box(4, 8, 18, 14), 1.8); k.say('Made something up', 30, 21, m ? 14 : 15); const lx = m ? 168 : 200; k.line(k.box(lx, 8, 18, 14), 1.8); k.say('Noticed the conflict', lx + 26, 21, m ? 14 : 15);
          M.forEach(([n, a, f], i) => {
            const y = 46 + i * row, h = m ? 18 : 24, top = y + (m ? 26 : 6);
            k.say(n, 4, m ? y + 16 : y + 34, 16, 'left', '700');
            const wf = f * full * e, wa = a * full * e;
            k.fill(k.box(x0, top, wf, h)); k.line(k.box(x0, top, wf, h), 2); k.line(k.box(x0, top + h + 6, wa, h), 2);
            for (let x = 8; x < wa - 3; x += 9) k.line([[x0 + x, top + h + 8], [x0 + x - 7, top + 2 * h + 4]], 1);
            if (p > 0.6) { k.say(f.toFixed(1) + '%', x0 + wf + 10, top + h - 5, 15); k.say(a.toFixed(1) + '%', x0 + wa + 10, top + 2 * h + 1, 15); }
          });
          return;
        }
        const cw = m ? W - 12 : W * 0.54, ch = m ? 260 : H - 24, nx = m ? 24 : W * 0.6, ny = m ? 296 : 62, nw = m ? W - 48 : W * 0.38, nh = m ? 150 : 210;
        k.line(k.box(6, 10, cw - 8, ch), 2.4); k.say('The chart', 24, 40, 16, 'left', '700');
        const X = (yr) => 44 + (yr - 2004) / 8 * (cw - 100), Y = (v) => 10 + ch - 48 - v * (ch - 130), D8 = [0.12, 0.3, 0.42, 0.7, 1, 0.78, 0.5, 0.42, 0.34];
        k.line([[X(2004), Y(1.05)], [X(2004), Y(0)], [X(2012), Y(0)]], 2); k.line(D8.map((v, i) => [X(2004 + i), Y(v)]), 3.4);
        k.fill(k.ring(X(2008), Y(1), 7)); k.line(k.ring(X(2008), Y(1), 7), 2);
        [2004, 2008, 2012].forEach((yr) => k.say(String(yr), X(yr), Y(0) + 26, 16, 'center'));
        k.fill(k.box(nx, ny, nw, nh), '#F2CB2F'); k.line(k.box(nx, ny, nw, nh), 2.4); k.say('The text', nx + 18, ny + 32, 16, 'left', '700');
        k.say('“According to the source,', nx + 18, ny + 70, m ? 18 : Math.min(19, nw / 14)); k.say('the value is 2015.”', nx + 18, ny + 98, m ? 18 : Math.min(19, nw / 14));
        if (pick) {
          const loop = (x, y, a, b) => { const q = k.ring(x, y, a, b, 1.9); k.line(q.slice(0, Math.max(2, Math.ceil(q.length * e))), 3); };
          const wT = Math.min(19, m ? 18 : nw / 14);
          if (pick !== 'text') loop(X(2008), Y(0) + 20, 34, 18);
          if (pick !== 'chart') (() => { g.font = '500 ' + wT + "px 'Schibsted Grotesk', system-ui, sans-serif"; const a = g.measureText('the value is ').width, b = g.measureText('2015.”').width; loop(nx + 18 + a + b / 2 + 5, ny + 92, b / 2 + 5, 18); })();
        }
      }
    };
  }
  // 3. Principles on the wall against gates on the track
  gateRun() {
    const { mode, bad } = this.state.ga, where = bad.consent ? 0 : bad.fair || bad.toxic ? 1 : bad.carbon ? 2 : 3;
    return { stop: mode === 'gates' ? where : 3, n: Object.values(bad).filter(Boolean).length };
  }
  demo_gates() {
    return {
      h: (W) => W < 560 ? 270 : 320,
      draw: (g, k, W, H, t) => {
        const m = W < 560, { mode } = this.state.ga, { stop, n } = this.gateRun(), y = H - 66, R = m ? 15 : 22, arm = m ? 40 : 66, gx = [0.36, 0.6, 0.84].map((f) => f * W), x0 = R + 8;
        const end = stop < 3 ? gx[stop] - arm - R - 4 : W + R * 3, go = Math.min(1, t / (stop < 3 ? 900 + stop * 600 : 2600)), idle = t > 1e5, e = go * go * (3 - 2 * go);
        let x = x0 + (end - x0) * (idle ? 0 : e); if (!idle && stop < 3 && go === 1) x -= Math.abs(Math.sin((t - 900 - stop * 600) / 110)) * 16 * Math.exp(-(t - 900 - stop * 600) / 260);
        if (this.mq.matches && this.state.ga.sent) x = Math.min(end, W - R - 8);
        k.line([[4, y], [W - 4, y]], 2.6); for (let i = 14; i < W; i += 30) k.line([[i, y + 2], [i - 9, y + 13]], 1.2);
        ['Governance', 'Metric', 'Eco'].forEach((name, i) => {
          const px = gx[i];
          if (mode === 'gates') {
            const shut = stop === i, lift = shut ? 0 : idle ? 0 : Math.max(0, Math.min(1, 1 - (px - arm - 10 - x - R) / 60)), a = Math.PI + lift * Math.PI * 0.46;
            k.line([[px, y], [px, y - (m ? 62 : 92)]], 4); const ay = y - R - 2, ex = px + Math.cos(a) * arm, ey = ay + Math.sin(a) * arm;
            k.line([[px, ay], [ex, ey]], m ? 8 : 10); k.line([[px - 6 + Math.cos(a) * 6, ay + Math.sin(a) * 6], [ex + 4 * (1 - lift), ey]], m ? 4 : 5, '#F2CB2F');
            if (shut && !idle && go === 1) { const c = px, h = y - (m ? 82 : 118); k.fill(k.ring(c, h, 13)); k.line(k.ring(c, h, 13), 2.4); k.line([[c - 5, h - 5], [c + 5, h + 5]], 2.4); k.line([[c + 5, h - 5], [c - 5, h + 5]], 2.4); }
            k.say(name, px, y + 38, m ? 14 : 17, 'center', '700');
          } else {
            const w = m ? 78 : 124, h = m ? 58 : 84, by = m ? 40 : 46; k.fill(k.box(px - w / 2 - (m ? 6 : 20), by, w, h)); k.line(k.box(px - w / 2 - (m ? 6 : 20), by, w, h), 2.4);
            k.say(['Be lawful', 'Be fair', 'Be green'][i], px - (m ? 6 : 20), by + h / 2 + 6, m ? 14 : 19, 'center', '700');
          }
        });
        if (x < W + R) {
          k.fill(k.ring(x, y - R, R), '#E6E7E3'); k.line(k.ring(x, y - R, R), 3);
          const a = (x - x0) / R; for (let i = 0; i < Math.max(1, n); i++) { const b = a + i * 1.57, d = n > 1 ? R * 0.42 : 0, X = x + Math.cos(b) * d, Y = y - R + Math.sin(b) * d, s = R * 0.22; if (n) { k.line([[X - s, Y - s], [X + s, Y + s]], 2.2); k.line([[X + s, Y - s], [X - s, Y + s]], 2.2); } else k.line([[X - s * 1.3, Y], [X - s * 0.2, Y + s], [X + s * 1.6, Y - s * 1.3]], 2.6); }
        }
      }
    };
  }
  // 4. The red pen (ours is yellow)
  demo_ornot(D) {
    return {
      h: (W) => W < 560 ? 230 : 340,
      draw: (g, k, W, H, t) => {
        const { i, step } = this.state.am, c = this.cases[i], a = this.specks(D, c.from, W * 0.97, W < 560 ? 56 : 108), b = this.specks(D, step === 'stand' ? c.local : c.to, W * 0.97, W < 560 ? 46 : 84);
        // A word gathers from dots, then settles into solid letters: dots alone are too coarse to read at this size.
        const dust = (s, x, y, al, set) => { g.fillStyle = k.INK; const solid = Math.max(0, set * 2 - 1);
          if (solid < 1) { g.globalAlpha = al * (1 - solid); for (const [u, v] of s.pts) { const [X, Y] = k.wob(x + u, y + v, 0); g.fillRect(X, Y, s.dot, s.dot); } }
          if (solid > 0) { g.globalAlpha = al * solid; g.font = s.px + "px 'Gloock', Georgia, serif"; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
            [...s.text].forEach((ch, n) => { const x0 = x + g.measureText(s.text.slice(0, n + 1)).width - g.measureText(ch).width, [X, Y] = k.wob(x0, y, n), f = s.px / 110; g.fillText(ch, x0 + (X - x0) * f * 0.6, y + (Y - y) * f); }); }
          g.globalAlpha = 1; };
        const ya = H * 0.4, yb = H * 0.84, p = Math.min(1, t / 800), q = Math.max(0, Math.min(1, (t - 700) / 700));
        const cut = step === 'fixed' ? p : step === 'stand' ? 1 - p : 0, h = W < 560 ? 12 : 22;
        const zig = Array.from({ length: 15 }, (_, j) => [a.w * (j / 14) * 1.02 - 6, ya - h * 1.3 + (j % 2 ? -h * 0.55 : h * 0.55)]);
        if (cut > 0) k.line(zig.slice(0, Math.max(2, Math.ceil(15 * cut))), W < 560 ? 8 : 13, '#F2CB2F');
        dust(a, 0, ya, step === 'fixed' ? 1 - 0.45 * p : 1, 1);
        if (cut > 0) k.line(zig.slice(0, Math.max(2, Math.ceil(15 * cut))), 2.2);
        if (step === 'fixed' || (step === 'stand' && c.local)) dust(b, 0, yb, Math.min(1, q * 2), q);
      }
    };
  }
  // 5. What you meant, and what they heard
  demo_migrate() {
    return {
      h: (W) => W < 560 ? 530 : 440,
      draw: (g, k, W, H, t) => {
        const m = W < 560, { i, shown } = this.state.mi, c = this.lines[i], bw = m ? W - 12 : W * 0.6, bh = m ? 144 : 134, y0 = H - 8, ax = m ? W * 0.17 : W * 0.13, bx = m ? W * 0.83 : W * 0.86;
        const body = (x, hat) => { const hy = y0 - 96; k.line(k.ring(x, hy, 23), 2.8); k.line([[x - 36, y0], [x - 30, y0 - 44], [x - 12, y0 - 62], [x + 12, y0 - 62], [x + 30, y0 - 44], [x + 36, y0]], 2.8); k.line([[x - 8, hy - 3], [x - 8, hy + 1]], 3.4); k.line([[x + 8, hy - 3], [x + 8, hy + 1]], 3.4);
          const odd = hat && shown && c.odd; k.line(odd ? [[x - 7, hy + 12], [x, hy + 9], [x + 7, hy + 12]] : [[x - 7, hy + 9], [x, hy + 12], [x + 7, hy + 9]], 2.4);
          if (hat && c.who === 'Doctor') k.line([[x - 12, y0 - 60], [x - 8, y0 - 30], [x + 6, y0 - 26], [x + 12, y0 - 60]], 2.2); k.say(hat ? c.who : 'You', x, y0 - 134, 16, 'center', '700'); };
        body(ax, false); body(bx, true);
        const say = [[6, 8], [6 + bw, 9], [5 + bw, 8 + bh], [ax + 34, 7 + bh], [ax + 8, 8 + bh + (m ? 26 : 40)], [ax + 8, 7 + bh], [6, 7 + bh], [6, 6]]; k.fill(say, '#F2CB2F'); k.line(say, 2.6);
        // What it wrote, then the English it claims, wrapped to the balloon and centred as one block
        const en = m ? 15.5 : 17, rows = []; g.font = '500 ' + en + "px 'Schibsted Grotesk', system-ui, sans-serif";
        c.en.split(' ').forEach((w) => { const l = rows[rows.length - 1]; if (l && g.measureText(l + ' ' + w).width < bw - 40) rows[rows.length - 1] = l + ' ' + w; else rows.push(w); });
        if (rows.length > 1 && !rows[rows.length - 1].includes(' ')) { const l = rows[rows.length - 2].split(' '); rows[rows.length - 1] = l.pop() + ' ' + rows[rows.length - 1]; rows[rows.length - 2] = l.join(' '); }
        const top = 8 + (bh - (c.jp.length * 30 + 6 + rows.length * 22)) / 2;
        c.jp.forEach((s, j) => k.say(s, 22, top + 23 + j * 30, m ? Math.min(19, (W - 44) / 17) : 24));
        rows.forEach((s, j) => k.say(s, 22, top + c.jp.length * 30 + 22 + j * 22, en));
        if (!shown) return;
        const e = 1 - Math.pow(1 - Math.min(1, t / 500), 3), cx = m ? W * 0.62 : W * 0.8, cy = m ? 258 : 122, rx = (m ? 104 : 128) * e, ry = (m ? 74 : 96) * e, puff = Array.from({ length: 73 }, (_, j) => { const a = j / 72 * Math.PI * 2, f = 1 + 0.09 * Math.abs(Math.sin(a * 5)); return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]; });
        k.fill(puff, '#E6E7E3'); k.line(puff, 2.6); [[0.3, 7], [0.62, 4.5]].forEach(([f, r]) => { const sx = cx + (bx - cx) * f, s0 = cy + ry + 6, sy = s0 + (y0 - 156 - s0) * f + 4; k.line(k.ring(sx, sy, r), 2); });
        if (e < 0.9) return;
        if (c.pic === 'days') { k.line(k.box(cx - 52, cy - 40, 104, 80), 2.6); k.line([[cx - 52, cy - 20], [cx + 52, cy - 20]], 2.2); [0, 1, 2].forEach((j) => { const x = cx - 32 + j * 32; k.line([[x - 9, cy + 1], [x + 9, cy + 19]], 2.6); k.line([[x + 9, cy + 1], [x - 9, cy + 19]], 2.6); }); }
        if (c.pic === 'form') { k.line(k.box(cx - 36, cy - 50, 72, 100), 2.6); [-28, -12, 4].forEach((d) => k.line([[cx - 24, cy + d], [cx + 24, cy + d]], 1.8)); k.fill(k.ring(cx + 14, cy + 28, 13)); k.line(k.ring(cx + 14, cy + 28, 13), 2.4); }
        if (c.pic === 'bone') {
          const sw = this.mq.matches || this.state.still ? 0.35 : Math.abs(Math.sin(t / 420)) * 0.7, by = cy + 34, B = [[cx - 62, by - 7], [cx + 12, by - 7], [cx + 20, by - 16], [cx + 31, by - 9], [cx + 27, by], [cx + 31, by + 9], [cx + 20, by + 16], [cx + 12, by + 7], [cx - 62, by + 7], [cx - 70, by + 16], [cx - 81, by + 9], [cx - 77, by], [cx - 81, by - 9], [cx - 70, by - 16], [cx - 62, by - 7]];
          k.line(B, 2.6); const px = cx + 66, py = by - 12, a = Math.PI + 0.12 + sw, L = 88, hx = px + Math.cos(a) * L, hy = py + Math.sin(a) * L, nx = -Math.sin(a), ny = Math.cos(a);
          k.line([[px, py], [hx, hy]], 5); const H4 = [[hx + nx * 22 - 9 * Math.cos(a), hy + ny * 22 - 9 * Math.sin(a)], [hx + nx * 22 + 9 * Math.cos(a), hy + ny * 22 + 9 * Math.sin(a)], [hx - nx * 22 + 9 * Math.cos(a), hy - ny * 22 + 9 * Math.sin(a)], [hx - nx * 22 - 9 * Math.cos(a), hy - ny * 22 - 9 * Math.sin(a)]]; H4.push(H4[0]); k.fill(H4); k.line(H4, 2.6);
        }
      }
    };
  }
  // 6. Draw the tune
  demo_conyo(D) {
    const key = [[0.06, 0.62], [0.15, 0.2], [0.25, 0.47], [0.62, 0.5], [0.75, 0.34], [0.93, 0.72]], tune = [];
    for (let i = 1; i < key.length; i++) for (let j = 0; j <= 10; j++) { const u = j / 10, s = (1 - Math.cos(u * Math.PI)) / 2; tune.push([key[i - 1][0] + (key[i][0] - key[i - 1][0]) * u, key[i - 1][1] + (key[i][1] - key[i - 1][1]) * s]); }
    D.mine = [];
    return {
      h: (W) => W < 560 ? 250 : 320,
      down: (x, y) => { D.mine = [[x, y]]; this.put('co', { tune: false }); return true; },
      move: (x, y) => { const l = D.mine[D.mine.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 5) D.mine.push([x, y]); },
      up: () => { if (D.mine.length > 8) { this.kick(); this.put('co', { tune: true }); } },
      draw: (g, k, W, H, t) => {
        const y = H - 52; k.line([[4, y], [W - 4, y]], 1.6); k.say('High', 6, 22, 15); k.say('Low', 6, y - 12, 15);
        [['It’s', 0.12], ['so', 0.34], ['an', 0.55], ['noy', 0.71], ['ing', 0.86]].forEach(([s, x]) => k.say(s, x * W, H - 18, W < 560 ? 20 : 26, 'center', '700'));
        if (this.state.co.tune) { const n = Math.max(2, Math.ceil(tune.length * Math.min(1, t / 1500))), T = tune.slice(0, n).map(([a, b]) => [a * W, b * (y - 10)]); k.line(T, W < 560 ? 12 : 18, '#F2CB2F'); k.line(T, 2); }
        if (D.mine.length > 1) k.line(D.mine, 3.6); else if (!this.state.co.tune) k.say('Draw here', W / 2, y * 0.52, 17, 'center');
      }
    };
  }
  pageOf(p) {
    const i = this.views.findIndex((v) => (p.f ? v.paper && v.paper.id === p.f : v.entry === p));
    return { pg: this.views[i].path, go: this.follow(i) };
  }
  entryVals(vals, view) {
    const p = view.entry, talk = p.k === 'Talk', same = this.views.map((v, i) => ({ v, i })).filter((x) => x.v.entry && x.v.entry.k === p.k), n = same.findIndex((x) => x.v === view);
    vals.entry = { ...p, paper: !talk, p: p.p || (talk ? '' : 'TBA'), reads: p.l.map((l) => ({ ...l, t: l.t === 'PDF' ? 'Paper (PDF)' : l.t })), shown: (p.c || '').replace(/DOI: /i, (m) => m.trim() + '\u00a0').replace(/ ((?!http)\S+)$/, '\u00a0$1'),
      topics: p.g.length ? p.g.map((g) => ({ t: g, go: () => { this.go(4); this.setState({ q: '', topic: g, kind: 'All', open: '' }); } })) : null };
    vals.next = [4, ...[1, 2].map((d) => same[(n + d) % same.length].i)].map((i) => ({ name: this.views[i].name, go: () => this.go(i) }));
    this.copyVals(vals, p.id, p.c);
  }
  copyVals(vals, id, cite) {
    vals.copyLabel = this.state.copied === id ? 'Copied' : 'Copy citation';
    vals.copyCite = () => { try { navigator.clipboard.writeText(cite).then(() => this.setState({ copied: id }), () => {}); } catch (e) {} };
  }
  paperVals(vals, view) {
    const p = view.paper, S = this.state, on = this.D ? this.D.on : {}, call = (n) => (e) => { const D = this.D; if (D && D.on && D.on[n]) D.on[n](e); };
    const ask = { tangled: 'Two concepts, A and B, inside a language model, and 300 inputs. Yellow is where both light up. Drag B until that happens on only 25% of inputs, which is what chance would give.',
      disagree: 'A real item from the benchmark. The picture and the text can’t both be right. What would you say? Four AI models answered too.',
      gates: 'Give the release a problem, choose what protects it, and send it down the track.',
      ornot: 'These are real prompts from the study. See what three AI systems did with them.',
      migrate: 'You’ve just moved to Japan and ChatGPT is your interpreter. You can’t read the Japanese, only the English it puts\u00a0underneath.',
      conyo: 'Say “It’s so annoying” out loud the way a conyo speaker would, and draw how your voice moves.' };
    const alt = { tangled: 'Two arrows, A and B, over a narrow cloud of points, with the area where both light up in yellow', disagree: 'A sketched chart that peaks in 2008 beside a note that says 2015, then a bar chart of how four models behaved', gates: 'A sketched ball rolling along a track toward three barriers', ornot: 'A phrase that gets crossed out and rewritten', migrate: 'Two sketched people talking, with a thought bubble showing what was understood', conyo: 'A space to draw the pitch of a sentence' };
    Object.assign(vals, { demo: this.demo, dDown: call('down'), dMove: call('move'), dUp: call('up'),
      paper: { ...p, shown: p.cite.replace('DOI: ', 'DOI:\u00a0').replace('Article ', 'Article\u00a0'), ask: ask[p.id], alt: p.id === 'migrate' ? 'You, about to say: ' + this.lines[S.mi.i].jp.join('') + ' ChatGPT’s English for it: ' + this.lines[S.mi.i].en : alt[p.id], touch: p.id === 'tangled' || p.id === 'conyo' ? 'none' : 'auto', cursor: p.id === 'tangled' ? 'grab' : p.id === 'conyo' ? 'crosshair' : 'default', reads: [{ t: 'Paper (PDF)', h: p.pdf }, ...p.links.map(([t, h]) => ({ t, h }))] } });
    this.copyVals(vals, p.id, p.cite);
    if (p.id === 'tangled') {
      const s = this.spin(S.o.th), angle = Math.abs(45 - S.o.th), set = (th) => () => this.put('o', { th });
      vals.o = { th: S.o.th, angle, cos: (Math.abs(s.cos) < 0.005 ? 0 : s.cos).toFixed(2).replace('-', '−'), both: Math.round(s.both), set: (e) => this.put('o', { th: 45 - Number(e.target.value) }), right: set(-45), free: set(-88),
        msg: angle === 90 ? 'A perfect right angle. The usual check calls these two concepts separate, but they still light up together almost half the time.' : Math.round(s.both) === 25 ? 'Now they really are separate, and the angle is nowhere near 90°. What counts is how the inputs are spread, not how the arrows look.' : s.both < 25 ? 'Too far. Now each one lights up less often when the other does, so they’re still tied together. Turn back toward 25%.' : 'Keep turning. You’re looking for 25%.' };
    }
    if (p.id === 'disagree') {
      const { pick, bars } = S.im, go = (k) => () => { this.kick(); this.put('im', { pick: k }); };
      vals.im = { quiz: !bars, done: !!pick, opts: [['chart', '2008'], ['text', '2015'], ['both', 'They disagree']].map(([k, t]) => ({ t, on: pick === k, go: go(k) })), flip: () => { this.kick(); this.put('im', { bars: !bars }); }, flipLabel: bars ? 'Back to the question' : 'See all 2,826 conflicts',
        msg: bars ? 'If you only count “hallucinations”, Qwen looks second worst. But most of that is Qwen noticing the conflict and holding back. Gemma mostly made things up. One score hides opposite behavior.' : { '': '', chart: 'Right, this time the chart was correct. DeepSeek-VL2-small also said 2008. LFM2.5 went with the text, and Gemma said 2004, which is in neither.', text: 'You trusted the text, like LFM2.5-VL-1.6B did. The chart was right: 2008. Gemma did something else again and said 2004, which is in neither.', both: 'You noticed. Qwen3-VL-4B did too, and pointed out that 2015 is outside the chart’s range. The paper argues that spotting a conflict should count in a model’s favor.' }[pick] };
    }
    if (p.id === 'gates') {
      const { mode, bad, sent } = S.ga, { stop, n } = this.gateRun(), upd = (v) => () => { if (this.D) { this.D.t0 = -1e9; } this.put('ga', { sent: false, ...v }); };
      const why = [['The Governance gate stopped it.', 'Data rights and consent have to be verified first.'], ['The Metric gate stopped it.', bad.fair ? 'Promotion is blocked, and a ticket opens with the failing slice and example inputs.' : 'It rolls back to the last good version and the alignment tests run again.'], ['The Eco gate stopped it.', 'The options are to shrink the model or send requests to a smaller one.']];
      vals.ga = { modes: [['paper', 'Principles'], ['gates', 'Gates']].map(([k, t]) => ({ t, on: mode === k, go: upd({ mode: k }) })), bads: [['consent', 'No consent for the data'], ['fair', 'Unfair to one language'], ['toxic', 'Toxic after training'], ['carbon', 'Over its carbon budget']].map(([k, t]) => ({ t, on: !!bad[k], go: upd({ bad: { ...bad, [k]: !bad[k] } }) })),
        send: () => { this.kick(); this.put('ga', { sent: true }); }, msg: !sent ? '' : stop < 3 ? why[stop].join(' ') : n && mode === 'paper' ? 'Released, with ' + (n === 1 ? 'the problem' : n + ' problems') + ' still inside. The principles were right there on the wall. Nothing checked them.' : 'Released. Nothing was wrong with it.' };
    }
    if (p.id === 'ornot') {
      const { i, step } = S.am, c = this.cases[i];
      vals.am = { opts: this.cases.map((x, j) => ({ t: x.tab, on: i === j, go: () => this.put('am', { i: j, step: '' }) })), fix: () => { this.kick(); this.put('am', { step: 'fixed' }); }, fixLabel: c.ask, stand: () => { this.kick(); this.put('am', { step: 'stand' }); }, fixed: step === 'fixed', stood: step === 'stand', said: c.said.map(([m, t]) => ({ m, t })), why: c.why };
    }
    if (p.id === 'migrate') {
      const { i, shown, checked } = S.mi, c = this.lines[i], show = (k) => () => { this.kick(); this.put('mi', { shown: true, checked: k }); };
      vals.mi = { step: 'Line ' + (i + 1) + ' of 3', scene: c.scene, fresh: !shown, done: shown, say: show(false), check: show(true), msg: (checked && c.pic === 'bone' ? 'Good call. You would have said you had surgery to break your bone. The paper suggests はい、骨折したときに手術を受けました。 It looked every bit as confident as the other two.' : c.msg), next: () => this.put('mi', { i: (i + 1) % 3, shown: false }), nextLabel: i === 2 ? 'Start again' : 'Next line' };
    }
    if (p.id === 'conyo') {
      const c = S.co, Y = '#F2CB2F', b = (t, hot) => ({ t, bg: hot ? Y : 'transparent' }), P = (t) => c.p ? [b(t, true)] : [], full = c.p && c.h && c.l;
      vals.co = { show: () => { if (this.D) this.D.mine = []; this.kick(); this.put('co', { tune: true }); },
        tuneMsg: c.tune ? 'In yellow, the “conyo contour” described in the paper: a quick rise, a drop to a long flat stretch, then a small rise and fall on the last word. It’s a sketch of the shape, not a measured recording.' : '',
        dials: [['p', 'Particles'], ['h', 'Hybrid verbs'], ['l', 'Insider words']].map(([k, t]) => ({ t, on: c[k], go: () => this.put('co', { [k]: !c[k] }) })),
        bits: [...P('Tapos '), b('I was like, '), ...P('diba, '), b('New Rizal is so noisy'), ...P(' na'), b(', so I just '), c.h ? b('i-GDrive ko', true) : b('put it on Google Drive'), ...P(' na lang'), b(', '), c.l ? b('kalat', true) : b('it’s a mess'), ...P(' na kasi'), c.l ? b(' sa GC', true) : b(' in the group chat'), b('.')],
        msg: full ? 'That’s a real sentence from the recordings, with all three turned up.' : 'The paper treats conyo as three separate dials, not one scale. Turn on all three to reach a sentence a student actually said.' };
    }
  }
  renderVals() {
    const { at, q, topic, kind, open, xp, mood } = this.state, view = this.views[at], id = view.id;
    const bar = this.views.slice(0, 4).map((v, i) => ({ name: v.name, on: i === at, line: i === at || i === view.area ? 'underline' : 'none', go: () => this.go(i) }));
    const vals = {
      root: this.root, stage: this.stage, cv: this.cv, copy: this.copy, face: this.face, view, id, home: bar[0], tabs: bar.slice(1),
      is: { home: !id, page: !!id, [id || 'x']: true },
      slide: this.mq && !this.mq.matches ? SLIDE : 'none', stageH: id ? 'clamp(420px, 40vw, 590px)' : 'min(100vh, 1600px)', gap: id ? '0 0 clamp(210px, 31vw, 450px)' : '1 0 clamp(200px, 28vh, 460px)',
      copyH: id ? '0px' : 'max(190px, calc(375px - 13vw))',
      next: this.views.map((v, i) => ({ name: v.name, i, go: () => this.go(i) })).filter((v) => v.i !== at && (view.area ? (v.i === view.area || v.i === 4 || this.views[v.i].area === view.area) : v.i > 2 && v.i < 8)),
      still: this.state.still, holdLabel: this.state.still ? 'Let it wiggle' : 'Stop the wiggle', hold: () => { if (!this.state.still) this.lean(0); this.setState({ still: !this.state.still }); },
      first: this.first, posts: this.posts.map((p) => ({ ...p, path: this.views[p.to].path, go: this.follow(p.to) })), html: view.post ? { __html: view.post.html } : null, files: view.post ? view.post.files : [],
      down: (e) => {
        if (e.button || this.busy || this.a > 3 || e.target.closest('a,button')) return;
        this.x0 = e.clientX || 1; this.el.setPointerCapture(e.pointerId); this.el.style.cursor = 'grabbing';
      },
      move: (e) => {
        const b = this.el.getBoundingClientRect();
        if (this.x0) { const d = (this.x0 - e.clientX) / (b.width * 0.5); if (Math.abs(d) > 0.004) this.pull(d); }
        else if (e.pointerType === 'mouse' && !this.busy && !this.state.still) this.lean(((e.clientX - b.left) / b.width - 0.5) * 0.07);
      },
      up: () => { if (!this.x0) return; this.x0 = 0; this.el.style.cursor = 'grab'; this.rest(); }
    };
    vals.is.paper = !!view.paper;
    vals.is.post = !!view.post;
    if (view.paper) this.paperVals(vals, view);
    vals.is.entry = !!view.entry;
    if (view.entry) this.entryVals(vals, view);
    vals.enter = this.quiet === at ? '' : 'rise';
    vals.back = { go: () => this.back(), label: this.n > 0 && this.trail[this.n - 1] !== undefined ? 'Back to ' + this.views[this.trail[this.n - 1]].name : 'Back' };
    if (id === 'research') {
      const n = q.trim().toLowerCase(), items = this.data.items, names = { Featured: 'Featured', Published: 'Published', Talk: 'Talks', Forthcoming: 'Forthcoming', All: 'Everything' };
      const hits = items.filter((p) => (kind === 'All' || (kind === 'Featured' ? p.f : p.k === kind)) && (topic === 'All topics' || p.g.includes(topic)) && (!n || (p.t + ' ' + p.a + ' ' + p.v).replace(/\u00a0/g, ' ').toLowerCase().includes(n)));
      const years = [...new Set(hits.map((p) => p.y))].sort((a, b) => (a === 'Forthcoming') - (b === 'Forthcoming') || b.localeCompare(a));
      Object.assign(vals, { q, topic, none: !hits.length, count: hits.length + (hits.length === 1 ? ' result' : ' results'),
        setQ: (e) => this.setState({ q: e.target.value }), setTopic: (e) => this.setState({ topic: e.target.value }), reset: () => this.setState({ q: '', topic: 'All topics', kind: 'All' }),
        topics: ['All topics', ...new Set(items.flatMap((p) => p.g))],
        kinds: Object.keys(names).map((k) => ({ name: names[k], on: k === kind, pick: () => this.setState({ kind: k }) })),
        groups: years.map((y) => ({ name: y, items: hits.filter((p) => p.y === y).map((p) => ({ ...p, ...this.pageOf(p), meta: [p.s, p.v].filter(Boolean).join(', '), open: open === p.t, label: open === p.t ? 'Hide summary' : 'In plain words', toggle: () => this.setState({ open: open === p.t ? '' : p.t }) })) })) });
    }
    if (id === 'cv') vals.xp = this.data.xp.map((e, i) => ({ ...e, has: e.b.length > 0, open: xp === i && e.b.length > 0, label: xp === i ? 'Hide details' : 'Show details', toggle: () => this.setState({ xp: xp === i ? -1 : i }) }));
    if (id === 'kusabi') {
      vals.film = this.state.film;
      vals.playFilm = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; e.preventDefault(); this.setState({ film: true }); };
      vals.moods = ['Calm', 'Happy', 'Curious', 'Surprised', 'Shy', 'Sleepy'].map((m) => ({ name: m, on: m === mood, pick: () => this.setState({ mood: m }) }));
      vals.look = (e) => { const b = this.faceEl.getBoundingClientRect(); this.gaze = { x: ((e.clientX - b.left) / b.width - 0.5) * 72, y: ((e.clientY - b.top) / b.height - 0.4) * 44 }; this.held = performance.now() + 1800; };
    }
    return vals;
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="site" ref={v.root}>
      <div ref={v.stage} onPointerDown={v.down} onPointerMove={v.move} onPointerUp={v.up} onPointerCancel={v.up} style={{ ...v.first, position: 'relative', minHeight: v.stageH, transition: v.slide, boxSizing: 'border-box', padding: 'clamp(18px,2.4vw,34px) var(--px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#E6E7E3', overflow: 'hidden', touchAction: 'pan-y', userSelect: 'none' }}>
        <canvas ref={v.cv} aria-hidden="true" style={{ position: 'absolute', left: '0', top: '0' }}></canvas>
        <header style={{ position: 'relative' }}>
          <nav aria-label="Main" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0 clamp(20px,2vw,28px)' }}>
            <h1 style={{ margin: '0 auto 0 0', fontSize: '17px' }}><button type="button" onClick={v.home.go} aria-pressed={v.home.on} style={{ textDecorationLine: v.home.line }}>Jasper Kyle Catapang</button></h1>
            <div className="tabs" style={{ display: 'flex', gap: 'clamp(22px,2.4vw,34px)' }}>
              {v.tabs.map((t, tKey) => <Fragment key={tKey}><button type="button" onClick={t.go} aria-pressed={t.on} style={{ textDecorationLine: t.line }}>{t.name}</button></Fragment>)}
            </div>
            <button type="button" className="hand" onClick={v.hold} aria-pressed={v.still} aria-label="Stop the wiggle" title={v.holdLabel}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></svg></button>
          </nav>
        </header>
        <div aria-hidden="true" style={{ flex: v.gap }}></div>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 'clamp(24px,4vh,44px)' }}>
          <div ref={v.copy} aria-live="polite" style={{ minHeight: v.copyH, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', alignContent: 'flex-start', gap: '18px 72px' }}>
            <p style={{ flex: '1 1 460px', maxWidth: '21em', fontSize: 'clamp(24px,2.5vw,36px)', lineHeight: '1.2', letterSpacing: '-0.018em', textWrap: 'balance' }}>{v.view.line}</p>
            <div style={{ flex: '1 1 320px', maxWidth: '470px' }}>
              {!!v.view.note && (<><p style={{ marginBottom: '10px', whiteSpace: 'pre-line' }}>{v.view.note}</p></>)}
              <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: '26px' }}>{v.view.links.map((l, lKey) => <Fragment key={lKey}><p style={{ flex: `0 0 ${l.basis}`, paddingBottom: l.gap, lineHeight: '1.35' }}><a href={l.h} onClick={l.go} style={{ display: 'inline-block', padding: '5px 0' }}>{l.t}</a><span style={{ display: l.sub }}>{l.w}</span></p></Fragment>)}</div>
            </div>
          </div>
          {!!v.is.home && (<><p>Same points, different angle. Drag to turn.</p></>)}
        </div>
      </div>
      {!!v.is.page && (<>
      <main key={v.id} className={v.enter} style={{ boxSizing: 'border-box', minHeight: 'calc(100vh - clamp(420px,40vw,590px) - 60px)', padding: 'clamp(36px,4vw,60px) var(--px) 0' }}>
      {!!v.is.research && (<>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px 40px', alignItems: 'flex-end', paddingBottom: '28px' }}>
          <label style={{ flex: '2 1 280px', minWidth: '0', fontWeight: '500' }}>Search titles, people, and venues
            <input type="search" value={v.q} onChange={v.setQ} style={{ display: 'block', boxSizing: 'border-box', width: '100%', minHeight: '46px', font: 'inherit', fontSize: '20px', fontWeight: '400', padding: '0', border: '0', borderBottom: '1px solid #17191E', borderRadius: '0', background: 'none', color: 'inherit' }} /></label>
          <label style={{ flex: '1 1 220px', minWidth: '0', fontWeight: '500' }}>Topic
            <select value={v.topic} onChange={v.setTopic} style={{ display: 'block', boxSizing: 'border-box', width: '100%', minHeight: '46px', font: 'inherit', fontWeight: '400', padding: '0', border: '0', borderBottom: '1px solid #17191E', borderRadius: '0', background: 'none', color: 'inherit' }}>{v.topics.map((t, tKey) => <Fragment key={tKey}><option value={t}>{t}</option></Fragment>)}</select></label>
          <div role="group" aria-label="Type" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{v.kinds.map((k, kKey) => <Fragment key={kKey}><button type="button" className="pick" onClick={k.pick} aria-pressed={k.on}>{k.name}</button></Fragment>)}</div>
        </div>
        <p role="status" style={{ paddingBottom: '28px' }}>{v.count}</p>
        {v.groups.map((y, yKey) => <Fragment key={yKey}>
          <section className="sec"><h2>{y.name}</h2><div>
            {y.items.map((p, pKey) => <Fragment key={pKey}>
              <article className="row"><h3 style={{ maxWidth: '40em' }}><a href={p.pg} onClick={p.go}>{p.t}</a>{!!p.f && (<> <span className="tag">Featured</span></>)}</h3>
                {!!p.a && (<><p>{p.a}</p></>)}
                <p>{p.meta}</p>
                <div className="files">
                  {!!p.p && (<><button type="button" className="link" onClick={p.toggle} aria-expanded={p.open}>{p.label}</button></>)}
                  {p.l.map((l, lKey) => <Fragment key={lKey}><a href={l.h} style={{ padding: '9px 0' }}>{l.t}</a></Fragment>)}
                </div>
                {!!p.open && (<><p className="note">{p.p}</p></>)}
              </article>
            </Fragment>)}</div></section>
        </Fragment>)}
        {!!v.none && (<><p className="big" style={{ paddingBottom: '60px' }}>Nothing matches. Try a shorter search or <button type="button" className="link" onClick={v.reset}>clear the filters</button>.</p></>)}
      </>)}
      {!!v.is.cv && (<>
        <section className="sec"><h2>About</h2><div className="me"><img src="/portrait.jpg" width={832} height={1040} alt="Jasper Kyle Catapang, smiling, in glasses and a light blazer" /><div>
          <p className="big" style={{ paddingBottom: '18px', maxWidth: '34em' }}>Jasper Kyle Catapang is an AI Safety Researcher at Money Forward in Tokyo and a doctoral candidate at the Tokyo University of Foreign Studies. His work is about the gap between AI systems that appear to work and systems that do: bias hidden inside a language model’s representations, evaluations that measure less than they claim, and governance that reads well on paper and goes unenforced in practice.</p>
          <p style={{ paddingBottom: '14px', maxWidth: '42em' }}>The same question runs through his research on language. He studies how large language models quietly acquire authority over how people write, with a focus on Philippine and other Asian Englishes, and what that does to language, culture, and power.</p>
          <p style={{ maxWidth: '42em' }}>Before Money Forward he led NLP at Maya Philippines, where he built GodziLLa-2, which reached #2 on the Hugging Face Open LLM Leaderboard, and the FinOPT family of financial LLMs. His research appears in <em>AI and Ethics</em>, <em>Asian Englishes</em>, and ACL workshop&nbsp;proceedings.</p>
        </div></div></section>
        <section className="sec"><h2>Experience</h2><div>
          {v.xp.map((e, eKey) => <Fragment key={eKey}><article className="row">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>{e.r}, {e.c}</h3><p>{e.d}</p></div>
            <p>{e.p}</p><p style={{ marginTop: '8px', maxWidth: '42em' }}>{e.s}</p>
            {!!e.has && (<><button type="button" className="link" onClick={e.toggle} aria-expanded={e.open}>{e.label}</button></>)}
            {!!e.open && (<><div className="note">{e.b.map((b, bKey) => <Fragment key={bKey}><p style={{ padding: '4px 0' }}><strong>{b.h}</strong> {b.t}</p></Fragment>)}{!!e.m && (<><p style={{ padding: '10px 0 0' }}>{e.m}</p></>)}</div></>)}
          </article></Fragment>)}</div></section>
        <section className="sec"><h2>Education</h2><div>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>PhD, Global Studies, Tokyo University of Foreign Studies</h3><p>Oct 2024 to Present</p></div><p style={{ marginTop: '8px', maxWidth: '42em' }}>Dissertation: A Computational Theory of Lexical Stabilization in World Englishes. Supervised by Dr. Ariane Macalinga Borlongan.</p></article>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>MA, Applied Linguistics, University of Birmingham</h3><p>Dec 2020 to Jul 2023</p></div><p style={{ marginTop: '8px', maxWidth: '42em' }}>Dissertation: A cross-cultural corpus analysis of honorifics in spoken and written text corpora of American, British, Philippine, and Singapore Englishes. Supervised by Prof. Lorraine Adriano. Student Representative, 2021/2022.</p></article>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>BSc, Computer Science, University of the Philippines</h3><p>Aug 2015 to Jan 2020</p></div><p style={{ marginTop: '8px', maxWidth: '42em' }}>Thesis: SmartRetail: A bilingual retail chatbot using support vector machine. Supervised by Dr. Geoffrey A. Solano.</p></article>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>Advanced Language Processing School, Université Grenoble Alpes</h3><p>Jan 2021</p></div></article></div></section>
        <section className="sec"><h2>Research, consulting, and grants</h2><div>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>UP ISC Research Grant, co-investigator</h3><p>2027 to 2028</p></div><p style={{ marginTop: '8px', maxWidth: '42em' }}>Design, development, and evaluation of a Filipino conversational agent for the self-management of type 2 diabetes mellitus. UP Intelligent Systems Center.</p></article>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>Expert Assessor (AI), UKRI Metascience Novelty Indicators Challenge</h3><p>Mar 2026</p></div><p style={{ marginTop: '8px', maxWidth: '42em' }}>With UK Research and Innovation, the University of Sussex SPRU, and RAND Europe.</p></article>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>NLI Consultant, DOST-ASTI</h3><p>Jun to Dec 2022</p></div><p style={{ marginTop: '8px', maxWidth: '42em' }}>Advised on semantic parsing, prompt engineering, and machine translation for a natural language querying engine for government use.</p></article>
          <article className="row"><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 32px' }}><h3>Research Assistant, University of the Philippines</h3><p>Sep 2020 to Apr 2021</p></div><p style={{ marginTop: '8px', maxWidth: '42em' }}>Assisted on NLP code-switching research about COVID-19 misinformation in the Philippines.</p></article></div></section>
        <section className="sec"><h2>Skills</h2><div className="two">
          <div><h3>AI governance and assurance</h3><p>Ethical frameworks, interpretability, model transparency, evaluation and assurance methodology, sociolinguistic bias analysis, AI policy analysis</p></div>
          <div><h3>LLM and post-training</h3><p>SFT, RLHF, model alignment, prompt engineering, RAG, agentic AI, evaluation pipelines</p></div>
          <div><h3>Frameworks and tools</h3><p>PyTorch, LangChain, Hugging Face Transformers, Azure, AWS, WandB, Datadog, Rollbar, Docker, Cursor, React, Tailwind, A2A, MCP</p></div>
          <div><h3>Programming languages</h3><p>Python, SQL, JavaScript, C++</p></div></div></section>
        <section className="sec"><h2>In the press</h2><div>
          <article className="row"><h3><a href="https://global.moneyforward-dev.jp/2026/07/23/acl-2026/">ACL 2026: On Building More Reliable and Trustworthy AI</a></h3><p>Money Forward Engineering, July 2026</p></article>
          <article className="row"><h3><a href="https://www.manilatimes.net/2024/11/10/opinion/columns/breaking-the-illusion-of-language-data-scarcity-in-the-philippines/2001098">Breaking the illusion of language data scarcity in the Philippines</a></h3><p>Guest column, The Manila Times, November 2024</p></article>
          <article className="row"><h3><a href="https://www.rappler.com/technology/maya-philippines-open-source-llm-godzilla-2-surpasses-chatgpt-truthfulness/">Maya PH’s open-source LLM, Godzilla 2, surpasses ChatGPT in truthfulness</a></h3><p>Rappler, September 2023</p></article>
          <article className="row"><h3><a href="https://www.linkedin.com/posts/finopt-series-by-maya-ph-ugcPost-7086887981575278592-xmwf/">Introducing: FinOPT by Maya PH</a></h3><p>Maya Philippines, June 2023</p></article></div></section>
      </>)}
      {!!v.is.kusabi && (<>
        {v.film ? (<div style={{ marginBottom: 'clamp(48px,5vw,80px)' }}><iframe src="https://www.youtube-nocookie.com/embed/iRZ15wwUPLE?autoplay=1&rel=0" title="Kusabi launch film" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen style={{ display: 'block', width: '100%', aspectRatio: '16/9', border: 0 }}></iframe><a href="https://www.youtube.com/watch?v=iRZ15wwUPLE" style={{ display: 'inline-block', padding: '14px 0', textDecoration: 'underline 1px', textUnderlineOffset: '5px' }}>Watch the film on YouTube, 1 min 12 s</a></div>)
        : (<a href="https://www.youtube.com/watch?v=iRZ15wwUPLE" onClick={v.playFilm} style={{ display: 'block', marginBottom: 'clamp(48px,5vw,80px)', textDecoration: 'none' }}><img src="/projects/kusabi/img/thumb_film.webp" alt="Kusabi on a desk at night, from the launch film" /><span style={{ display: 'inline-block', padding: '14px 0', textDecoration: 'underline 1px', textUnderlineOffset: '5px' }}>Watch the film on YouTube, 1 min 12 s</span></a>)}
        <section className="sec"><h2>Say hi</h2><div style={{ display: 'flex', flexWrap: 'wrap', gap: '32px 48px', alignItems: 'center' }}>
          <canvas ref={v.face} width={480} height={640} onPointerMove={v.look} aria-label="Kusabi’s face, live. It follows your cursor." style={{ flex: '0 1 300px', minWidth: '0', width: '300px', height: 'auto', aspectRatio: '3/4' }}></canvas>
          <div style={{ flex: '1 1 280px', minWidth: '0' }}><p className="big">Most desk robots are always performing. Kusabi is meant to be quiet company: slow blinks, small glances, a sleepy face at night.</p>
            <p style={{ margin: '16px 0' }}>This is the real face, running live. Move your cursor over it, or pick a mood.</p>
            <div role="group" aria-label="Mood" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{v.moods.map((m, mKey) => <Fragment key={mKey}><button type="button" className="pick" onClick={m.pick} aria-pressed={m.on}>{m.name}</button></Fragment>)}</div></div></div></section>
        <section className="sec"><h2>What it’s designed to do</h2><div>
          <p className="big" style={{ paddingBottom: '30px' }}>These are the design target. The companion software is still being built.</p>
          <div className="two">
            <figure><img src="/projects/kusabi/img/interpret.webp" alt="Kusabi showing a phrase and its translation" loading="lazy" /><figcaption style={{ paddingTop: '12px' }}><h3>Talk and interpret</h3><p>Chat out loud, or have it interpret live between Japanese, English, and more.</p></figcaption></figure>
            <figure><img src="/projects/kusabi/img/minipc.webp" alt="Kusabi’s screen showing an app launcher" loading="lazy" /><figcaption style={{ paddingTop: '12px' }}><h3>Turn into a mini PC</h3><p>Press the dial and the face gives way to notes, browser, terminal, and music.</p></figcaption></figure>
            <figure><img src="/projects/kusabi/img/edge.webp" alt="Kusabi at the edge of a desk" loading="lazy" /><figcaption style={{ paddingTop: '12px' }}><h3>Drive itself, safely</h3><p>Two motors move it around the desk. Edge sensors tell it where the desk ends.</p></figcaption></figure>
            <figure><img src="/projects/kusabi/img/pi.webp" alt="Kusabi’s shell open, showing the boards inside" loading="lazy" /><figcaption style={{ paddingTop: '12px' }}><h3>Run on a Raspberry Pi 5</h3><p>It powers the face, voice, and apps, with swappable batteries and USB-C charging.</p></figcaption></figure>
          </div></div></section>
        <section className="sec"><h2>How a wedge grew up</h2><div className="two" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,210px),1fr))' }}>
          <figure><img src="/projects/kusabi/img/evo1.webp" alt="A white wedge-shaped robot" style={{ aspectRatio: '3/2', objectFit: 'cover' }} loading="lazy" /><figcaption style={{ paddingTop: '10px' }}>The wedge. A wedge-shaped body with a screen for a face.</figcaption></figure>
          <figure><img src="/projects/kusabi/img/evo2.webp" alt="A green, rounder robot with small ears" style={{ aspectRatio: '3/2', objectFit: 'cover' }} loading="lazy" /><figcaption style={{ paddingTop: '10px' }}>Softer. Pastel colors, rounded edges, and small ears.</figcaption></figure>
          <figure><img src="/projects/kusabi/img/evo3.webp" alt="A taller robot with a portrait screen" style={{ aspectRatio: '3/2', objectFit: 'cover' }} /><figcaption style={{ paddingTop: '10px' }}>Taller. A portrait screen, so it can be a computer too.</figcaption></figure>
          <figure><img src="/projects/kusabi/img/evo4.webp" alt="A robot with a carry handle and dials" style={{ aspectRatio: '3/2', objectFit: 'cover' }} loading="lazy" /><figcaption style={{ paddingTop: '10px' }}>Portable. A carry handle, dials, and an antenna.</figcaption></figure>
          <figure><img src="/projects/kusabi/img/desk.webp" alt="The final Kusabi design" style={{ aspectRatio: '3/2', objectFit: 'cover' }} loading="lazy" /><figcaption style={{ paddingTop: '10px' }}>Kusabi. The final design, now being printed.</figcaption></figure></div></section>
        <section className="sec"><h2>Who did what</h2><div>
          <p className="big" style={{ paddingBottom: '24px' }}>I research AI for a living. Hardware is very much not my field. So this is partly an experiment: how far can one person get with AI tools, and where do those tools quietly go wrong?</p>
          <p style={{ maxWidth: '42em', paddingBottom: '14px' }}>I came up with the concept, the name, the character, and its face, and made the design decisions throughout. The software and AI features are mine to build. For the hardware and the film, I worked with Claude Fable 5.2 as my assistant, directing and checking every step.</p>
          <p style={{ maxWidth: '42em' }}>It took about 30 hours from first sketch to finished film, 7 shell iterations, and 13 circuit board revisions. Claude wrote around a million tokens, not counting what it re-read along the way.</p></div></section>
        <section className="sec"><h2>Where the AI tripped up</h2><div>
          <article className="row"><h3>A part that hid another part</h3><p style={{ maxWidth: '42em' }}>The shoulder buttons sat exactly over the microphone holes. Each part was fine on its own. Together they made the robot partly deaf. I spotted it in a render.</p></article>
          <article className="row"><h3>Plausible but physically wrong</h3><p style={{ maxWidth: '42em' }}>In an early cut of the film, a dial floated off the robot as it was “pressed”. It looked fine frame by frame and wrong in motion.</p></article>
          <article className="row"><h3>Correct, but written for machines</h3><p style={{ maxWidth: '42em', paddingBottom: '18px' }}>The first schematics were electrically complete, yet nearly impossible for a person to read. I had them redrawn with real wires before a human reviewed them.</p>
            <div className="two"><figure><img src="/projects/kusabi/img/schematic_before.webp" alt="Circuit parts floating separately with text labels and no wires" style={{ background: '#fff' }} loading="lazy" /><figcaption style={{ paddingTop: '10px' }}>Before: connections exist only as matching labels.</figcaption></figure><figure><img src="/projects/kusabi/img/schematic_after.webp" alt="The same circuit drawn with connecting wires" loading="lazy" /><figcaption style={{ paddingTop: '10px' }}>After: the same circuit, drawn so a person can follow it.</figcaption></figure></div></article>
          <article className="row"><h3>The checks passed. The expert didn’t.</h3><p style={{ maxWidth: '42em' }}>A circuit engineer with more than 30 years of experience returned 18 findings on a design that had passed its automated checks. None of the serious ones were things those checks look for. Every finding went into a new board revision.</p></article></div></section>
        <section className="sec"><h2>Where it’s at</h2><div>
          <div className="two"><div><h3>Done</h3><p>Industrial and mechanical design, a drive firmware prototype, the launch film, the expert review, and the board revisions that followed.</p></div>
          <div><h3>Next</h3><p>Boards and shell are ordered and waiting on the factory’s file check. Then assembly, paint, first power-up, and the companion software.</p></div></div>
          <p style={{ paddingTop: '26px', maxWidth: '42em' }}>Last updated December 2026. This is a portfolio piece, not a kit, so the design files aren’t published.</p></div></section>
      </>)}
      {!!v.is.notes && (<>
        {v.posts.map((p, pKey) => <Fragment key={pKey}><section className="sec"><h2>{p.dateLong}</h2><div><h3 style={{ fontSize: 'clamp(24px,2.5vw,36px)', lineHeight: '1.2', fontWeight: '500', letterSpacing: '-.018em' }}><a href={p.path} onClick={p.go}>{p.title}</a></h3>
          <p style={{ paddingTop: '14px', maxWidth: '40em' }}>{p.summary}</p><p style={{ paddingTop: '10px' }}>{p.minutes} min read</p></div></section></Fragment>)}
      </>)}
      {!!v.is.post && (<>
        <section className="sec"><h2>The note</h2><div className="prose" dangerouslySetInnerHTML={v.html}></div></section>
        {!!v.files.length && (<><section className="sec"><h2>Files</h2><div>{v.files.map((f, fKey) => <Fragment key={fKey}><p style={{ padding: '4px 0' }}><a href={f.url}>{f.label}</a> {f.note}</p></Fragment>)}</div></section></>)}
      </>)}
      {!!v.is.note && (<>
        <section className="sec"><h2>The question</h2><div style={{ maxWidth: '40em', fontSize: '19px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '18px' }}><p>Bilingual speakers switch languages in the middle of a sentence, but not just anywhere. The oldest precise guess about where is Shana Poplack’s Equivalence Constraint (1980): switch only at a point where the word orders of the two languages agree.</p><p>In NLP we use that rule as a recipe. To make synthetic code-switched data, line a sentence up with its translation and allow a switch only where no alignment link crosses it. I had been using it for years without asking what set of sentences the recipe actually allows.</p></div></section>
        <section className="sec"><h2>The answer</h2><div style={{ maxWidth: '40em', fontSize: '19px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '18px' }}><p>Under a tidy model of the two languages, the set has a clean shape. It can be described by an ordinary grammar, so you can check a sentence with a parser or sample valid ones directly, instead of generating freely and filtering afterwards. That is the theorem, and I’m calling it the EC closure theorem. It is small, and part of it goes back to Sankoff in 1998.</p><p>The proof is formalized in Lean, à la Levent Alpöge’s claimed proof of the Riemann Hypothesis <a href="https://www.nytimes.com/2026/11/20/science/anthropic-ai-math-riemann-hypothesis.html">this week</a>, which he made with Claude. Mine is the small-scale version: a theorem short enough to hold in your head, and a machine that agrees. Whether his holds up is a whole different can of worms, and something I’m out of my depth to really tackle here. Anyway, we’re getting off topic.</p></div></section>
        <section className="sec"><h2>The part I care about</h2><div style={{ maxWidth: '40em', fontSize: '19px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '18px' }}><p>Tagalog puts the verb first and English puts the subject first, and that is where the recipe gets strict. Take this pair:</p>
          <div className="note" style={{ margin: '0' }}><p className="big"><em>Bumili ako ng | new phone</em></p><p>The recipe allows that switch, and speakers say it.</p><p className="big" style={{ paddingTop: '16px' }}><em>Bumili ang | teacher ng libro</em></p><p>I would say that too, but the recipe rules it out.</p></div>
          <p>So the rule we implement is narrower than the one linguists wrote down. What’s new is that we can now say exactly how much narrower, for a given pair of grammars. The next step is to measure it on real Taglish.</p></div></section>
        <section className="sec"><h2>The rest is in the PDF</h2><div style={{ maxWidth: '40em' }}><p style={{ fontSize: '19px', lineHeight: '1.6', paddingBottom: '16px' }}>Definitions, the proof, how this relates to earlier work, what was machine-checked, and who did what are all in the write-up.</p><p><a href="/notes/files/ec_closure.pdf">The write-up</a> (PDF)</p><p style={{ paddingTop: '8px' }}><a href="/notes/files/ec_closure_files.zip">Proof and tests</a> (Lean proof and test scripts, ZIP)</p></div></section>
      </>)}
      {!!v.is.paper && (<>
        <section className="sec"><div><h2>Try it</h2><p style={{ paddingTop: '10px', maxWidth: '22em' }}>{v.paper.ask}</p></div><div>
          <canvas ref={v.demo} role="img" aria-label={v.paper.alt} onPointerDown={v.dDown} onPointerMove={v.dMove} onPointerUp={v.dUp} onPointerCancel={v.dUp} style={{ display: 'block', width: '100%', touchAction: v.paper.touch, cursor: v.paper.cursor }}></canvas>
          <div style={{ paddingTop: '18px' }}>
          {!!v.is.tangled && (<>
            <label style={{ display: 'block', maxWidth: '420px', fontWeight: '500' }}>Angle between the concepts: {v.o.angle}°<input type="range" min="15" max="175" value={v.o.angle} onChange={v.o.set} style={{ display: 'block', width: '100%', height: '32px', accentColor: '#17191E' }} /></label>
            <p className="big" role="status" style={{ padding: '10px 0 4px' }}>Cosine {v.o.cos}. Both light up on {v.o.both}% of inputs.</p><p style={{ maxWidth: '38em', minHeight: '3em', paddingBottom: '14px' }}>{v.o.msg}</p>
            <div className="acts"><button type="button" className="pick" onClick={v.o.right}>Set a right angle</button><button type="button" className="pick" onClick={v.o.free}>Actually separate them</button></div>
          </>)}
          {!!v.is.disagree && (<>
            {!!v.im.quiz && (<><p className="big" style={{ paddingBottom: '14px' }}>Which year had the highest native-born employment in Slovenia?</p>
              <div className="acts">{v.im.opts.map((b, bKey) => <Fragment key={bKey}><button type="button" className="pick" onClick={b.go} aria-pressed={b.on}>{b.t}</button></Fragment>)}</div></>)}
            <div role="status">{!!v.im.msg && (<><p className="note">{v.im.msg}</p></>)}</div>
            {!!v.im.done && (<><div className="acts" style={{ paddingTop: '14px' }}><button type="button" className="pick" onClick={v.im.flip}>{v.im.flipLabel}</button></div></>)}
          </>)}
          {!!v.is.gates && (<>
            <div className="two"><div><h3 style={{ paddingBottom: '8px' }}>What protects the release?</h3><div className="acts">{v.ga.modes.map((b, bKey) => <Fragment key={bKey}><button type="button" className="pick" onClick={b.go} aria-pressed={b.on}>{b.t}</button></Fragment>)}</div></div>
            <div><h3 style={{ paddingBottom: '8px' }}>What’s wrong with it?</h3><div className="acts">{v.ga.bads.map((b, bKey) => <Fragment key={bKey}><button type="button" className="pick" onClick={b.go} aria-pressed={b.on}>{b.t}</button></Fragment>)}</div></div></div>
            <div className="acts" style={{ paddingTop: '20px' }}><button type="button" className="pick go" onClick={v.ga.send}>Release it</button></div>
            <div role="status">{!!v.ga.msg && (<><p className="note">{v.ga.msg}</p></>)}</div>
          </>)}
          {!!v.is.ornot && (<>
            <div className="acts">{v.am.opts.map((b, bKey) => <Fragment key={bKey}><button type="button" className="pick" onClick={b.go} aria-pressed={b.on}>{b.t}</button></Fragment>)}</div>
            <div className="acts" style={{ paddingTop: '20px' }}><button type="button" className="pick go" onClick={v.am.fix}>{v.am.fixLabel}</button>{!!v.am.fixed && (<><button type="button" className="pick" onClick={v.am.stand}>Let it stand</button></>)}</div>
            <div role="status">{!!v.am.fixed && (<><div className="note">{v.am.said.map((s, sKey) => <Fragment key={sKey}><p style={{ padding: '3px 0' }}><strong>{s.m}.</strong> {s.t}</p></Fragment>)}</div></>)}{!!v.am.stood && (<><p className="note">{v.am.why}</p></>)}</div>
          </>)}
          {!!v.is.migrate && (<>
            <p>{v.mi.step}</p><p className="big" style={{ padding: '4px 0 14px' }}>{v.mi.scene}</p>
            <div className="acts">{!!v.mi.fresh && (<><button type="button" className="pick go" onClick={v.mi.say}>Say it</button><button type="button" className="pick" onClick={v.mi.check}>Check it first</button></>)}{!!v.mi.done && (<><button type="button" className="pick go" onClick={v.mi.next}>{v.mi.nextLabel}</button></>)}</div>
            <div role="status">{!!v.mi.done && (<><p className="note">{v.mi.msg}</p></>)}</div>
          </>)}
          {!!v.is.conyo && (<>
            <p role="status" style={{ maxWidth: '40em', minHeight: '3em', paddingBottom: '14px' }}>{v.co.tuneMsg}</p><div className="acts"><button type="button" className="pick" onClick={v.co.show}>Show me the tune</button></div>
            <h3 style={{ padding: '40px 0 12px' }}>Now turn up the conyo</h3><div className="acts">{v.co.dials.map((b, bKey) => <Fragment key={bKey}><button type="button" className="pick" onClick={b.go} aria-pressed={b.on}>{b.t}</button></Fragment>)}</div>
            <p style={{ padding: '22px 0 14px', fontSize: 'clamp(24px,2.5vw,36px)', lineHeight: '1.35', letterSpacing: '-.014em' }}>{v.co.bits.map((b, bKey) => <Fragment key={bKey}><span style={{ background: b.bg }}>{b.t}</span></Fragment>)}</p><p role="status" style={{ maxWidth: '40em' }}>{v.co.msg}</p>
          </>)}
          </div></div></section>
        <section className="sec"><h2>In plain words</h2><p className="big" style={{ maxWidth: '36em', lineHeight: '1.5' }}>{v.paper.plain}</p></section>
        <section className="sec"><h2>Limits</h2><p style={{ maxWidth: '42em', fontSize: '19px', lineHeight: '1.6' }}>{v.paper.limits}</p></section>
        <section className="sec"><h2>Read it</h2><div><div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 30px', fontSize: '19px' }}>{v.paper.reads.map((l, lKey) => <Fragment key={lKey}><a href={l.h} style={{ padding: '6px 0' }}>{l.t}</a></Fragment>)}</div>
          <p style={{ textWrap: 'balance', maxWidth: '42em', padding: '20px 0 4px', overflowWrap: 'anywhere' }}>{v.paper.shown}</p><button type="button" className="link" onClick={v.copyCite}>{v.copyLabel}</button></div></section>
      </>)}
      {!!v.is.entry && (<>
        {!!v.entry.p && (<><section className="sec"><h2>In plain words</h2><p className="big" style={{ maxWidth: '36em', lineHeight: '1.5' }}>{v.entry.p}</p></section></>)}
        {!!v.entry.paper && (<><section className="sec"><h2>Read it</h2><div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 30px', fontSize: '19px' }}>{v.entry.reads.map((l, lKey) => <Fragment key={lKey}><a href={l.h} style={{ padding: '6px 0' }}>{l.t}</a></Fragment>)}</div>
          {!!v.entry.c && (<><p style={{ textWrap: 'balance', maxWidth: '42em', padding: '20px 0 4px', overflowWrap: 'anywhere' }}>{v.entry.shown}</p><button type="button" className="link" onClick={v.copyCite}>{v.copyLabel}</button></>)}</div></section></>)}
        {!!v.entry.topics && (<><section className="sec"><h2>Topics</h2><div className="acts">{v.entry.topics.map((g, gKey) => <Fragment key={gKey}><button type="button" className="pick" onClick={g.go}>{g.t}</button></Fragment>)}</div></section></>)}
      </>)}
        <footer className="sec" style={{ paddingBottom: '36px' }}><h2>Keep going</h2><div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 34px' }}>{v.next.map((n, nKey) => <Fragment key={nKey}><button type="button" className="link big" style={{ padding: '9px 0' }} onClick={n.go}>{n.name}</button></Fragment>)}</div></footer>
      </main>
      <div className="back"><button type="button" onClick={v.back.go} aria-label={v.back.label}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12.3 4.5 12M11 5.2 4.2 12l6.9 6.7" /></svg>Back</button></div>
      </>)}
      </div>
    );
  }
}
