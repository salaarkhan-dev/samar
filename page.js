// The page of Samar. It scrolls like every other page: nothing here catches the wheel or moves the page. What moves is one
// line that draws itself, clips that play while they are in view, and one scene where the words come with the scroll.
const all = (q, el = document) => [...el.querySelectorAll(q)], one = (q, el = document) => el.querySelector(q);
const clamp = x => Math.min(1, Math.max(0, x)), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = (list, what, options) => { const o = new IntersectionObserver(l => l.forEach(x => what(x.target, x.isIntersecting, o)), options); list.forEach(x => o.observe(x)); };

// ---- The thread: one line from the first screen to the last button. It comes down the margin, crosses the page, becomes the
// drawing of each story, slips behind the iPhone and goes on. Its tip follows the place one is reading, down and up again.
const DRAWN = JSON.parse(one('#drawn').textContent), NS = 'http://www.w3.org/2000/svg';
const noise = (n, x) => { const at = i => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return at(i) * (1 - k) + at(i + 1) * k; };
const thread = { all: [], ys: [], ls: [], length: 0, tall: 0, at: 0, last: 0, running: false };
function spin() {
  const W = document.documentElement.clientWidth, small = W <= 860, pen = small ? 2.3 : 2.7; all('.thread').forEach(x => x.remove()); Object.assign(thread, { all: [], ys: [], ls: [], parts: [], length: 0 });
  thread.tall = document.documentElement.scrollHeight; let side = 0, seed = 1, top = 0;   // 0 is the left margin, 1 the right one
  for (const s of all('.open, .day, .story, .devices, .wall, .papers, .pro, .ask, footer')) {
    const box = s.getBoundingClientRect(), H = box.height, wrap = one('.wrap', s).getBoundingClientRect(), edge = wrap.left, m = k => { const x = Math.max(9, Math.min(edge * .5, edge - 26)); return k ? W - x : x; }, sway = Math.min(9, m(0) * .3);
    const lines = [], beads = []; let way = [], part3 = 0;   // part3: up to the end of the drawing, and after it
    let ground = null; seed += 7; top = box.top + scrollY;
    const lift = w => { if (way.length > 1) lines.push({ p: way, w }); way = []; }, put = (x, y) => way.push([x, y, part3]);
    // Down the margin; behind the iPhone it swings in, as if the iPhone hung on it.
    const phone = one('.screen .phone, .screen .watch, #worn', s)?.getBoundingClientRect(), pull = phone && { y: phone.top - box.top + phone.height * .5, h: phone.height * .2, x: phone.left - box.left + phone.width / 2 };
    const curls = s.matches('.day') ? all('.moment time', s).map(t => t.getBoundingClientRect().top - box.top + 14) : s.matches('.ask, .wall, .devices') && !small ? [H * .55] : [];
    const down = (k, y0, y1) => { const r = Math.max(3, Math.min(13, (edge - m(0) - 7) / 2)); let y = y0, next = curls.filter(c => c > y0 + 30 && c < y1 - 30);
      const x = v => { let q = m(k) + noise(seed, v / 150) * sway + noise(seed + 2, v / 40) * sway * .22; if (pull) { const g = Math.exp(-(((v - pull.y) / pull.h) ** 4)); q += (pull.x - q) * g; } const e = Math.min(1, (v - y0) / 60, (y1 - v) / 60); return m(k) + (q - m(k)) * Math.max(0, e); };
      while (y < y1) { put(x(y), y); if (next.length && y >= next[0]) { next.shift(); const cx = x(y), d = k ? -1 : 1; for (let a = 0; a <= 26; a++) { const w = a / 26 * 2 * Math.PI; put(cx + d * (1 - Math.cos(w)) * r * 1.05, y + Math.sin(w) * r); } } y += 5; } put(x(y1), y1); };
    const hang = one(':scope > .hang', s), draw = hang && DRAWN[hang.dataset.draw];
    if (!hang) { down(side, 0, H); lift(pen); } else {
      const b = one('.sketch', hang).getBoundingClientRect(), v = one('.sketch', hang).viewBox.baseVal, z = b.width / v.width, X = x => b.left - box.left + (x - v.x) * z, base = b.top - box.top - v.y * z, Y = y => base + y * z; ground = base;
      const to = side ? 0 : 1, open = s.matches('.open'), dir = to ? 1 : -1, r = Math.min(small ? 22 : 44, base * .5), from = open ? -12 : m(side);
      const run = (a, z) => { const n = Math.max(2, Math.round(Math.abs(z - a) / 6)); for (let i = 0; i <= n; i++) { const x = a + (z - a) * i / n, e = Math.min(1, i / 5, (n - i) / 5); put(x, base + (noise(seed, x / 90) * 3 + noise(seed + 4, x / 26) * .9) * e); } };
      const turn = (x, y, a0, a1, q) => { for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12; put(x + Math.cos(a) * q, y + Math.sin(a) * q); } };
      if (!open) { down(side, 0, base - r); turn(from + dir * r, base - r, to ? Math.PI : 0, Math.PI / 2, r); }
      // The drawing, turned about when the thread comes from the right.
      let strokes = draw.s.map(q => ({ w: q[0], p: Array.from({ length: (q.length - 1) / 2 }, (_, i) => [X(q[1 + i * 2]), Y(q[2 + i * 2])]) })); if (dir < 0) strokes = strokes.reverse().map(q => ({ w: q.w, p: q.p.reverse() }));
      const first = strokes[0].p[0], end = strokes.at(-1).p.at(-1), level = q => Math.abs(q[1] - base) < 14 * z + 6, near = dir > 0 ? b.left - box.left : b.right - box.left, far = dir > 0 ? b.right - box.left : b.left - box.left;
      run(open ? from : from + dir * r, level(first) && Math.abs(first[0] - near) < 40 ? first[0] : near);
      strokes.forEach((q, i) => { if (i || !level(first) || Math.abs(first[0] - near) >= 40) lift(pen); q.p.forEach(c => put(...c)); if (i < strokes.length - 1) lift(pen * q.w); });
      part3 = 1; const until = lines.length; if (!(level(end) && Math.abs(end[0] - far) < 40)) lift(pen);
      const start = way.length ? end[0] : far;
      if (open) { run(start, W + 14); lift(pen); }
      else { const x = m(to); run(start, x - dir * r); turn(x - dir * r, base + r, -Math.PI / 2, to ? 0 : -Math.PI, r);
        const button = one('.last', s)?.getBoundingClientRect();
        if (!button) { down(to, base + r, H); lift(pen); } else {
          // The end: back across the page, and once round the button.
          const cx = button.left - box.left + button.width / 2, cy = button.top - box.top + button.height / 2, a = button.width / 2 + (small ? 9 : 17), c = button.height / 2 + (small ? 9 : 14), yb = cy + c + (small ? 12 : 22), q = Math.min(r, (yb - base - r) / 2);
          for (let y = base + r; y < yb - q; y += 5) put(x + noise(seed, y / 90) * sway * .6 * Math.min(1, (yb - q - y) / 40, (y - base - r) / 40), y);
          turn(x - q, yb - q, 0, Math.PI / 2, q); const x1 = cx + a * .2, n = Math.max(6, Math.round((x - q - x1) / 6)); for (let i = 1; i <= n; i++) put(x - q + (x1 - x + q) * i / n, yb + (cy + c - yb) * (i / n) ** 3 + noise(seed, i / 9) * 2.4 * Math.sin(Math.PI * i / n));
          for (let i = 1; i <= 72; i++) { const w = Math.PI * .46 + i / 72 * Math.PI * 2.14, g = 1 + .05 * (i / 72) + noise(seed + 3, i / 13) * .018, k = 2.6, cs = Math.cos(w), sn = Math.sin(w), f = (Math.abs(cs) ** k + Math.abs(sn) ** k) ** (-1 / k); put(cx + cs * f * a * g, cy + sn * f * c * g); }
          lift(pen); } }
      draw.b.forEach(q => beads.push({ x: X(q[0]), y: Y(q[1]), r: pen * 1.75 * q[2], shines: q[3], until }));
      if (!open) side = to; if (open) side = 0;
    }
    // Into the page: every piece knows where it begins in the whole length.
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'thread'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', W); svg.setAttribute('height', Math.round(H)); const part = { svg, lines: [], beads: [], from: thread.length, tip: null, was: -1 };
    // Every line is cut into short pieces: only the one under the tip is ever drawn again, so the page stays light.
    const long = [0, 0], gone = [0, 0]; thread.parts.push({ top, H, base: ground, long });
    lines.forEach(l => l.p.forEach((q, i) => { if (i) long[q[2]] += Math.hypot(q[0] - l.p[i - 1][0], q[1] - l.p[i - 1][1]); }));
    lines.forEach((l, at) => { let d = '', sum = 0, all = 0, px, py, pts = [], ls = []; const from = thread.length, first = part.lines.length;
      const cut = () => { if (sum < .5) return; const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('stroke-width', l.w.toFixed(2)); svg.append(e); part.lines.push({ e, pts, ls, from: thread.length, sum, was: -1 }); thread.length += sum; };
      l.p.forEach(([x, y, k], i) => { const step = i ? Math.hypot(x - px, y - py) : 0; gone[k] += step; sum += step; all += step; d += (i && d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); pts.push([x, y]); ls.push(sum); thread.ys.push([thread.parts.length - 1, k, long[k] ? gone[k] / long[k] : 1]); thread.ls.push(from + all); px = x; py = y;
        if (sum > 130 && i < l.p.length - 2) { cut(); d = 'M' + x.toFixed(1) + ' ' + y.toFixed(1); sum = 0; pts = [[x, y]]; ls = [0]; } });
      cut(); beads.forEach(q => { if (q.until === at) q.at = from + Math.min(30, all); else if (q.until >= lines.length && at === lines.length - 1) q.at = from + all; }); });
    for (const q of beads) { const e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', q.x.toFixed(1)); e.setAttribute('cy', q.y.toFixed(1)); e.setAttribute('r', q.r.toFixed(1)); if (q.shines) e.setAttribute('class', 'bead'); svg.append(e); part.beads.push({ e, at: q.at ?? thread.length, was: null }); }
    const tip = document.createElementNS(NS, 'circle'); tip.setAttribute('class', 'tip'); tip.setAttribute('r', small ? 5 : 6.5); svg.append(tip); part.tip = tip; part.to = thread.length; (one(':scope > .lights', s) || one(':scope > .hills', s)) ? (one(':scope > .lights', s) || one(':scope > .hills', s)).after(svg) : s.prepend(svg); thread.all.push(part);
  }
  // How far one has to scroll for every point. A drawing has a long line on little height, so it is not tied to its height:
  // it begins as its place comes up from below and is done a little above the middle of the screen, at an even pace.
  const view = innerHeight, P = thread.parts, from = P.map(p => p.base === null ? p.top : Math.max(p.top - view * .35, p.top + p.base - view * .3)); from[0] = 0; from.push(thread.tall);
  const mid = P.map((p, i) => p.base === null ? from[i + 1] : Math.min(i ? p.top + p.base + view * .27 : view * .92, from[i + 1] - view * .1));
  let was = 0; thread.ys = thread.ys.map(([i, k, f]) => { const a = k ? mid[i] : from[i], z = k ? from[i + 1] : mid[i]; return was = Math.max(was, a + (z - a) * f); });
}
const lay = () => { const L = thread.at;
  for (const p of thread.all) { const k = Math.min(p.to, Math.max(p.from, L)); if (k === p.was) continue; p.was = k; let tip = null;
    for (const l of p.lines) { const n = Math.min(l.sum, Math.max(0, L - l.from)); if (n !== l.was) { l.was = n; if (n >= l.sum || n <= .5) l.e.removeAttribute('stroke-dasharray'); else l.e.setAttribute('stroke-dasharray', `${n.toFixed(1)} ${(l.sum + 9).toFixed(1)}`); const v = n > .5; if (v !== l.seen) { l.seen = v; l.e.style.display = v ? 'inline' : 'none'; } }
      if (L > l.from && L <= l.from + l.sum) { let a = 0, b = l.ls.length - 1; while (a < b) { const c = a + b >> 1; l.ls[c] < n ? a = c + 1 : b = c; } tip = l.pts[a]; } }
    for (const b of p.beads) { const v = L >= b.at; if (v !== b.was) { b.was = v; b.e.classList.toggle('there', v); } }
    if (tip) { p.tip.setAttribute('cx', tip[0].toFixed(1)); p.tip.setAttribute('cy', tip[1].toFixed(1)); } if (!!tip !== p.shows) { p.shows = !!tip; p.tip.classList.toggle('there', p.shows); } } };
// The length at a height of the page, even between two points.
const reach = y => { let a = 0, b = thread.ys.length; while (a < b) { const c = a + b >> 1; thread.ys[c] <= y ? a = c + 1 : b = c; } if (!a) return 0; if (a >= thread.ys.length) return thread.ls[a - 1]; const g = thread.ys[a] - thread.ys[a - 1]; return thread.ls[a - 1] + (thread.ls[a] - thread.ls[a - 1]) * (g > 0 ? Math.min(1, (y - thread.ys[a - 1]) / g) : 0); };
const aim = () => { const rest = thread.tall - innerHeight - scrollY, y = scrollY + innerHeight * (.7 + .3 * Math.max(clamp(1 - rest / innerHeight), clamp(1.4 - scrollY / 300))); return reach(y); };
const draw = now => { const to = aim(), t = Math.min(50, now - thread.last) / 1000; thread.last = now;
  // A calm hand that follows the finger: it eases in and out, and never rushes what is in view. What was scrolled past is
  // simply there.
  thread.at = Math.min(reach(scrollY + innerHeight * 1.25), Math.max(reach(scrollY - innerHeight * .1), thread.at)); const left = to - thread.at;
  const want = Math.sign(left) * Math.min(1700, Math.abs(left) * 2.6), v = thread.v = (thread.v || 0) + (want - (thread.v || 0)) * (1 - Math.exp(-t * 9)), step = v * t;
  thread.at = Math.abs(left) < 1 || (Math.sign(step) === Math.sign(left) && Math.abs(step) >= Math.abs(left)) ? to : thread.at + step;
  lay(); if (Math.abs(to - thread.at) > .5) requestAnimationFrame(draw); else { thread.running = false; thread.v = 0; } };
const pull = () => { if (!thread.running) { thread.running = true; thread.last = performance.now(); requestAnimationFrame(draw); } };
const weave = () => { spin(); if (still) { thread.at = thread.length; lay(); } else { const to = aim(); if (thread.at > to || to - thread.at > 5000) thread.at = to; lay(); pull(); } };
document.fonts.ready.then(() => { document.documentElement.classList.add('spun'); weave(); if (!still) addEventListener('scroll', pull, { passive: true }); let was = '', soon; new ResizeObserver(() => { const is = document.documentElement.clientWidth + ' ' + one('main').offsetHeight; if (is === was) return; const first = !was; was = is; if (first) return; clearTimeout(soon); soon = setTimeout(weave, 160); }).observe(one('main')); });
if (still) all('.hang').forEach(x => x.classList.add('now'));

// ---- Titles and cards rise a little, once. Only what is still below the screen waits; nothing that is seen already jumps. ----
if (!still) {
  const list = all('.say, .steps, .devices h2, .three, .wall li, .papers .say, .heads, .plans, .ask h2, footer h2').filter(x => x.getBoundingClientRect().top > innerHeight); list.forEach(x => x.classList.add('rise'));
  seen(list, (x, yes, o) => { if (yes) { x.classList.add('seen'); o.unobserve(x); } }, { rootMargin: '0px 0px -7% 0px' });
}

// ---- Clips: fetched shortly before they are needed, played while in view, always from the beginning ----
const SLOW = .85, BREATH = 1000;   // a little slower than life, and a rest after each step, so there is time to read
const play = v => { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); };
const ready = v => v.ready ||= new Promise(done => { if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; } if (v.readyState >= 2) return done(); v.addEventListener('loadeddata', done, { once: true }); v.addEventListener('error', done, { once: true }); v.preload = 'auto'; v.load(); });
seen(all('video'), (v, yes, o) => { if (!yes || !v.offsetParent) return; o.unobserve(v); ready(v); }, { rootMargin: '90% 0px' });
all('video').forEach(v => {
  v.defaultPlaybackRate = v.playbackRate = SLOW; let last = 0;
  const list = (v.dataset.taps || '').split(';').filter(Boolean).map(t => t.split(',').map(Number)), dot = list.length ? Object.assign(document.createElement('i'), { className: 'finger' }) : null; if (dot) v.after(dot);
  const frame = () => { const t = v.currentTime;
    for (const [at, x, y] of list) if (last < at - .3 && t >= at - .3 && t < at + .4) { dot.style.left = x + '%'; dot.style.top = y + '%'; dot.classList.remove('tap'); void dot.offsetWidth; dot.classList.add('tap'); }
    last = t; v.tick?.(t); if (!v.paused) requestAnimationFrame(frame); };
  v.addEventListener('play', frame); v.addEventListener('seeked', () => v.tick?.(v.currentTime));
});

// A story: its steps light up in time, and a tap on a step goes there.
all('.story').forEach(s => {
  const v = one('video', s), steps = all('.step', s), again = one('.again', s), word = one('span', again), icon = one('path', again), at = steps.map(b => [+b.dataset.at, +b.dataset.to]); let rest = 0, held = -1, here = false, stopped = false;
  const now = t => { let k = 0; at.forEach(([a], i) => { if (t >= a - .02) k = i; }); return k; };
  v.tick = t => { const k = now(t); if (held > k) held = -1;
    if (!v.paused && k < at.length - 1 && held < k && t >= at[k][1] - .07) { held = k; rest = setTimeout(() => { rest = 0; play(v); }, BREATH); v.pause(); }
    steps.forEach((b, i) => { one('i', b).style.setProperty('--k', i < k ? 1 : i === k ? clamp((t - at[i][0]) / (at[i][1] - at[i][0] - .06)).toFixed(3) : 0); if ((i === k) !== b.hasAttribute('aria-current')) i === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    s.extra?.(t); };
  const say = () => { const p = v.paused && !rest, w = p ? (v.ended ? 'Play again' : 'Play') : 'Pause'; if (word.textContent !== w) { word.textContent = w; icon.setAttribute('d', p ? 'M8 5.5v13l11-6.5z' : 'M7 5.5h3.6v13H7zM13.4 5.5H17v13h-3.6z'); } };
  const hush = () => { clearTimeout(rest); rest = 0; v.pause(); say(); };
  v.onplay = v.onpause = v.onended = say;
  again.onclick = () => { if (!v.paused || rest) { stopped = true; hush(); } else { stopped = false; ready(v).then(() => play(v)); } };
  steps.forEach((b, i) => b.onclick = async () => { clearTimeout(rest); rest = 0; held = i - 1; stopped = false; await ready(v); v.currentTime = still ? at[i][1] - .4 : at[i][0] + .03; if (!still) play(v); });
  v.tick(0); say();
  if (!still) seen([one('.screen', s)], (_, yes) => { here = yes; if (yes && !stopped) ready(v).then(() => { if (here && !stopped && v.paused && !rest) play(v); }); else if (!yes) { hush(); stopped = false; } }, { threshold: .45 });
});

// ---- One day: the moment in the middle of the screen has the iPhone and the light ----
const moments = all('.moment'), screens = all('.hold .glass > :not(.finger)'), lights = all('.lights i'); let at = -1;
const turn = k => { if (k === at) return; at = k; moments.forEach((x, i) => x.classList.toggle('on', i === k)); lights.forEach((x, i) => x.classList.toggle('on', i <= k));
  screens.forEach((x, i) => { x.classList.toggle('on', i === k); if (x.tagName !== 'VIDEO') return; if (i === k && !still && x.offsetParent) ready(x).then(() => { if (at === k) { x.currentTime = 0; play(x); } }); else x.pause(); }); };
if (moments.length) { turn(0); seen(moments, (x, yes) => { if (yes) turn(moments.indexOf(x)); }, { rootMargin: '-50% 0px -50% 0px' }); }
// On a phone every moment carries its own iPhone.
if (!still) seen(all('.own video'), (v, yes) => { if (yes && v.offsetParent) ready(v).then(() => play(v)); else v.pause(); }, { threshold: .5 });

// ---- What one keeps in one's head: the words come with the scroll, and the tangle comes loose ----
const held = one('.held'), words = all('p span', held), turns = one('.turns', held); let asked = false;
const film = () => { document.documentElement.classList.toggle('film', !still && innerHeight >= 560); };
const scene = () => { asked = false; if (!document.documentElement.classList.contains('film')) return;
  const r = held.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return;
  const p = clamp(-r.top / (r.height - innerHeight)) * 1.12;
  words.forEach((w, i) => w.style.setProperty('--o', (.14 + .86 * clamp((p - i * .17 + .1) / .13)).toFixed(3)));
  turns.style.setProperty('--go', clamp((p - .44) / .28).toFixed(4)); turns.style.setProperty('--late', clamp((p - .66) / .14).toFixed(3)); };
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(scene); } };
film(); scene(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { film(); ask(); });

// ---- Calm dhikr: the land of the Watch, one thread that winds to and fro by hand, a row for each count, the bead at its tip, gold at 33 ----
const hills = one('.hills');
if (hills) {
  const beats = hills.dataset.beats.split(',').map(Number), s = hills.closest('.story'), ring = one('.beat', s), mix = (a, b, x) => a + (b - a) * x; let was = '', count = -1;
  const draw = (lines, gold) => { const w = hills.clientWidth, h = hills.clientHeight, r = Math.min(1.5, devicePixelRatio || 1), key = [w, h, lines.toFixed(2), gold.toFixed(2)].join(); if (key === was || !w) return; was = key;
    if (hills.width !== Math.round(w * r) || hills.height !== Math.round(h * r)) { hills.width = Math.round(w * r); hills.height = Math.round(h * r); }
    const c = hills.getContext('2d'), n = Math.max(60, Math.round(w / 9)), bell = (u, m, z) => Math.exp(-(((u - m) / z) ** 2)), rnd = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, hand = (q, x) => { const k = Math.floor(x), f = x - k, at = z => rnd(z * 1.37 + q * 91.7) * 2 - 1; return mix(at(k), at(k + 1), f * f * (3 - 2 * f)); }; c.lineCap = c.lineJoin = 'round'; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
    for (let i = 0; i < 33; i++) { const o = clamp(lines - i); if (!o) break;
      const d = i / 32, base = h * (.34 + .7 * d ** 1.3) + hand(77, i * 1.9) * (.6 + 1.8 * d), back = i % 2 === 1, tall = h * (.3 - .13 * d), eleven = (i + 1) % 11 === 0, g = clamp(gold * 1.8 - (1 - d) * .8), to = Math.ceil(n * o), y = u => base - tall * (bell(u, .24 + .1 * Math.sin(d * 4.2 + .3), .14) + 1.05 * bell(u, .74 - .1 * Math.sin(d * 5.1), .17) + .12 * Math.sin(u * 13 + d * 7)) + (hand(i * 3 + 2, u * w / 40) * 1.7 + hand(i * 3 + 9, u * w / 15) * .7) * (.7 + .7 * d);
      c.beginPath(); for (let k = 0; k <= to; k++) { const u = back ? 1 - k / n : k / n; c[k ? 'lineTo' : 'moveTo'](u * w, y(u)); } const q = eleven ? 1 : g;
      c.strokeStyle = `rgba(${mix(251, 227, q)},${mix(243, 165, q)},${mix(228, 92, q)},${mix(.2 + d * .36, .8, q)})`; c.lineWidth = (.9 + .9 * d) * (eleven ? 1.35 : 1) * (1 + .25 * hand(5, i * 2.3)); c.stroke();
      if (lines <= i + 1 && gold <= 0) { const u = back ? 1 - o * .94 - .03 : o * .94 + .03; c.beginPath(); c.arc(u * w, y(u), 3.5 + 2 * d, 0, 7); c.fillStyle = '#E3A55C'; c.fill(); } } };
  s.extra = t => { let n = 0, a = 0; for (const b of beats) if (t >= b) { n++; a = b; } if (n !== count) { if (n > count && count >= 0 && ring) { ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go'); } count = n; }
    if (n > 33) draw(n - 34 + clamp((t - a) / .5), 0); else draw(n ? n - 1 + clamp((t - a) / .5) : 0, clamp((t - beats[32]) / 1.3)); };
  draw(still ? 33 : 11, still ? 1 : 0); addEventListener('resize', () => { was = ''; s.extra(one('video', s).currentTime); });
}

// ---- Papers ----
const worn = one('#worn .glass'), papers = all('[data-paper]'); let chosen = 'sage';
if (worn) { const first = one('img', worn); first.dataset.is = 'sage'; first.classList.add('on');
  papers.forEach(b => b.onclick = async () => { chosen = b.dataset.paper; papers.forEach(o => o.setAttribute('aria-pressed', o === b));
    let x = one(`[data-is="${chosen}"]`, worn); if (!x) { x = new Image(); x.dataset.is = chosen; x.alt = ''; x.src = b.dataset.src; await x.decode().catch(() => {}); if (!one(`[data-is="${x.dataset.is}"]`, worn)) worn.append(x); void x.offsetWidth; }
    if (chosen === x.dataset.is) { all('img', worn).forEach(i => i.classList.toggle('on', i === x)); x.alt = `Today in the paper ${b.textContent}`; } }); }

// ---- Pro: the two arrows push the row ----
const row = one('.gives'), pushes = all('.turn');
if (row) { const ends = () => { pushes[0].disabled = row.scrollLeft < 8; pushes[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8; };
  pushes.forEach(b => b.onclick = () => row.scrollBy({ left: b.dataset.way * (row.firstElementChild.offsetWidth + 16) * (innerWidth > 1200 ? 2 : 1), behavior: still ? 'auto' : 'smooth' })); row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends(); }

// ---- Where one is, in the bar; and one question open at a time ----
const links = all('.bar nav a'), parts = all('main > section'), owner = parts.map((_, i) => { for (let k = i; k >= 0; k--) { const a = links.find(l => l.hash === '#' + parts[k].id); if (a) return a; } });
seen(parts, (x, yes) => { if (yes) links.forEach(a => a === owner[parts.indexOf(x)] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }, { rootMargin: '-45% 0px -50% 0px' });
const asks = all('.ask details'); asks.forEach(d => d.addEventListener('toggle', () => { if (d.open) asks.forEach(o => { if (o !== d) o.open = false; }); }));
