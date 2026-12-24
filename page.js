// The sky at the top is the one outside: it follows the visitor's own clock.
const $ = id => document.getElementById(id), one = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
const now = new Date(), h = now.getHours() + now.getMinutes() / 60;
const hours = [[4.5, 'dusk'], [6.5, 'dawn'], [8, 'sunrise'], [11, 'morning'], [14, 'noon'], [16, 'afternoon'], [17.5, 'gold'], [19.5, 'maghrib'], [25, 'dusk']];
const asked = new URLSearchParams(location.search).get('sky'), outside = `img/sky-${hours.some(x => x[1] === asked) ? asked : hours.find(x => h < x[0])[1]}.jpg`;
one('.skies .sky').src = outside;
const clamp = x => Math.min(1, Math.max(0, x)), on = (list, test) => list.forEach((x, i) => x.classList.toggle('on', test(i))), wide = () => innerWidth > 900;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Clips. A soft dot shows where a finger taps. ----
const play = v => { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); };
all('video[data-taps]').forEach(v => {
  const dot = Object.assign(document.createElement('i'), { className: 'finger' }), list = v.dataset.taps.split(';').map(t => t.split(',').map(Number)); let last = 0;
  v.taps = () => { const t = v.currentTime; for (const [at, x, y] of list) if (last < at - .3 && t >= at - .3 && t < at + .4) { v.after(dot); dot.style.cssText = `left:${x}%;top:${y}%`; dot.classList.remove('tap'); void dot.offsetWidth; dot.classList.add('tap'); } last = t; };
});
const watch = v => { const f = () => { v.taps?.(); v.tick?.(); if (!v.paused) requestAnimationFrame(f); }; v.addEventListener('play', f); v.addEventListener('seeked', () => v.tick?.()); };
all('.phone video').forEach(watch);
// In a pile of pictures only the one on top plays, from its beginning.
const top_ = (list, k) => list.forEach((x, i) => { if (x.tagName !== 'VIDEO') return; if (i === k && !still) { x.currentTime = 0; play(x); } else x.pause(); });

// A clip is fetched whole when its story comes near, so that every step can be reached at once.
const whole = v => v.whole ||= fetch(v.src).then(x => x.ok ? x.blob() : Promise.reject()).then(b => new Promise(done => { v.addEventListener('loadeddata', done, { once: true }); v.preload = 'auto'; v.src = URL.createObjectURL(b); v.load(); })).catch(() => {});
const soon = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: yes }) => { if (yes) { whole(v); soon.unobserve(v); } }), { rootMargin: '900px' });

// ---- Stories. In the film (`live`) the scroll chooses the step and the camera; otherwise the clip plays by itself. ----
const root = document.documentElement, live = () => root.classList.contains('live');
const near = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: yes }) => { if (!yes) v.pause(); else if (!still && !v.stopped && !v.ended && !(v.tick && live())) (v.tick ? whole(v) : Promise.resolve()).then(() => { const r = v.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && !v.stopped && v.paused) play(v); }); }), { threshold: .5 });
const stories = all('.story').map(s => {
  const v = one('.screen video', s), steps = all('.step', s), segs = all('.segs button', s), again = one('.again', s), word = one('span', again), icon = one('path', again), at = steps.map(b => [+b.dataset.at, +b.dataset.to]);
  const me = { s, v, at, n: steps.length, whole: at.at(-1)[1], auto: 0, pin: one('.pin', s), lens: one('.lens', s), row: one('.film-row', s), run: one('.run', s), cam: steps.map(b => b.dataset.cam.split(',').map(Number)) };
  v.tick = () => {
    const t = v.currentTime; let k = 0; at.forEach(([a], i) => { if (t >= a - .02) k = i; }); me.k = k;
    steps.forEach((b, i) => { const p = clamp((t - at[i][0]) / (at[i][1] - at[i][0] - .06)); b.style.setProperty('--k', i === k ? p : 0); segs[i].style.setProperty('--k', i < k ? 1 : i === k ? p : 0); if ((i === k) !== b.hasAttribute('aria-current')) i === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  };
  me.say = () => { const p = live() ? !me.auto : v.paused, w = p ? (v.currentTime > .1 && (v.ended || !live()) ? 'Play again' : 'Play') : 'Pause'; if (word.textContent === w) return; word.textContent = w; icon.setAttribute('d', p ? 'M8 5.5v13l11-6.5z' : 'M7 5.5h3.6v13H7zM13.4 5.5H17v13h-3.6z'); };
  v.onplay = v.onpause = v.onended = () => { me.say(); v.tick(); };
  // Play: the clip runs by itself up to `end`, and the page moves along with it.
  me.play = async (from, end) => { stories.forEach(x => x.auto = 0); await whole(v); me.ready = true; if (from !== null) v.currentTime = from; me.auto = end; v.playbackRate = 1; me.say(); v.play().catch(() => { me.auto = 0; me.say(); }); wake(); };
  again.onclick = () => { if (live()) { if (me.auto) { me.auto = 0; v.pause(); me.say(); } else me.play(v.currentTime > me.whole - .15 ? 0 : null, me.whole); } else if (!v.paused) { v.stopped = true; v.pause(); } else { v.stopped = false; play(v); } };
  const pick = async i => { if (live()) return me.play(at[i][0] + .03, at[i][1]); v.stopped = still; await whole(v); v.currentTime = still ? at[i][1] - .4 : at[i][0] + .03; if (!still) v.play().catch(() => {}); };
  steps.forEach((b, i) => b.onclick = () => pick(i)); segs.forEach((b, i) => b.onclick = () => pick(i));
  // Scrolling moves the clip: down plays it, up plays it back, still leaves it still. True while it is catching up.
  me.follow = T => {
    if (!me.ready) { whole(v).then(() => { me.ready = true; wake(); }); return false; }
    const e = T - v.currentTime;
    if (Math.abs(e) > 5) { v.pause(); if (!v.seeking) v.currentTime = T; return true; }
    if (Math.abs(e) < .03) { if (!v.paused) v.pause(); return v.seeking; }
    if (e > 0 && !me.seeks) { v.playbackRate = Math.min(2.4, Math.max(.2, e * 5)); if (v.paused && !me.asking) { me.asking = true; v.play().catch(x => { if (x.name === 'NotAllowedError') me.seeks = true; }).finally(() => me.asking = false); } }
    else { if (!v.paused) v.pause(); if (!v.seeking) v.currentTime = me.seeks ? T : Math.max(T, v.currentTime - .08); }
    return true;
  };
  v.tick(); me.say(); soon.observe(v); near.observe(v); return me;
});
all('.fold video').forEach(v => near.observe(v));

// ---- The film: everything that moves with the scroll ----
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, out = x => 1 - Math.pow(1 - clamp(x), 3), mix = (a, b, x) => a + (b - a) * x, part = (p, a, b) => clamp((p - a) / (b - a));
const chapters = all('.chapter'), skies = all('.skies > .sky'), screens = all('.hold .phone > img, .hold .phone > video'), times = all('.clock a'), beads = all('.line i'), line = one('.line'), orb = $('orb'), walk = one('.walk');
const links = all('#menu a').map(a => ({ a, part: one(a.hash) })).sort((x, y) => x.part.compareDocumentPosition(y.part) & 4 ? -1 : 1);
const open_ = $('open'), openTell = one('#open .tell'), openLens = one('#open .lens'), openPhone = one('#open .phone'), spoken = $('spoken'), says = all('.spoken').map(el => ({ el, words: all('i', el) }));
const pieces = $('widgets'), tiles = all('.tiles li', pieces), pLens = one('.lens', pieces), black = one('.black', pieces), lineA = one('.line-a', pieces), lineB = one('.line-b', pieces), wrists = one('.wrists', pieces), wrist = one('.watch', pieces), counts = all('.case img', pieces), sats = all('.sat', pieces), crown = one('.crown', pieces);
// ---- At your own pace: the hills of thread from the Watch, as wide as the page. One line for each count, gold at 33. ----
const hills = one('.hills'), pace = stories.find(m => m.s.id === 'pace'), beatsAt = hills ? hills.dataset.beats.split(',').map(Number) : []; let hillsWas = '';
function land(lines, gold, up) {
  if (!hills) return; const w = hills.clientWidth, h = hills.clientHeight, r = Math.min(2, devicePixelRatio || 1), key = [w, h, lines.toFixed(2), gold.toFixed(2), up.toFixed(2)].join(); if (key === hillsWas || !w) return; hillsWas = key;
  if (hills.width !== Math.round(w * r)) { hills.width = Math.round(w * r); hills.height = Math.round(h * r); }
  const c = hills.getContext('2d'), n = Math.max(48, Math.round(w / 14)), bell = (u, m, s) => Math.exp(-(((u - m) / s) ** 2)); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
  for (let i = 0; i < 33; i++) {
    const o = clamp(lines - i); if (!o) break;
    const d = i / 32, base = h * (.34 + .7 * d ** 1.3), tall = h * (.3 - .13 * d) * (.86 + up * .14 * (1 - d * .5)), eleven = (i + 1) % 11 === 0, g = clamp(gold * 1.8 - (1 - d) * .8), to = Math.ceil(n * o);
    const at = u => base - tall * (bell(u, .24 + .1 * Math.sin(d * 4.2 + .3), .14) + 1.05 * bell(u, .74 - .1 * Math.sin(d * 5.1), .17) + .12 * Math.sin(u * 13 + d * 7));
    c.beginPath(); for (let k = 0; k <= to; k++) c[k ? 'lineTo' : 'moveTo'](k / n * w, at(k / n));
    c.save(); c.lineTo(to / n * w, h + 9); c.lineTo(0, h + 9); c.fillStyle = '#0B0906'; c.fill(); c.restore();
    c.beginPath(); for (let k = 0; k <= to; k++) c[k ? 'lineTo' : 'moveTo'](k / n * w, at(k / n));
    const q = eleven ? 1 : g; c.strokeStyle = `rgba(${mix(251, 229, q)},${mix(240, 174, q)},${mix(222, 80, q)},${mix(.22 + d * .4, .85, q)})`; c.lineWidth = (.8 + d * 1.1) * (eleven ? 1.3 : 1); c.stroke();
  }
}
let H = innerHeight, W = innerWidth, M = {}, shown = -1;
// The day as a way: a line through its six times. The light line answers the scroll at once, the sun follows with the sky, and is the moon at night.
const track = one('.track'), [wayP, aheadP, doneP] = all('path', track), stops = all(':scope > circle', track), traveller = one('.traveller', track); let way = null, wayWas = '';
function layWay() {
  const nav = track.parentNode, mid = times.map(a => [a.offsetLeft + a.offsetWidth / 2, a.offsetTop + a.offsetHeight / 2]), n = mid.length - 1, across = W <= 900; if (!nav.offsetWidth) { way = null; return; }
  way = p => { const k = Math.min(n - 1, Math.floor(p)), f = p - k, a = mid[k], b = mid[k + 1], lift = Math.sin(p / n * Math.PI); return across ? [mix(a[0], b[0], f), 28 - lift * 18] : [30 - lift * 20, mix(a[1], b[1], f)]; };
  way.n = n; wayP.setAttribute('d', drawn(n)); stops.forEach((c, i) => { const [x, y] = way(i); c.setAttribute('cx', x); c.setAttribute('cy', y); }); wayWas = '';
}
const drawn = p => { let d = ''; const m = Math.max(1, Math.ceil(p * 10)); for (let i = 0; i <= m; i++) d += (i ? 'L' : 'M') + way(p * i / m).map(v => v.toFixed(1)).join(' '); return d; };
const along = q => q < 1.45 ? Math.max(0, q) / 1.45 : Math.min(way.n, q - .45);   // it reaches a time just as that time's words come
function travel(q, goal) {
  if (!way) return; const p = along(q), g = Math.max(p, along(goal)), key = p.toFixed(3) + g.toFixed(3); if (key === wayWas) return; wayWas = key;
  doneP.setAttribute('d', drawn(p)); aheadP.setAttribute('d', drawn(g)); const [x, y] = way(p); traveller.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  traveller.classList.toggle('moon', p > 3.5); stops.forEach((c, i) => c.classList.toggle('past', i <= p + .02));
}
const topOf = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };   // where it stands before it sticks or moves
function measure() {
  H = innerHeight; W = innerWidth; root.classList.toggle('live', !still && H >= 560);
  const p = openPhone; let x = 0, y = 0; for (let e = p; e && e !== open_; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } const pin = one('.pin', open_);
  if (hills) { const home = wide() || !root.classList.contains('live') ? pace.pin : one('.screen', pace.s); if (hills.parentNode !== home) home.prepend(hills); }   // on a phone the hills stay with the Watch
  M = { open: open_.offsetHeight - H, px: pin.getBoundingClientRect().left + p.offsetLeft + p.offsetWidth / 2, py: y - topOf(open_) % 1 + p.offsetHeight / 2, pw: p.offsetWidth, ph: p.offsetHeight, walk: topOf(walk), walkH: walk.offsetHeight, ch: chapters.map(c => topOf(c) + c.offsetHeight / 2), spoken: topOf(spoken), spokenH: spoken.offsetHeight, pieces: topOf(pieces), piecesH: pieces.offsetHeight };
  if (W > 900) M.px = p.closest('.lens').offsetLeft + pin.offsetLeft + p.offsetWidth / 2; else M.px = W / 2;
  stories.forEach(m => { if (W > 900) { m.from = topOf(m.s); m.len = m.s.offsetHeight - 2 * H; } else { m.from = topOf(m.row) - 78 - Math.min(22, Math.max(10, H * .024)); m.len = m.run.offsetHeight || 1; } m.pw = m.lens.offsetWidth; m.ph = m.lens.offsetHeight; m.lt = topOf(m.lens) - topOf(m.s); m.fit = m.s.id === 'pace' ? 9 : Math.max(1, (H - 126) / m.ph); });
  layWay();
  // Where the page takes its time: from, length, and the fewest seconds to pass through it.
  says.forEach(s => { s.y = topOf(s.el); s.h = s.el.offsetHeight; });
  M.slow = [[0, M.open, 1.8], [M.walk, M.walkH - H, 18], ...says.map(s => [s.y, s.h - H, 3]), ...stories.map(m => [m.from, m.len, m.whole / 1.5]), [M.pieces, M.piecesH - H, 11]];
  pieces.style.setProperty('--ph', (W > 900 ? Math.min(H * .5, 480) : Math.min(H * .31, 370)) + 'px'); M.u = W > 900 ? Math.min(W * .112, H * .2) : Math.min(W * .205, H * .1); M.piecePh = W > 900 ? Math.min(H * .5, 480) : Math.min(H * .31, 370); pieces.style.setProperty('--u', M.u + 'px');
}
const spot = i => { const a = M.piecePh, u = M.u; if (W > 900) { const side = i % 4 < 2 ? -1 : 1, near_ = i % 4 === 1 || i % 4 === 2; return [side * (a * .23 + u * (near_ ? .72 : 1.84)), (i < 4 ? -1 : 1) * u * .56]; } return [(i % 4 - 1.5) * u * 1.12, (i < 4 ? -1 : 1) * (a / 2 + u * .5 + 14)]; };
const tells = chapters.map(c => one('.tell', c)), moonAt = u => {
  const moon = u > 3.5, p = moon ? clamp((u - 3.4) / 1.8) : clamp((u + .3) / 3.5), x = moon ? 30 + p * 36 : 8 + p * 52;
  orb.classList.toggle('moon', moon); orb.style.cssText = `--x:${x}%;--y:${moon ? 21 - p * 5 : 30 - Math.sin(p * Math.PI) * 14}%;--sun:${wide() ? (moon ? clamp((u - 3.5) * 3) : clamp((u + .45) * 3) * clamp((3.4 - u) * 3)) : 0}`;
};
// In the film each moment has its stretch of scroll: the old words go, the sky turns, the iPhone changes with it, the new words come, and it rests.
// What is seen walks behind the scroll at its own calm pace, so a flick never makes it jump.
let dayQ = null;
function dayFilm(y, dt) {
  const n = chapters.length, goal = clamp((y - M.walk) / (M.walkH - H)) * n;
  if (dayQ === null || y < M.walk - H || y > M.walk + M.walkH) dayQ = goal;
  if (Math.abs(goal - dayQ) > 1.6) dayQ = goal - Math.sign(goal - dayQ) * 1;   // a jump from the menu shows only the last turn
  const pace = .3 + Math.max(0, Math.abs(goal - dayQ) - .7) * .5, step = (goal - dayQ) * Math.min(1, dt * 3.2);
  dayQ += Math.max(-dt * pace, Math.min(dt * pace, step)); const moving = Math.abs(goal - dayQ) > .002; if (!moving) dayQ = goal;
  const q = dayQ, k = Math.min(n - 1, Math.floor(q)), f = q - k, first = k === 0;
  const sky = first ? 1 : ease(part(f, 0, .66)), shot = first ? 1 : ease(part(f, .2, .68)), go = first ? 1 : ease(part(f, 0, .24)), come = first ? 1 : ease(part(f, .46, .74)), now = shot > .5 ? k : k - 1;
  skies.forEach((s, i) => { if (i > 1) s.style.opacity = i - 1 < k ? 1 : i - 1 === k ? sky : 0; });
  screens.forEach((s, i) => { s.style.opacity = i === k ? shot : i === k - 1 && shot < 1 ? 1 : 0; });
  tells.forEach((t, i) => { const o = i === k ? come : i === k - 1 ? 1 - go : 0; t.style.opacity = o; t.style.transform = `translate3d(0,${i === k ? (1 - come) * 26 : -go * 18}px,0)`; t.style.visibility = o ? 'visible' : 'hidden'; });
  on(times, i => i === now); on(chapters, i => i === now);
  travel(q, goal);
  const inside = y > M.walk - H * .7 && y < M.walk + M.walkH; if ((inside ? now : -1) !== shown) { shown = inside ? now : -1; top_(screens, shown); }
  moonAt(q ? k - 1 + sky : -1 + ease(part(y, M.walk - H * .9, M.walk)));
  if (!k) tells[0].style.opacity = ease(part(y, M.walk - H * .55, M.walk - H * .08)); return moving;
}
function dayAt(y, dt) {
  if (live()) return dayFilm(y, dt);
  const n = chapters.length; let k, u;
  if (wide()) { const mid = y + H / 2; k = 0; M.ch.forEach((c, i) => { if (Math.abs(c - mid) < Math.abs(M.ch[k] - mid)) k = i; }); u = -1; M.ch.forEach((c, i) => { if (c <= mid) u = i + (i < n - 1 ? clamp((mid - c) / (M.ch[i + 1] - c)) : 0); }); if (u < 0) u = clamp(1 - (M.ch[0] - mid) / H) - 1; }
  else { const p = clamp((y + 84 - M.walk) / (M.walkH - H * 1.35)) * n; k = Math.min(n - 1, Math.floor(p)); u = p - .5; }
  on(chapters, i => i === k); on(times, i => i === k); on(screens, i => i === k); travel(k ? k + .45 : 0, 0);
  const inside = y > M.walk - H * .7 && y < M.walk + M.walkH; if ((inside ? k : -1) !== shown) { shown = inside ? k : -1; top_(screens, shown); }
  for (let i = 1; i < n; i++) skies[i + 1].style.opacity = ease(clamp((u - (i - .75)) / .6));
  moonAt(u);
}
let shownP = 0;
function draw(y, dt = .016) {
  const film = live();
  let here = null; links.forEach(l => { if (l.part.getBoundingClientRect().top < H * .4) here = l; }); links.forEach(l => l === here ? l.a.setAttribute('aria-current', 'true') : l.a.removeAttribute('aria-current')); $('chapters').classList.toggle('here', !!here?.a.closest('#panel'));
  let moving = false;
  if (y < M.spoken + H) {
    if (dayAt(y, dt)) moving = true;
    if (film) {   // glide to the middle, come closer, and go through the painted sky
      const p = clamp(y / M.open), a = ease(part(p, .02, .38)), z = ease(part(p, .22, .9)), big = Math.max(W * 1.15 / M.pw, H * 1.15 / (M.ph * .25)), s = Math.pow(big, z), fy = -.25 * M.ph;
      openTell.style.cssText = `transform:translate3d(${wide() ? -a * 90 : 0}px,${wide() ? 0 : -a * 70}px,0);opacity:${1 - part(p, .05, .3)};visibility:${p > .32 ? 'hidden' : 'visible'}`;
      const dx = (W / 2 - M.px) * a, dy = (H / 2 - M.py) * a;
      openLens.style.cssText = `transform:translate3d(${dx}px,${dy + (-fy * s) * z}px,0) scale(${s});opacity:${1 - ease(part(p, .5, .74))};visibility:${p > .75 ? 'hidden' : 'visible'}`;
      skies[1].style.opacity = ease(part(p, .68, .94));
    } else skies[1].style.opacity = clamp((y - H * .3) / (H * .5));
  }
  if (film) for (const s of says) if (Math.abs(y - s.y) < s.h + H) { const p = part(y, s.y - H * .35, s.y + s.h - H * 1.3) * s.words.length; s.words.forEach((w, i) => w.style.setProperty('--o', mix(.13, 1, clamp(p - i)))); }
  if (film) stories.forEach(m => {
    if (y < m.from - H * 1.2 || y > m.from + m.len + H * 1.6) { m.auto = 0; if (!m.v.paused) m.v.pause(); return; }
    if (m.auto) { moving = true; if (m.v.currentTime >= m.auto - .06 || m.v.ended) { m.auto = 0; m.v.pause(); } } else if (m.follow(clamp((y - m.from) / m.len) * (m.whole - .04))) moving = true;
    m.v.tick(); m.say(); const t = m.v.currentTime, k = m.k;
    if (!wide()) { m.lens.style.transform = ''; m.pin.style.transform = ''; m.pin.style.setProperty('--dim', 0); return; }
    const was = k ? m.cam[k - 1] : [1, 50, 50], to = m.cam[k], q = ease((t - m.at[k][0]) / Math.min(1.3, (m.at[k][1] - m.at[k][0]) * .7)), s = Math.min(m.fit, mix(was[0], to[0], q));
    let up = (mix(was[2], to[2], q) / 100 - .5) * m.ph * (1 - s); const grown = m.ph * (s - 1) / 2;   // the iPhone comes closer, but stays whole and clear of the header
    if (m.fit < 9) up = Math.max(110 - m.lt + grown, Math.min(H - 16 - m.lt - m.ph - grown, up));
    m.lens.style.transform = `translate3d(${(mix(was[1], to[1], q) / 100 - .5) * m.pw * (1 - s)}px,${up}px,0) scale(${s})`;
    const c = part(y, m.from + m.len, m.from + m.len + H); m.pin.style.transform = c ? `scale(${1 - c * .07})` : ''; m.pin.style.setProperty('--dim', c * .5);
  });
  if (pace) {
    const t = film ? pace.v.currentTime : pace.whole, near_ = !film || (y > pace.from - H * 1.3 && y < pace.from + pace.len + H * 1.3);
    if (near_) { let n = 0, a = 0; for (const b of beatsAt) if (t >= b) { n++; a = b; } const next = beatsAt[n] ?? a + 1.2, q = n ? clamp((t - a) / Math.min(.9, next - a)) : 1; pace.s.style.setProperty('--b', n ? q : 1);
      const swell = .5 - .5 * Math.cos((n ? clamp((t - a) / (next - a)) : 0) * Math.PI * 2), laid = clamp((t - a) / .5), turn = n === 34 && t - a < .6;
      if (n < 34 || turn) land(n ? Math.min(33, n) - (turn ? 0 : 1 - laid) : 0, clamp((t - beatsAt[32]) / 1.3), n > 32 ? 1 : swell); else land(n - 34 + laid, 0, swell);
      hills.style.opacity = turn ? 1 - (t - a) / .6 : ''; }
  }
  if (film && Math.abs(y - M.pieces) < M.piecesH + H) {   // the widgets come out one by one; then the Watch, and its Crown counts to 33
    const goal = clamp((y - M.pieces + H * .25) / (M.piecesH - H * .9)); shownP += Math.max(-dt * .16, Math.min(dt * .13, goal - shownP)); if (Math.abs(goal - shownP) > .0005) moving = true; else shownP = goal;
    const p = shownP, away = ease(part(p, .47, .59));
    tiles.forEach((t, i) => { const q = ease(part(p, .05 + i * .036, .19 + i * .036)), [x, yy] = spot(i), g = q * (1 + away * .9); t.style.cssText = `transform:translate3d(${x * g}px,${yy * g}px,0) scale(${mix(.3, 1, q) * (1 - away * .15)});opacity:${clamp(q * 2.5) * (1 - part(p, .48, .57))}`; });
    pLens.style.cssText = `transform:scale(${mix(1, .82, away)});opacity:${1 - part(p, .49, .57)}`; black.style.opacity = ease(part(p, .47, .6));
    lineA.style.cssText = `opacity:${part(p, .02, .06) * (1 - part(p, .47, .52))};visibility:${p > .53 ? 'hidden' : 'visible'}`;
    lineB.style.cssText = `opacity:${part(p, .6, .67)};transform:translate3d(0,${mix(24, 0, ease(part(p, .6, .68)))}px,0);visibility:${p < .59 ? 'hidden' : 'visible'}`;
    const w = ease(part(p, .57, .69)), side = ease(part(p, .67, .77)), f = part(p, .72, .93), n = Math.min(9, Math.floor(f * 10));
    wrists.style.cssText = `opacity:${part(p, .57, .63)};--gold:${n === 9 ? 1 : 0}`; wrist.style.transform = `translate3d(0,${mix(70, 0, w)}px,0) scale(${mix(.72, 1, w)})`;
    sats.forEach((x, i) => { x.style.cssText = `opacity:${side};transform:translate3d(${(i ? -1 : 1) * mix(wide() ? 150 : 40, 0, side)}px,0,0) scale(${mix(.8, 1, side)})`; });
    on(counts, i => i === n); crown.style.setProperty('--turn', -f * 90 + 'px');
  }
  const r = line.getBoundingClientRect(); if (r.top < H && r.bottom > 0) { const m = stories.find(x => x.s.id === 'fasts'), p = film ? clamp(m.v.currentTime / m.whole * 1.1) : still ? 1 : clamp((H * .92 - r.top) / (H * .42)), n = Math.round(p * beads.length); line.style.setProperty('--p', p); on(beads, i => i < n); $('left').textContent = beads.length - n; $('leftword').textContent = n === 8 ? 'left, and Ramadan has not begun' : n === 7 ? 'fast left' : 'fasts left'; }
  return moving;
}
// ---- Sound, only when asked for. The app's own wind, sea and night, very low, and now and then one soft touch. Silent beside the Quran. ----
const sound = $('sound'), heard = { at: 0, sun: -1, step: '', watch: -1, round: false }; let air = null;
const soft = (hz, much, long) => {   // a felt touch: it swells in and fades, with nothing sharp in it
  if (!air || air.ctx.state !== 'running') return; const c = air.ctx, t = c.currentTime + .01;
  [[1, 1], [2.01, .16]].forEach(([k, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(much * a, t + .028); g.gain.exponentialRampToValueAtTime(.0001, t + long / Math.sqrt(k)); o.connect(g).connect(air.veil); o.start(t); o.stop(t + long + .05); });
};
const touch = (hz = 392, much = .035, long = .5) => { const now = performance.now(); if (now - heard.at < 420) return; heard.at = now; soft(hz, much, long); };   // never two in a row
function wantAir() {   // which air belongs to what is on the screen
  if (y < M.spoken - H * .5) return dayQ > 3.6 && y > M.walk ? ['night', .8] : ['wind', 1];
  const m = stories.find(m => y > m.from - H * .5 && y < m.from + m.len + H * .5), id = m && m.s.id;
  if (id === 'rakah' || id === 'finish') return ['', 0]; if (id === 'rest') return ['sea', .9]; if (id === 'pace') return ['night', .45];
  if (Math.abs(y + H / 2 - M.pieces - M.piecesH / 2) < M.piecesH / 2) return ['sea', .6];
  return y > document.documentElement.scrollHeight - H * 2.2 ? ['night', .8] : ['wind', .5];
}
async function breathe(name) {   // one loop, its end folded into its beginning
  if (air.loops[name]) return; const g = air.ctx.createGain(); g.gain.value = 0; g.connect(air.main); air.loops[name] = g;
  try { const b = await air.ctx.decodeAudioData(await (await fetch(`sound/${name}.m4a`)).arrayBuffer()), fold = 4; let at = air.ctx.currentTime;
    const next = () => { while (at < air.ctx.currentTime + 12) { const s = air.ctx.createBufferSource(), f = air.ctx.createGain(); s.buffer = b; f.gain.setValueAtTime(0, at); f.gain.linearRampToValueAtTime(1, at + fold); f.gain.setValueAtTime(1, at + b.duration - fold); f.gain.linearRampToValueAtTime(0, at + b.duration); s.connect(f).connect(g); s.start(at); at += b.duration - fold; } };
    next(); setInterval(() => air.ctx.state === 'running' && next(), 4000);
  } catch { delete air.loops[name]; }
}
function hear() {
  if (!air || air.ctx.state !== 'running' || !air.on) return;
  const [name, much] = wantAir(); if (name + much !== air.now) { air.now = name + much; if (name) breathe(name); const t = air.ctx.currentTime; for (const k in air.loops) air.loops[k].gain.setTargetAtTime(k === name ? much : 0, t, 1.1); }
  if (!live()) return;
  if (y < M.spoken && dayQ !== null && way) { const k = Math.floor(along(dayQ) + .02); if (k !== heard.sun) { if (heard.sun >= 0 && y > M.walk) touch([262, 294, 330, 294, 262, 220][k], .04, 1.1); heard.sun = k; } }
  const m = stories.find(m => y > m.from && y < m.from + m.len); if (m && m.s.id !== 'rakah' && m.s.id !== 'finish') {
    const step = m.s.id + m.k; if (step !== heard.step) { if (heard.step.startsWith(m.s.id) && m.s.id !== 'pace') touch(330, .022, .45); heard.step = step; }
    if (m === pace) { const t = m.v.currentTime, n = beatsAt.filter(b => b <= t).length, full = n >= 33; if (n !== heard.watch) { if (n > heard.watch) { if (full && !heard.round) { soft(220, .045, 2.6); soft(330, .02, 2.2); heard.at = performance.now(); } else if (n < 7 || n > 33) touch(196, .04, .38); } heard.watch = n; heard.round = full; } }
  }
}
const lines = yes => one('path', sound).setAttribute('d', yes ? 'M2 6v4M7 3v10M12 5v6M17 1.5v13M22 6v4' : 'M2 8v0M7 8v0M12 8v0M17 8v0M22 8v0');
sound.onclick = async () => {
  const yes = sound.getAttribute('aria-pressed') !== 'true'; sound.setAttribute('aria-pressed', yes); one('span', sound).textContent = yes ? 'Listening' : 'Listen'; lines(yes);
  if (!air) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ctx = new A(), main = ctx.createGain(), veil = ctx.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = 900; main.gain.value = 0; veil.connect(main); main.connect(ctx.destination); air = { ctx, main, veil, loops: {}, now: '' }; }
  air.on = yes; if (yes) await air.ctx.resume(); air.main.gain.setTargetAtTime(yes ? .4 : 0, air.ctx.currentTime, yes ? .7 : .25);
  if (yes) { hear(); soft(262, .04, 1.2); } else setTimeout(() => !air.on && air.ctx.suspend(), 1400);
};
document.addEventListener('visibilitychange', () => { if (air && air.on) document.hidden ? air.ctx.suspend() : air.ctx.resume(); });
document.addEventListener('click', e => { if (air?.on && e.target.closest('button, summary, a') && !e.target.closest('#sound, #count, .film')) touch(294, .02, .3); });
setTimeout(() => sound.classList.add('named'), 2600); setTimeout(() => sound.classList.remove('named'), 7600);   // says its name once, then steps back
// One loop, awake only while something moves. With a wheel or trackpad the page keeps its own pace: a hard swipe never rushes a scene.
let y = scrollY, awake = false, last = 0, pos = 0, want = 0, own = false;
const jump = to => scrollTo({ top: to, behavior: 'instant' }), handed = matchMedia('(hover:hover) and (pointer:fine)');
function wheelStep(dt) {
  if (Math.abs(scrollY - pos) > 3) { own = false; return; }   // the scrollbar, a key or a link has moved the page
  let move = want * (1 - Math.exp(-dt * 13)); const down = move > 0;
  for (const [from, len, secs] of M.slow) {
    const a = down ? from : from + len, before = down ? pos < a - .5 : pos > a + .5, inside = pos >= from - .5 && pos <= from + len + .5 && (down ? pos < from + len - .5 : pos > from + .5), cap = len / secs;
    if (before && (down ? pos + move > a : pos + move < a)) { want = Math.sign(want) * Math.min(Math.abs(want), cap * .2); move = a - pos; break; }
    if (inside) { want = Math.sign(want) * Math.min(Math.abs(want), cap * .3); move = Math.sign(move) * Math.min(Math.abs(move), cap * dt); break; }
  }
  want -= move; pos = Math.max(0, Math.min(document.documentElement.scrollHeight - H, pos + move)); jump(pos); if (Math.abs(want) < .5) own = false;
}
const loop = now => {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const m = stories.find(x => x.auto); if (m) { own = false; jump(pos = m.from + m.v.currentTime / (m.whole - .04) * m.len); } else if (own) wheelStep(dt);
  const d = scrollY - y; y = own || m || Math.abs(d) < .4 || Math.abs(d) > H * 3 || !live() ? scrollY : y + d * .3;
  const more = draw(y, dt); hear();
  if (more || own || y !== scrollY) requestAnimationFrame(loop); else awake = false;
};
const wake = () => { if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(loop); } }, rest = () => stories.forEach(m => { if (m.auto) { m.auto = 0; m.v.pause(); m.say(); } });
addEventListener('wheel', e => {
  if (!live() || !handed.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault(); rest(); const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1);
  if (!own) { own = true; pos = scrollY; want = 0; } if (d * want < 0) want = 0; want += d; wake();
}, { passive: false });
addEventListener('touchmove', rest, { passive: true }); addEventListener('keydown', e => { if (/Arrow|Page|Home|End/.test(e.key)) rest(); });
let lastW = 0; const again_ = () => { if (innerWidth === lastW && Math.abs(innerHeight - H) < 130 && innerWidth < 900) return; lastW = innerWidth; measure(); draw(y = scrollY); };   // a phone's own bars may come and go without a jump
addEventListener('scroll', wake, { passive: true }); addEventListener('resize', again_); addEventListener('load', () => { measure(); draw(y = scrollY); }); again_();
new ResizeObserver(() => { measure(); wake(); }).observe($('main'));

// Cards and titles below the film rise as they come into view.
if (live()) { const seen = new IntersectionObserver(l => l.forEach(({ target: t, isIntersecting: yes }) => { if (yes) { t.classList.add('seen'); seen.unobserve(t); } }), { rootMargin: '0px 0px -8% 0px' }); all('.first .top, .first li, .duel .top, .duel .pick, .all .top, .plate, .card, .films .top, .film, .price h2, .lists > div, .plans div, .ask h2, .ask details, footer h2').forEach(t => { t.classList.add('rise'); t.style.setProperty('--i', [...t.parentElement.children].filter(x => x.tagName === t.tagName).indexOf(t) % 4); seen.observe(t); }); }
// Links into the day: on a phone its moments share one place on the screen.
all('a[href^="#c"]').forEach(a => a.addEventListener('click', e => { const i = +a.hash.slice(2) - 1; if (isNaN(i) || a.hash === '#care') return; e.preventDefault(); const n = chapters.length; scrollTo({ top: live() ? M.walk + (i + .84) / n * (M.walkH - H) : wide() ? M.ch[i] - H / 2 : M.walk - 84 + (i + .4) / n * (M.walkH - H * 1.35), behavior: still ? 'auto' : 'smooth' }); }));

// ---- Lists that open, and the tabs above them. ----
all('.pick').forEach(p => {
  const items = all('.item', p), piles = all('.stage .phone, .plate .phone', p).map(x => all(':scope > img, :scope > video, :scope > .mock', x));
  const open = k => { on(items, i => i === k); items.forEach((x, i) => one('button', x).setAttribute('aria-expanded', i === k)); piles.forEach(l => { on(l, i => i === k); if (wide()) top_(l, k); }); };
  items.forEach((item, k) => one('button', item).onclick = () => {
    open(k); if (!wide()) setTimeout(() => { const y = item.getBoundingClientRect().top; if (y < 80) scrollBy({ top: y - 90, behavior: still ? 'auto' : 'smooth' }); }, 420);
  });
});
const tabs = all('[role=tab]'), openTab = (tab, focus) => { tabs.forEach(t => { const yes = t === tab; t.setAttribute('aria-selected', yes); t.tabIndex = yes ? 0 : -1; $(t.getAttribute('aria-controls')).hidden = !yes; }); if (focus) tab.focus(); };
tabs.forEach((t, i) => { t.onclick = () => openTab(t); t.onkeydown = e => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); openTab(tabs[(to + tabs.length) % tabs.length], true); } }; });
openTab(tabs[0]);

// ---- Films: one at a time, with sound. ----
const films = all('.film');
films.forEach(f => { const v = one('video', f), b = one('button', f), name = one('h3', f).textContent;
  b.onclick = () => { if (v.paused) { films.forEach(x => x !== f && one('video', x).pause()); v.play(); } else v.pause(); };
  v.onplay = v.onpause = () => { if (air?.on) air.main.gain.setTargetAtTime(v.paused ? .4 : 0, air.ctx.currentTime, .4); b.classList.toggle('playing', !v.paused); b.setAttribute('aria-label', (v.paused ? 'Play' : 'Pause') + ' the film ' + name); };
  v.onended = () => { v.load(); b.classList.remove('playing'); b.setAttribute('aria-label', 'Play the film ' + name); };
});

all('.task').forEach(t => t.onclick = () => t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true'));
const chaptersOf = $('chapters'), panel = yes => chaptersOf.setAttribute('aria-expanded', yes);
chaptersOf.onclick = () => panel(chaptersOf.getAttribute('aria-expanded') !== 'true');
one('#menu').addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('#panel, #chapters')) panel(false); });
const burger = $('burger'), menu = yes => { if (!yes) panel(false); document.documentElement.classList.toggle('menu', yes); burger.setAttribute('aria-expanded', yes); burger.setAttribute('aria-label', yes ? 'Close the menu' : 'Menu'); };
burger.onclick = () => menu(burger.getAttribute('aria-expanded') !== 'true');
all('#menu a').forEach(a => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && chaptersOf.getAttribute('aria-expanded') === 'true') { panel(false); chaptersOf.focus(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { menu(false); burger.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.bar')) menu(false); });

// ---- Tap to count, as in the app: the light rises, and 33 is a full round. ----
let n = 0; const button = $('count'), figures = all('.n', button);
button.onclick = () => {
  n = n >= 33 ? 1 : n + 1; figures.forEach(f => f.textContent = n); button.style.setProperty('--k', n / 33);
  if (navigator.vibrate) navigator.vibrate(n === 33 ? [30, 60, 30] : n % 11 ? 8 : 22);
  if (air?.on) n === 33 ? soft(220, .045, 2.4) : soft(196, .035, .34);
  $('hint').textContent = n === 33 ? '33. One round is done. Tap to begin the next.' : 'On an iPhone you feel each count.';
  if (n % 11 === 0) $('said').textContent = n + ' of 33';
};
