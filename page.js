// The sky at the top is the one outside: it follows the visitor's own clock.
const $ = id => document.getElementById(id), one = (q, el = document) => el.querySelector(q), all = (q, el = document) => [...el.querySelectorAll(q)];
const now = new Date(), h = now.getHours() + now.getMinutes() / 60;
const hours = [[5, 'last_third'], [7.5, 'fajr'], [9, 'sunrise'], [11.5, 'duha'], [14, 'dhuhr'], [15.7, 'asr'], [16.6, 'sunset'], [17.2, 'maghrib'], [18.2, 'crescent'], [23, 'isha'], [25, 'last_third']];
const asked = new URLSearchParams(location.search).get('sky'), outside = hours.some(x => x[1] === asked) ? asked : hours.find(x => h < x[0])[1];
// The iPhone at the top shows the same hour as the sky around it.
const FACE = { last_third: 'isha', fajr: 'fajr', sunrise: 'fajr', duha: 'dhuhr', dhuhr: 'dhuhr', asr: 'asr', sunset: 'asr', maghrib: 'today', crescent: 'today', isha: 'isha' }, SCREENS = { fajr: 'img/n-fajr.webp?v=17a6bb68', dhuhr: 'img/n-dhuhr.webp?v=13d1d1af', asr: 'img/n-asr.webp?v=c34aad06', isha: 'img/n-isha.webp?v=8f17f120' }, SAID = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', isha: 'Isha' };
{ const x = one('#open .phone img'), f = FACE[outside], there = () => x.classList.add('there'); if (SCREENS[f]) { x.style.background = 'none'; x.src = SCREENS[f]; x.alt = x.alt.replace('Maghrib', SAID[f]); x.decode().then(there, there); } else there(); }
const clamp = x => Math.min(1, Math.max(0, x)), on = (list, test) => list.forEach((x, i) => x.classList.toggle('on', test(i))), wide = () => innerWidth > 900;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Pictures come before you do: three screens ahead, so an iPhone is never empty when it arrives. Its tiny picture stands in until then. ----
const ahead = new IntersectionObserver(l => l.forEach(({ target: x, isIntersecting: yes }) => { if (!yes) return; ahead.unobserve(x); bring(x); }), { rootMargin: '320% 50%' });
const bring = x => { if (x.dataset.poster) { x.poster = x.dataset.poster; delete x.dataset.poster; } else { x.fetchPriority = 'high'; x.loading = 'eager'; } };
const fetchSoon = () => all('img[loading=lazy], video[data-poster]').forEach(x => ahead.observe(x));
document.readyState === 'complete' ? fetchSoon() : addEventListener('load', fetchSoon);

// ---- Clips. A soft dot shows where a finger taps. ----
const SLOW = .8, BREATH = 1100;   // clips run a little slower than life, and rest after each step, so there is time to read
const play = v => { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); };
all('video[data-taps]').forEach(v => {
  const dot = Object.assign(document.createElement('i'), { className: 'finger' }), list = v.dataset.taps.split(';').map(t => t.split(',').map(Number)); let last = 0;
  v.taps = () => { const t = v.currentTime; for (const [at, x, y] of list) if (last < at - .3 && t >= at - .3 && t < at + .4) { v.after(dot); dot.style.cssText = `left:${x}%;top:${y}%`; dot.classList.remove('tap'); void dot.offsetWidth; dot.classList.add('tap'); } last = t; };
});
const watch = v => { const f = () => { v.taps?.(); v.tick?.(); if (!v.paused) requestAnimationFrame(f); }; v.addEventListener('play', f); v.addEventListener('seeked', () => v.tick?.()); };
all('.phone video, .case video').forEach(v => { v.defaultPlaybackRate = v.playbackRate = SLOW; watch(v); });
// In a pile of pictures only the one on top plays, from its beginning.
const top_ = (list, k) => list.forEach((x, i) => { if (x.tagName !== 'VIDEO') return; if (i === k && !still) { x.currentTime = 0; play(x); } else x.pause(); });

// A clip streams: it plays while it still comes, and a step is asked for by itself. Only the next one gets ready, and only
// after the pictures around it, so that they never wait for it.
const ready = v => v.ready ||= new Promise(done => { if (v.readyState >= 2) return done(); v.addEventListener('loadeddata', done, { once: true }); v.addEventListener('error', done, { once: true }); v.preload = 'auto'; v.load(); });
const calm = () => Promise.all(all('img').filter(x => x.loading !== 'lazy' && !x.complete).map(x => new Promise(done => { x.addEventListener('load', done, { once: true }); x.addEventListener('error', done, { once: true }); setTimeout(done, 4000); })));
const soon = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: yes }) => { if (yes) { soon.unobserve(v); calm().then(() => ready(v)); } }), { rootMargin: '110% 0px' });

// ---- Stories. Nothing waits for the scroll: a clip plays by itself as it comes into view, and its steps light up in time. ----
const root = document.documentElement, live = () => root.classList.contains('live');
const near = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: yes }) => { if (v.tick && live()) return; if (!yes) v.pause(); else if (!still && !v.stopped && !v.ended) (v.tick ? ready(v) : Promise.resolve()).then(() => { const r = v.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && !v.stopped && v.paused) play(v); }); }), { threshold: .5 });
const stories = all('.story').map(s => {
  const v = one('.screen video', s), steps = all('.step', s), segs = all('.segs button', s), again = one('.again', s), word = one('span', again), icon = one('path', again), at = steps.map(b => [+b.dataset.at, +b.dataset.to]);
  const me = { held: -1, rest: 0, s, v, at, n: steps.length, whole: at.at(-1)[1], pin: one('.pin', s), lens: one('.lens', s), row: one('.film-row', s), run: one('.run', s), cam: steps.map(b => b.dataset.cam.split(',').map(Number)) };
  v.tick = () => {
    const t = v.currentTime; let k = 0; at.forEach(([a], i) => { if (t >= a - .02) k = i; }); me.k = k; if (me.held > k) me.held = -1;
    if (!v.paused && k < me.n - 1 && me.held < k && t >= at[k][1] - .07) { me.held = k; me.rest = setTimeout(() => { me.rest = 0; play(v); }, BREATH); v.pause(); }
    steps.forEach((b, i) => { const p = clamp((t - at[i][0]) / (at[i][1] - at[i][0] - .06)); b.style.setProperty('--k', i === k ? p : 0); segs[i].style.setProperty('--k', i < k ? 1 : i === k ? p : 0); if ((i === k) !== b.hasAttribute('aria-current')) i === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  };
  me.say = () => { const p = v.paused && !me.rest, w = p ? (v.ended ? 'Play again' : 'Play') : 'Pause'; if (word.textContent === w) return; word.textContent = w; icon.setAttribute('d', p ? 'M8 5.5v13l11-6.5z' : 'M7 5.5h3.6v13H7zM13.4 5.5H17v13h-3.6z'); };
  v.onplay = v.onpause = v.onended = () => { me.say(); v.tick(); wake(); };
  me.hush = () => { clearTimeout(me.rest); me.rest = 0; v.pause(); me.say(); };
  again.onclick = () => { if (!v.paused || me.rest) { v.stopped = true; me.hush(); } else { v.stopped = false; play(v); } };
  const pick = async i => { v.stopped = still; clearTimeout(me.rest); me.rest = 0; me.held = i - 1; await ready(v); v.currentTime = still ? at[i][1] - .4 : at[i][0] + .03; if (!still) v.play().catch(() => {}); };
  steps.forEach((b, i) => b.onclick = () => pick(i)); segs.forEach((b, i) => b.onclick = () => pick(i));
  v.tick(); me.say(); soon.observe(v); near.observe(v); return me;
});

// ---- The film: everything that moves with the scroll ----
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, out = x => 1 - Math.pow(1 - clamp(x), 3), mix = (a, b, x) => a + (b - a) * x, part = (p, a, b) => clamp((p - a) / (b - a));
const chapters = all('.chapter'), skies = all('.skies > .hour'), screens = all('.hold .phone > img, .hold .phone > video'), times = all('.clock a'), beads = all('.line i'), line = one('.line'), walk = one('.walk');
const links = all('#menu a').map(a => ({ a, part: one(a.hash) })).sort((x, y) => x.part.compareDocumentPosition(y.part) & 4 ? -1 : 1);
const open_ = $('open'), openTell = one('#open .tell'), openLens = one('#open .lens'), openPhone = one('#open .phone'), spoken = $('spoken'), says = all('.spoken').map(el => ({ el, words: all('i', el) }));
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
const pro = $('pro'), slide = one('.slide', pro), gives = one('.gives', pro), far = one('.far', pro);
let H = innerHeight, W = innerWidth, M = {}, shown = -1;
// The day as a way: a line through its six times. The light line answers the scroll at once, the sun follows with the sky, and is the moon at night.
const track = one('.track'), [wayP, aheadP, doneP] = all('path', track), stops = all(':scope > circle', track), traveller = one('.traveller', track); let way = null, wayWas = '';
const DUSK = 1.5;   // between the second and the third time of the day the sun becomes the moon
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
  traveller.classList.toggle('moon', p > DUSK); stops.forEach((c, i) => c.classList.toggle('past', i <= p + .02));
}
const topOf = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };   // where it stands before it sticks or moves
// The colour behind a phone's own bars: that of the scene at the foot of the screen. Each scene also goes on below the screen in its own colour.
let scenes = [], ground = ''; const inBar = one('meta[name=theme-color]');
function grounds() {
  const of = el => { const c = getComputedStyle(el).backgroundColor; return /, 0\)$|transparent/.test(c) ? '' : c; };
  scenes = all('main > section, main .paper > section, footer').map(el => { const pin = one(':scope > .pin', el), c = (el.id !== 'top' && pin && of(pin)) || of(el) || of(document.body); if (pin && el.classList.contains('story')) pin.style.boxShadow = live() ? `0 170px ${c}` : ''; return { y: topOf(el), c }; });
}
// At the very top a phone's own bar takes the colour the sky has there.
let above = ''; { const x = land_sky(), look = () => { try { const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); c.drawImage(x, 0, 0, x.naturalWidth, 6, 0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data, k = [.82, .83, .89]; above = `rgb(${[r, g, b].map((v, i) => Math.round(v * k[i])).join()})`; wake(); } catch {} }; x.addEventListener('load', look, { once: true }); }
function land_sky() { return one('.skies .hour .far-off'); }
function under(y) {
  let c = ''; for (const s of scenes) if (s.y <= y + H - 40) c = s.c; if (y < H && above) c = above; if (!c || c === ground) return;
  ground = c; root.style.backgroundColor = c; inBar.content = c;
}
function measure() {
  H = innerHeight; W = innerWidth; root.classList.toggle('live', !still && H >= 560);
  const p = openPhone; let x = 0, y = 0; for (let e = p; e && e !== open_; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } const pin = one('.pin', open_);
  if (hills) { const home = wide() || !root.classList.contains('live') ? pace.pin : one('.screen', pace.s); if (hills.parentNode !== home) home.prepend(hills); }   // on a phone the hills stay with the Watch
  openLens.style.transformOrigin = `${p.offsetLeft + p.offsetWidth / 2}px ${p.offsetTop + p.offsetHeight / 2}px`;
  M = { open: open_.offsetHeight - (live() && W <= 900 ? Math.max(H, pin.offsetHeight - 72) : H), px: pin.getBoundingClientRect().left + p.offsetLeft + p.offsetWidth / 2, py: y - topOf(open_) % 1 + p.offsetHeight / 2, pw: p.offsetWidth, ph: p.offsetHeight, walk: topOf(walk), walkH: walk.offsetHeight, ch: chapters.map(c => topOf(c) + c.offsetHeight / 2), spoken: topOf(spoken), spokenH: spoken.offsetHeight };
  if (W > 900) M.px = p.closest('.lens').offsetLeft + pin.offsetLeft + p.offsetWidth / 2; else M.px = W / 2;
  const row = live() && W > 900 && H >= 620; pro.classList.toggle('row', row);   // on a wide screen the page holds still while the cards of Pro pass by
  M.way = row ? Math.max(0, gives.scrollWidth - gives.clientWidth) : 0; slide.style.height = row ? `${H + M.way}px` : ''; if (!row) { gives.style.transform = ''; } M.slide = topOf(slide);
  stories.forEach(m => { if (W > 900) { m.from = topOf(m.s); m.len = m.s.offsetHeight - 2 * H; } else { m.from = topOf(m.row) - 78 - Math.min(22, Math.max(10, H * .024)); m.len = m.run.offsetHeight || 1; } m.pw = m.lens.offsetWidth; m.ph = m.lens.offsetHeight; m.lt = topOf(m.lens) - topOf(m.s); m.fit = m.s.id === 'pace' ? 9 : Math.max(1, (H - 126) / m.ph); });
  layWay(); grounds(); layLand();
  says.forEach(s => { s.y = topOf(s.el); s.h = s.el.offsetHeight; s.stop = s.y + s.h - one('.pin', s.el).offsetHeight - H * .04; });
  layStops();
}
const tells = chapters.map(c => one('.tell', c));
// ---- The land. One painted place, 2492 points wide with its horizon at 490, in three depths that pass at their own pace: the
// ground follows the camera, the far land less, the sky least. `cam` is where in the land one stands. ----
const LAND = 2492.4, MID = 1246, PLACES = { fajr: 1640, sunrise: 1500, duha: 1500, dhuhr: 1150, asr: 844, sunset: 844, maghrib: 844, crescent: 844, isha: 480, last_third: 1640 };
const land_ = skies.map(el => ({ el, sky: one('.far-off', el), lit: one('.lit', el), land: one('.land', el), ground: one('.ground', el), pic: one('.ground > img', el), sea: one('s', el) })), box = one('.skies');
let Z = 1, SKY = 0, camWas = ''; const SHADE = { isha: .6, last_third: .45, crescent: .85 };   // the darker the hour, the less shade its words need
const stand = (L, name) => { if (L.name === name) return; L.name = name; L.el.dataset.hour = name; L.here = false; const lit = name === 'last_third' ? '<img class="moon" src="img/moon/15.png?v=837bc665" alt="">' : /sunrise|sunset|maghrib/.test(name) ? '<i class="sun"></i>' : ''; if (L.lit.innerHTML !== lit) L.lit.innerHTML = lit; };
land_.forEach((L, i) => stand(L, i ? L.el.dataset.hour : outside));
const fetchLand = i => { const L = land_[i]; if (!L || L.here) return; L.here = true; const at = `img/land/${W <= 900 ? 'm-' : ''}${L.name}-`; const fine = W > 1200 && devicePixelRatio > 1.4 ? `img/land/x-${L.name}-` : at; L.sky.src = at + 'sky.webp'; L.land.src = fine + 'far.webp'; L.pic.src = fine + 'near.webp'; };
function layLand() {
  const small = W <= 900, over = small ? 72 : 0, h = small ? H : box.clientHeight; Z = small ? Math.max(h / 800, W / 560) : Math.max(h / 800, W / 1560); SKY = over + h * (small ? .56 : .60);
  land_.forEach(L => {
    const from = small ? PLACES[L.name] - 330 : 0, wide_ = small ? 660 : LAND, lay = (el, top, tall) => { el.style.cssText = `width:${wide_ * Z}px;height:${tall * Z}px;top:${SKY + (top - 490) * Z}px`; };
    if (L.small !== small) { L.small = small; L.here = false; }
    L.from = from; lay(L.sky, 0, 520); L.sky.style.top = '0'; L.sky.style.height = `${SKY + 30 * Z}px`; lay(L.land, 340, 460); lay(L.ground, 440, 600);
    L.sea.style.cssText = `left:${(470 - from) * Z}px;top:${80 * Z}px;width:${720 * Z}px;height:${290 * Z}px`; L.lit.style.cssText = `--z:${Z}px;top:${SKY}px;${L === land_[0] && live() && scrollY < 60 ? "opacity:0" : ""}`;
  });
  fetchLand(0); camWas = '';
}
function walkTo(cam, near = 0, sink = 0) {
  const key = cam.toFixed(1) + near.toFixed(3) + sink.toFixed(3) + skies.map(s => s.style.opacity).join(); if (key === camWas) return; camWas = key; box.style.setProperty('--shade', land_.reduce((s, L, i) => { const o = i ? +L.el.style.opacity : 1; return s * (1 - o) + (SHADE[L.name] ?? 1) * o; }, 0).toFixed(3)); const small = W <= 900, half = W / 2 / Z;
  let solid = 0; land_.forEach((L, i) => { if (i && L.el.style.opacity === '1') solid = i; });   // only the light one stands in and its two neighbours are kept ready
  land_.forEach((L, i) => {
    const gone = i < solid - 1 || i > solid + 1; L.el.style.visibility = gone ? 'hidden' : 'visible'; if (gone) return;
    const home = small ? PLACES[L.name] : MID, at = small ? home + Math.max(-1, Math.min(1, (cam - home) / 1200)) * (330 - half - 4) : Math.max(half, Math.min(LAND - half, cam)), x = d => W / 2 - (home + (at - home) * d - L.from) * Z;
    const put = (el, d, s) => { el.style.transform = `translate3d(${x(d)}px,0,0) scale(${s})`; el.style.transformOrigin = `${W / 2 - x(d)}px ${el === L.ground ? 50 * Z : el === L.land ? 150 * Z : 0}px`; };
    put(L.sky, .45, 1); put(L.land, .8, 1 + near * .015); put(L.ground, 1, 1 + near * .05);
    L.lit.style.transform = `translate3d(${x(.8)}px,0,0)`; L.lit.style.setProperty('--sink', i ? sink : 0); L.lit.style.setProperty('--from', L.from);
  });
}
const CAMS = [1180, 1640, 880, 700, 1500];
// In the film each moment has its stretch of scroll: the old words go, the sky turns, the iPhone changes with it, the new words come, and it rests.
// What is seen walks behind the scroll at its own calm pace, so a flick never makes it jump.
let dayQ = null;
function dayFilm(y, dt) {
  const n = chapters.length; let goal = clamp((y - M.walk) / (M.walkH - H)) * n; { const k = Math.floor(goal); if (k && k < n) goal = Math.max(goal, k + .76); }   // a turn once begun plays to its end: nothing rests half way
  if (dayQ === null || y < M.walk - H || y > M.walk + M.walkH) dayQ = goal;
  if (Math.abs(goal - dayQ) > 1.6) dayQ = goal - Math.sign(goal - dayQ) * 1;   // a jump from the menu shows only the last turn
  const pace = .85 + Math.max(0, Math.abs(goal - dayQ) - .8) * 1.6, step = (goal - dayQ) * Math.min(1, dt * 11);
  dayQ += Math.max(-dt * pace, Math.min(dt * pace, step)); const moving = Math.abs(goal - dayQ) > .002; if (!moving) dayQ = goal;
  const q = dayQ, k = Math.min(n - 1, Math.floor(q)), f = q - k, first = k === 0;
  const sky = first ? 1 : ease(part(f, 0, .66)), shot = first ? 1 : ease(part(f, .2, .68)), go = first ? 1 : ease(part(f, 0, .24)), come = first ? 1 : ease(part(f, .46, .74)), now = shot > .5 ? k : k - 1;
  skies.forEach((s, i) => { if (i > 1) s.style.opacity = i - 1 < k ? 1 : i - 1 === k ? sky : 0; });
  screens.forEach((s, i) => {   // the next screen slides over the last one, as in the app: never two seen through each other
    const comes = i === k, goes = i === k - 1 && shot < 1, x = comes ? (1 - shot) * 100 : goes ? -shot * 26 : 0;
    s.style.cssText = `opacity:${comes ? +(shot > 0) : +goes};z-index:${comes ? 2 : 1};transform:translate3d(${x}%,0,0);clip-path:${x ? `inset(0 ${Math.max(0, x)}% 0 ${Math.max(0, -x)}% round 15.4% / 7.08%)` : 'none'};filter:${goes ? `brightness(${1 - shot * .3})` : 'none'}`; });
  tells.forEach((t, i) => { const o = i === k ? come : i === k - 1 ? 1 - go : 0; t.style.opacity = o; t.style.transform = `translate3d(0,${i === k ? (1 - come) * 26 : -go * 18}px,0)`; t.style.visibility = o ? 'visible' : 'hidden'; });
  on(times, i => i === now); on(chapters, i => i === now);
  travel(q, goal);
  const inside = y > M.walk - H * .7 && y < M.walk + M.walkH; if ((inside ? now : -1) !== shown) { shown = inside ? now : -1; top_(screens, shown); }
  const u = q ? k + sky : ease(part(y, M.walk - H * .9, M.walk)), a = Math.floor(u), b = Math.min(n, a + 1), rest = q ? (f < .66 && !first ? 0 : (f - (first ? 0 : .66)) / (first ? 1 : .34)) : 0;
  // It never quite stands still: while one reads, it goes on a few steps.
  walkTo(mix(CAMS[a], CAMS[b], u - a) + (q - k - .5) * (k % 2 ? 46 : -46) * (q ? 1 : 0), clamp(f) + (k ? 0 : 0), k === 1 ? clamp(sky * .35 + rest * .65) : k > 1 ? 1 : 0);
  for (let i = 1; i <= n; i++) if (i <= k + 2 || y > M.walk - H * 3 && i <= 2) fetchLand(i);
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
  walkTo(mix(CAMS[Math.max(0, Math.floor(u) + 1)], CAMS[Math.min(n, Math.floor(u) + 2)] ?? CAMS[n], clamp(u - Math.floor(u))), 0, .4); for (let i = 0; i <= n; i++) fetchLand(i);
}
// The iPhone at the top opens like the app does: its paper slides down, and through the screen one sees the land the page stands in.
const face = one('#open .phone img'); let sheet = null, win, world, glassLand;
function through(p, s) {
  if (p < .02 || p > .975) { if (sheet) { sheet.hidden = win.hidden = true; face.style.cssText = face.dataset.css; } return; }
  if (!sheet) {
    face.dataset.css = face.style.cssText; sheet = face.cloneNode(); sheet.alt = ''; sheet.classList.add('there', 'sheet'); face.after(sheet);
    win = Object.assign(document.createElement('div'), { className: 'win', ariaHidden: 'true' }); world = document.createElement('div'); world.className = 'world'; world.append(land_[0].el.cloneNode(true)); win.append(world); face.before(win);
    glassLand = ['.far-off', '.lit', '.land', '.ground'].map(q => [one(q, world), one(q, land_[0].el)]);
  }
  if (sheet.src !== face.src) sheet.src = face.src;
  sheet.hidden = win.hidden = false; world.style.setProperty('--shade', box.style.getPropertyValue('--shade'));
  for (const [to, from] of glassLand) { if (to.style.cssText !== from.style.cssText) to.style.cssText = from.style.cssText; if (to.src !== from.src && from.src) to.src = from.src; }
  one('.ground > img', world).src !== land_[0].pic.src && (one('.ground > img', world).src = land_[0].pic.src);
  const down = ease(part(p, .12, .46)); face.style.cssText = `clip-path:inset(0 0 57.2% 0);-webkit-mask:linear-gradient(#000 ${43 - down * 30}%,#0000 43%);mask:linear-gradient(#000 ${43 - down * 30}%,#0000 43%);opacity:${1 - ease(part(p, .14, .36))};background:none`;
  sheet.style.cssText = `background:none;clip-path:inset(43.3% 0 ${down * 57}% 0 round 9% 9% 15.4% 15.4% / 4.1% 4.1% 7.08% 7.08%);transform:translate3d(0,${down * 57}%,0)`;
  const a = win.getBoundingClientRect(), b = box.getBoundingClientRect(); world.style.width = `${b.width}px`; world.style.height = `${b.height}px`; world.style.transform = `scale(${1 / s}) translate3d(${b.left - a.left}px,${b.top - a.top}px,0)`;
}
function draw(y, dt = .016) { under(y);
  const film = live();
  let here = null; links.forEach(l => { if (l.part.getBoundingClientRect().top < H * .4) here = l; }); links.forEach(l => l === here ? l.a.setAttribute('aria-current', 'true') : l.a.removeAttribute('aria-current'));
  let moving = false;
  if (y < M.spoken + H) {
    if (dayAt(y, dt)) moving = true;
    if (film) {   // glide to the middle, come closer, and go through the painted sky
      const p = clamp(y / M.open), a = ease(part(p, .02, .34)), z = ease(part(p, .3, .9)), s = Math.pow(Math.max(W * 1.25 / M.pw, H * 1.2 / M.ph), z);
      openTell.style.cssText = `transform:translate3d(${wide() ? -a * 90 : 0}px,${wide() ? 0 : -a * 70}px,0);opacity:${1 - part(p, .04, .22)};visibility:${p > .24 ? 'hidden' : 'visible'}`;
      openLens.style.cssText = `transform:translate3d(${(W / 2 - M.px) * a}px,${(H / 2 - M.py) * a}px,0) scale(${s});opacity:${1 - part(p, .9, .97)};visibility:${p > .975 ? 'hidden' : 'visible'}`;
      skies[1].style.opacity = ease(part(p, .9, 1)); if (y < M.walk - H * .9) { land_[0].lit.style.opacity = part(p, .05, .3); walkTo(CAMS[0] + p * 40, p * 1.6, 0); if (p > .05) fetchLand(1); }
      through(p, s);
    } else skies[1].style.opacity = clamp((y - H * .3) / (H * .5));
  }
  if (film) for (const s of says) if (Math.abs(y - s.y) < s.h + H) { const p = part(y, s.y - H * .45, s.stop - H * .05) * (s.words.length + .5); s.words.forEach((w, i) => w.style.setProperty('--o', mix(.13, 1, clamp(p - i)))); }
  if (film && !still) stories.forEach(m => {   // a clip begins when its scene has arrived, and always from the beginning
    const here = y > m.from - H * .1 && y < m.from + m.len + H * .3; if (here === !!m.here) return; m.here = here;
    if (here) { if (!m.v.stopped) ready(m.v).then(() => { if (!m.here || m.v.stopped) return; m.held = -1; m.v.currentTime = 0; play(m.v); }); } else { m.v.stopped = false; m.hush(); }
  });
  if (film && !wide()) stories.forEach(m => { m.lens.style.transform = m.pin.style.transform = ''; m.pin.style.setProperty('--dim', 0); });
  if (film && wide()) stories.forEach(m => {
    if (y < m.from - H * 1.2 || y > m.from + m.len + H * 1.6) return;
    if (!m.v.paused) moving = true; m.v.tick(); const t = m.v.currentTime, k = m.k;
    const was = k ? m.cam[k - 1] : [1, 50, 50], to = m.cam[k], q = ease((t - m.at[k][0]) / Math.min(1.3, (m.at[k][1] - m.at[k][0]) * .7)), s = Math.min(m.fit, mix(was[0], to[0], q));
    let up = (mix(was[2], to[2], q) / 100 - .5) * m.ph * (1 - s); const grown = m.ph * (s - 1) / 2;   // the iPhone comes closer, but stays whole and clear of the header
    if (m.fit < 9) up = Math.max(110 - m.lt + grown, Math.min(H - 16 - m.lt - m.ph - grown, up));
    m.lens.style.transform = `translate3d(${(mix(was[1], to[1], q) / 100 - .5) * m.pw * (1 - s)}px,${up}px,0) scale(${s})`;
    const c = part(y, m.from + m.len, m.from + m.len + H); m.pin.style.transform = c ? `scale(${1 - c * .07})` : ''; m.pin.style.setProperty('--dim', c * .5);
  });
  if (pace) {
    const t = film ? pace.v.currentTime : pace.whole, near_ = !film || (y > pace.from - H * 1.3 && y < pace.from + pace.len + H * 1.3);
    if (near_) { if (!pace.v.paused) moving = true; let n = 0, a = 0; for (const b of beatsAt) if (t >= b) { n++; a = b; } const next = beatsAt[n] ?? a + 1.2, q = n ? clamp((t - a) / Math.min(.9, next - a)) : 1; pace.s.style.setProperty('--b', n ? q : 1);
      const swell = .5 - .5 * Math.cos((n ? clamp((t - a) / (next - a)) : 0) * Math.PI * 2), laid = clamp((t - a) / .5), turn = n === 34 && t - a < .6;
      if (n < 34 || turn) land(n ? Math.min(33, n) - (turn ? 0 : 1 - laid) : 0, clamp((t - beatsAt[32]) / 1.3), n > 32 ? 1 : swell); else land(n - 34 + laid, 0, swell);
      hills.style.opacity = turn ? 1 - (t - a) / .6 : ''; }
  }
  if (M.way && y > M.slide - H && y < M.slide + M.way + H) { const p = clamp((y - M.slide) / M.way); gives.style.transform = `translate3d(${-p * M.way}px,0,0)`; far.style.setProperty('--p', p); }
  const r = line.getBoundingClientRect(); if (r.top < H && r.bottom > 0) { const m = stories.find(x => x.s.id === 'fasts'), p = film ? clamp(m.v.currentTime / m.whole * 1.1) : still ? 1 : clamp((H * .92 - r.top) / (H * .42)), n = Math.round(p * beads.length); line.style.setProperty('--p', p); on(beads, i => i < n); $('left').textContent = beads.length - n; $('leftword').textContent = n === 8 ? 'left, and Ramadan has not begun' : n === 7 ? 'fast left' : 'fasts left'; }
  return moving;
}
// ---- One swipe, one scene. Each scene of the film has a place where it rests; a swipe never flies past it, the next swipe goes on at once.
// Under a finger the browser does this itself (scroll snapping); a wheel or trackpad is caught by hand. Below the film the page is free. ----
let stopsAt = []; const touch = matchMedia('(pointer: coarse)'), marks = document.createElement('div'); marks.className = 'stops'; marks.ariaHidden = 'true'; document.body.append(marks);
function layStops() {
  const free = topOf(one('.devices')) - (wide() ? 0 : 56); stopsAt = [];
  if (live()) { stopsAt.push(0); chapters.forEach((c, i) => stopsAt.push(M.walk + (i ? i + .5 : .3) / chapters.length * (M.walkH - H))); says.forEach(s => stopsAt.push(s.stop)); stories.forEach(m => { if (!wide()) stopsAt.push(topOf(m.s) - 72); stopsAt.push(m.from + m.len * (wide() ? .15 : .3)); }); stopsAt.push(free); }
  stopsAt = stopsAt.map(Math.round).sort((a, b) => a - b);
  const snap = live() && touch.matches, up = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0, end = $('main').offsetTop + $('main').offsetHeight + one('footer').offsetHeight;
  const html = snap ? stopsAt.map((at, i) => `<i style="top:${at + up}px;height:${i === stopsAt.length - 1 ? end - at - up : 1}px"></i>`).join('') : ''; if (marks.innerHTML !== html) marks.innerHTML = html; root.classList.toggle('snap', snap);
}
let caught = null, wheelAt = 0, sizes = [];
addEventListener('wheel', e => {
  if (!stopsAt.length || touch.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const t = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? H : 1), n = Math.abs(d), pause = t - wheelAt; wheelAt = t; if (!d) return;
  if (pause > 170) { caught = null; sizes = []; } sizes.push(n); if (sizes.length > 9) sizes.shift();
  if (caught) {   // the rest of the swipe that brought us here fades away; a new push goes on
    const low = Math.min(...sizes.slice(0, -1)), age = t - caught.t; if (Math.sign(d) === caught.way && (age < 420 || !(n > low * 1.6 + 6 || age > 1300 && n > 12 && n >= sizes[0] * .97))) { e.preventDefault(); return; }
    caught.off = true; caught = null; sizes = [n];
  }
  const at = scrollY, way = Math.sign(d), next = way > 0 ? stopsAt.find(s => s > at + 3) : stopsAt.findLast(s => s < at - 3); if (next === undefined || Math.abs(next - at) > Math.max(n * 1.5, Math.min(n * 7, H * .45))) return;
  e.preventDefault(); const c = caught = { t, way }, from = at, far = next - at, long = Math.min(520, Math.max(180, Math.abs(far) * 1.6));   // it glides the last bit
  const glide = now => { if (c.off) return; const q = clamp((now - t) / long); scrollTo({ top: from + far * out(q), behavior: 'instant' }); if (q < 1) requestAnimationFrame(glide); }; requestAnimationFrame(glide);
}, { passive: false });

// One loop, awake only while something moves.
let y = scrollY, awake = false, last = 0;
const loop = now => {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const d = scrollY - y; y = Math.abs(d) < .4 || Math.abs(d) > H * 3 || !live() ? scrollY : y + d * .3;
  const more = draw(y, dt);
  if (more || y !== scrollY) requestAnimationFrame(loop); else awake = false;
};
const wake = () => { if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(loop); } };
let lastW = 0; const again_ = () => { if (innerWidth === lastW && Math.abs(innerHeight - H) < 130 && innerWidth < 900) return; lastW = innerWidth; measure(); draw(y = scrollY); };   // a phone's own bars may come and go without a jump
addEventListener('scroll', wake, { passive: true }); addEventListener('resize', again_); addEventListener('load', () => { measure(); draw(y = scrollY); }); again_();
new ResizeObserver(() => { measure(); wake(); }).observe($('main'));

// Cards and titles below the film rise as they come into view.
if (live()) { const seen = new IntersectionObserver(l => l.forEach(({ target: t, isIntersecting: yes }) => { if (yes) { t.classList.add('seen'); seen.unobserve(t); } }), { rootMargin: '0px 0px -8% 0px' }); all('.devices h2, .three, .wall h2, .wall li, .papers .say, .free, .gives > li, .plans div, .ask h2, .ask details, footer h2').forEach(t => { t.classList.add('rise'); t.style.setProperty('--i', [...t.parentElement.children].filter(x => x.tagName === t.tagName).indexOf(t) % 4); seen.observe(t); }); }
// Links into the day: on a phone its moments share one place on the screen.
all('a[href^="#c"]').forEach(a => a.addEventListener('click', e => { const i = +a.hash.slice(2) - 1; if (isNaN(i) || a.hash === '#care') return; e.preventDefault(); const n = chapters.length; scrollTo({ top: live() ? stopsAt[i + 1] : wide() ? M.ch[i] - H / 2 : M.walk - 84 + (i + .4) / n * (M.walkH - H * 1.35), behavior: still ? 'auto' : 'smooth' }); }));

// ---- Questions: one open at a time, and the one just touched stays in sight ----
const asks = all('.ask details');
asks.forEach(d => d.addEventListener('toggle', () => { if (!d.open) return; asks.forEach(o => { if (o !== d) o.open = false; }); setTimeout(() => { const t = d.getBoundingClientRect().top - 96; if (t < 0) scrollBy({ top: t, behavior: still ? 'auto' : 'smooth' }); }, 380); }));

// ---- Papers ----
const worn = document.getElementById('worn'), papers = all('[data-paper]');
const picture = k => new Promise(done => {
  const had = worn.querySelector(`[data-is="${k}"]`); if (had) return done(had);
  const x = new Image(); x.dataset.is = k; x.src = PAPERS[k]; x.alt = '';
  x.decode().catch(() => {}).then(() => { worn.querySelector('.glass').before(x); void x.offsetWidth; done(x); });
});
const PAPERS = Object.fromEntries(papers.map(b => [b.dataset.paper, b.dataset.src]));
worn.querySelector('img').dataset.is = 'sage';
let chosen = 'sage';
papers.forEach(b => b.onclick = async () => {
  chosen = b.dataset.paper; papers.forEach(o => o.setAttribute('aria-pressed', o === b));
  const x = await picture(chosen); if (chosen !== x.dataset.is) return;
  all('img', worn).forEach(i => i.classList.toggle('on', i === x)); x.alt = `Today in the paper ${b.textContent}`;
});
