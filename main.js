const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(hover: none)').matches;

/* ---------- hlavička, menu ---------- */
const hd = $('#hd'), burger = $('.burger'), bar = $('#bar');
const menu = o => { document.body.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', o); };
burger.addEventListener('click', () => menu(!document.body.classList.contains('menu-open')));
$$('.nav a').forEach(a => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { menu(false); burger.focus(); } });
const links = $$('.nav a').map(a => [a, $(a.getAttribute('href'))]);

/* ---------- výmena obrázkov v stohu ---------- */
function stack(el) {
  const im = $$('img', el); let cur = 0, z = 1;
  const load = i => { const x = im[i]; if (x && x.dataset.src) { x.src = x.dataset.src; delete x.dataset.src; } };
  return { load, show(i) {
    if (i === cur || !im[i]) return;
    load(i);
    im.forEach(x => x.classList.remove('was'));
    im[cur].classList.remove('on'); im[cur].classList.add('was');
    im[i].style.transition = 'none'; im[i].classList.remove('on'); void im[i].offsetWidth; im[i].style.transition = '';
    im[i].classList.add('on'); cur = i;
  } };
}
// služby: obraz sleduje čítanú službu
const svStack = stack($('#svc-st')), svs = $$('.sv');
// realizácie: obraz sleduje riadok pod kurzorom alebo fokusom
const pro = stack($('#pro-st')), proB = $$('#pro-l button');
const pick = i => { proB.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); pro.show(i); };
proB.forEach((b, i) => { ['pointerenter', 'focus', 'click'].forEach(e => b.addEventListener(e, () => pick(i))); });
if (innerWidth > 1000) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); proB.forEach((_, i) => pro.load(i)); } }, { rootMargin: '600px' }).observe($('#pro-l'));

/* ---------- scéna ---------- */
const canvas = $('#gl');
const mobile = innerWidth < 760;
let scene = null;
function boot(createScene) {
  try { scene = createScene(canvas, { count: mobile ? 14000 : 26000, maxDpr: mobile ? 1.75 : 2, shape: 'byt', still: reduce, onFrame: st => place(st) }); } catch (e) { console.warn(e); }
  if (!scene) { document.documentElement.classList.add('no-gl'); return; }
  grips(); update();
}
// najprv text, potom 3D: scéna sa načíta až po prvom vykreslení
const noGL = e => { console.warn(e); document.documentElement.classList.add('no-gl'); };
requestAnimationFrame(() => setTimeout(() => import('./scene.js').then(m => boot(m.createScene)).catch(noGL), 60));

const offer = $('#ponuka'), hero = $('#hero'), postup = $('#postup'), under = $('#preco'), steps = $$('.step'), stepsEl = $('#steps');
const plaster = $('#plaster'), lens = $('#lens'), phase = $('#phase'), phaseB = $('#phase-b');
const M = { hero: [0, 0], post: [0, 0], und: [0, 0], ask: 0, vh: innerHeight, vw: innerWidth };
let pinY = -1; // kde používateľ naposledy klikol na typ stavby (model zostane čistý)
function measure() {
  // na mobile sa výška mení pri skrytí lišty prehliadača; scéna sa kvôli tomu nesmie prekresľovať
  M.vh = innerHeight; M.vw = innerWidth;
  const box = e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height]; };
  M.hero = box(hero); M.post = box(postup); M.und = box(under);
  const c = $('.chips').getBoundingClientRect(); M.ask = c.bottom + scrollY;
  scene && scene.resize();
}

/* body kontroly na rastúcej stavbe: bod modelu, výška, posun popisu v px */
const MARKS = [
  ['Hydroizolácia', [-1.0, 0.03, 0.70], 0.03, -150, 74],
  ['Výstuž stropu', [0.95, 1.05, 0.55], 0.40, 120, 46],
  ['Osadenie okien', [0.62, 1.72, 0.71], 0.66, 150, 0],
  ['Spádovanie strechy', [0.62, 2.06, -0.1], 0.78, 150, -96],
].map(([t, p, at, dx, dy]) => {
  const e = document.createElement('div'); e.className = 'mark';
  e.innerHTML = '<u></u><span></span>'; $('span', e).textContent = t;
  e.style.setProperty('--w', Math.hypot(dx, dy) + 'px'); e.style.setProperty('--a', Math.atan2(dy, dx) + 'rad');
  e.style.setProperty('--x', dx + 'px'); e.style.setProperty('--y', dy + 'px');
  if (dx < 0) $('span', e).style.transform = 'translate(-100%,-50%)';
  $('#marks').append(e);
  return { e, p, at };
});
let inPostNow = false;
function place(st) {
  if (!inPostNow || M.vw < 1001) return;
  const top = $('.pin').getBoundingClientRect().top;
  MARKS.forEach(m => {
    const [x, y] = scene.project(...m.p);
    m.e.style.transform = `translate(${x.toFixed(1)}px,${(y - top).toFixed(1)}px)`;
    m.e.classList.toggle('on', st.build > m.at + 0.02 && st.scatter < 0.1);
  });
}

function placement(kind) {
  const asp = M.vw / M.vh, narrow = M.vw < 1001;
  if (kind === 'hero') return narrow ? { x: 0, y: asp < 1 ? 0.47 : 0.24, f: M.vw < 641 ? 2.6 : 3.0 } : { x: 0.50, y: -0.07, f: 2.7 };
  return narrow ? { x: 0.02, y: asp < 1 ? (M.vw < 641 ? 0.36 : 0.3) : 0.2, f: M.vw < 641 ? 2.35 : 2.9 } : { x: 0.32, y: -0.14, f: 2.45 };
}

let heroShape = 'byt';
function update() {
  const y = scrollY, vh = M.vh;
  hd.classList.toggle('solid', y > 40);
  bar.classList.toggle('on', y > vh * .8 && offer.getBoundingClientRect().top > vh * .7);

  let cur = null; links.forEach(l => { if (l[1] && l[1].getBoundingClientRect().top < vh * .4) cur = l[0]; });
  links.forEach(l => l[0].classList.toggle('on', l[0] === cur));

  if (M.vw > 1000) { let si = 0; svs.forEach((s, i) => { if (s.getBoundingClientRect().top < vh * .55) si = i; }); svStack.show(si); }

  // postup: pripnutá scéna
  const pr = clamp((y - M.post[0]) / Math.max(M.post[1] - vh, 1));
  stepsEl.style.setProperty('--p', pr.toFixed(3));
  const si = pr < .22 ? 0 : pr < .78 ? 1 : 2;
  steps.forEach((s, i) => { s.classList.toggle('on', i === si); s.classList.toggle('done', i < si); });
  const done = clamp((pr - .04) / .78);
  phase.textContent = (done < .12 ? 'Základy' : done < .8 ? 'Hrubá stavba' : done < 1 ? 'Strecha' : 'Kolaudácia') + ', ' + Math.round(done * 100) + ' %';
  phaseB.style.transform = `scaleX(${done})`;

  if (!scene) return;
  const inHero = y < M.hero[0] + M.hero[1] * 0.98;
  const inPost = y > M.post[0] - vh && y < M.post[0] + M.post[1];
  inPostNow = inPost && !inHero;
  canvas.classList.toggle('on', inHero || inPost);
  if (inHero || inPost) scene.start(); else scene.stop();

  if (inPostNow) {
    const pl = placement('post'), jump = !wasPost;
    if (scene.shape !== 'byt') scene.setShape('byt', true);
    const enter = clamp((y - (M.post[0] - vh)) / vh);
    scene.set({
      offX: pl.x, offY: pl.y, focal: pl.f, alpha: 1, sway: .35, clean: 1, scatter: (1 - ease(enter)) * .25,
      build: reduce ? 2 : done < 1 ? .02 + done * .985 : 1.03, fadeX: M.vw > 1000 ? -0.22 : -2,
      ang: -0.42 + pr * 1.15, tilt: -0.24 + pr * 0.07,
      crane: reduce ? 0 : clamp(enter * 1.2 - .1) * (1 - clamp((pr - .84) / .1)), jib: -0.75 + pr * 5.2,
      lit: ease(clamp((pr - .84) / .14)),
    }, jump);
    wasPost = true;
  } else if (inHero) {
    const pl = placement('hero'), jump = wasPost; wasPost = false;
    if (scene.shape !== heroShape) scene.setShape(heroShape, jump);
    const hp = clamp(y / (M.hero[1] * .9));
    // čistá kresba sa rozpúšťa až po scrolle; na mobile až keď sú tlačidlá typu stavby mimo záberu
    let hc = hp;
    if (M.vw < 1001) hc = clamp((y - Math.max(0, M.ask - vh * .8)) / (vh * .7));
    if (pinY >= 0) hc = Math.min(hc, clamp((y - pinY - vh * .25) / (vh * .7)));
    scene.set({
      offX: pl.x, offY: pl.y + hp * .18, focal: pl.f * (1 + hp * .14), build: 2, sway: 1, crane: 0, lit: 0,
      clean: 1 - ease(clamp((hc - .06) / .34)), scatter: ease(clamp((hc - .06) / .7)) * .5, alpha: 1 - ease(hp) * .5,
      fadeX: M.vw > 1000 ? -0.12 : -2, ang: 0.62 + hp * 1.3, tilt: -0.2,
    }, jump);
  }
}
let wasPost = false;

/* ---------- pod omietkou: kruh odkrýva skutočné nálezy ---------- */
const L = { x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0, touch: 0, run: false, was: 0 };
function under1(now) {
  if (!L.run) return;
  requestAnimationFrame(under1);
  const w = M.vw, h = M.vh, p = clamp((scrollY - M.und[0]) / Math.max(M.und[1] - h, 1));
  const base = w < 641 ? 84 : clamp(w * .125, 130, 230), k = ease(clamp((p - .3) / .42));
  // bez kurzora krúži sám okolo textu
  if (now - L.touch > 2600) { const t = now / 1000; L.tx = w * (w < 641 ? .52 + Math.cos(t * .5) * .26 : .80 + Math.cos(t * .5) * .07); L.ty = h * (w < 641 ? .76 : .52) + Math.sin(t * .8) * h * (w < 641 ? .09 : .2); }
  const dt = Math.min(.05, (now - L.was) / 1000); L.was = now;
  const f = 1 - Math.exp(-dt * 9);
  L.x += (L.tx - L.x) * f; L.y += (L.ty - L.y) * f;
  const enter = clamp((scrollY - M.und[0] + h * .7) / (h * .5));
  L.r += (base * enter + k * (Math.hypot(w, h) * 1.02) - L.r) * Math.min(1, f * 1.6);
  const r = L.r.toFixed(1) + 'px';
  plaster.style.setProperty('--lx', L.x.toFixed(1) + 'px'); plaster.style.setProperty('--ly', L.y.toFixed(1) + 'px'); plaster.style.setProperty('--rad', r);
  lens.style.setProperty('--rad', r); lens.style.setProperty('--ring', (1 - clamp(k * 3)).toFixed(2));
  lens.style.transform = `translate(${L.x.toFixed(1)}px,${L.y.toFixed(1)}px)`;
  plaster.style.visibility = k >= 1 ? 'hidden' : '';
}
if (!reduce) {
  new IntersectionObserver(es => { const on = es[0].isIntersecting; if (on && !L.run) { L.run = true; if (!L.x) { L.x = M.vw * .75; L.y = M.vh * .6; } L.was = performance.now(); requestAnimationFrame(under1); } else if (!on) L.run = false; }).observe(under);
  const mv = e => { const r = $('.under-pin').getBoundingClientRect(); L.tx = e.clientX - r.left; L.ty = e.clientY - r.top; L.touch = performance.now(); };
  under.addEventListener('pointermove', mv, { passive: true }); under.addEventListener('pointerdown', mv, { passive: true });
}

let tick = false;
const later = () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; update(); }); } };
addEventListener('scroll', later, { passive: true });
let lastW = innerWidth;
addEventListener('resize', () => { if (coarse && innerWidth === lastW && Math.abs(innerHeight - M.vh) < 130) return; lastW = innerWidth; measure(); update(); });
new ResizeObserver(() => { measure(); later(); }).observe(document.querySelector('main'));

function grips() {
  if (!coarse && !reduce) {
    addEventListener('pointermove', e => { if (scrollY < M.hero[1]) scene.pointer(e.clientX / M.vw * 2 - 1, 1 - e.clientY / M.vh * 2); else scene.leave(); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => scene.leave());
  }
  // model sa dá chytiť a otočiť
  const g = $('#grab'); let px = 0, pt = 0, held = false;
  g.addEventListener('pointerdown', e => { held = true; px = e.clientX; pt = e.timeStamp; g.setPointerCapture(e.pointerId); g.classList.add('held'); scene.grab(); });
  g.addEventListener('pointermove', e => { if (!held) return; scene.drag((e.clientX - px) / M.vw * (M.vw < 700 ? 3 : 5), (e.timeStamp - pt) / 1000); px = e.clientX; pt = e.timeStamp; });
  ['pointerup', 'pointercancel'].forEach(n => g.addEventListener(n, () => { held = false; g.classList.remove('held'); scene.drop(); }));
}

/* ---------- hero: „Čo staviate?" ---------- */
const TEXT = {
  dom: ['Rodinný dom', 'Rodinný dom: stavebný dozor pri svojpomocnej výstavbe, až po kolaudáciu.'],
  byt: ['Bytový dom', 'Bytový dom: technický dozor investora, kontrola kvality, termínov a ceny.'],
  hala: ['Hala', 'Hala: dozor od základov po odovzdanie, napríklad priemyselný park v Krompachoch.'],
  most: ['Most a doprava', 'Mosty a dopravné stavby: oprávnenia SKSI pre stavebný dozor aj stavbyvedúceho.'],
};
const askIn = $('#ask-in'), resT = $('#res-t'), resCta = $('#res-cta'), chips = $$('.chip');
function show(shape) {
  chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.shape === shape));
  resT.style.opacity = 0;
  setTimeout(() => { resT.textContent = TEXT[shape][1]; resT.style.opacity = 1; }, 180);
  resCta.dataset.kind = TEXT[shape][0];
  heroShape = shape;
  scene && scene.setShape(shape);
}
function guess(txt) {
  const t = txt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/most|cest|dialn|doprav|lini|zeleznic|tunel/.test(t)) return 'most';
  if (/byt|panel|developer|obyt|polyfunk/.test(t)) return 'byt';
  if (/hal|sklad|priem|vyrob|dielna|obchod|centrum/.test(t)) return 'hala';
  return 'dom';
}
chips.forEach(c => c.addEventListener('click', () => { askIn.value = ''; pinY = scrollY; show(c.dataset.shape); update(); }));
$('#ask').addEventListener('submit', e => {
  e.preventDefault();
  const v = askIn.value.trim();
  pinY = scrollY;
  if (v) { const s = guess(v); show(s); resCta.dataset.kind = v; } else show(heroShape);
});
resCta.addEventListener('click', () => { $('#f-kind').value = resCta.dataset.kind || ''; });

// rotujúci placeholder
const ph = ['rodinný dom', 'bytový dom', 'výrobnú halu', 'most', 'školu', 'polyfunkčný objekt'];
let pi = 0;
setInterval(() => { if (!askIn.value && document.activeElement !== askIn) { pi = (pi + 1) % ph.length; askIn.placeholder = ph[pi]; } }, 2400);

/* ---------- formulár ---------- */
const form = $('#form'), status = $('#status');
const fields = [['f-name', 'e-name'], ['f-email', 'e-email'], ['f-place', 'e-place'], ['f-kind', 'e-kind']];
form.addEventListener('submit', e => {
  e.preventDefault();
  let ok = true;
  fields.forEach(([f, er]) => {
    const el = document.getElementById(f), msg = document.getElementById(er);
    const bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
    el.setAttribute('aria-invalid', bad); msg.hidden = !bad; if (bad) ok = false;
  });
  if (!ok) { status.textContent = 'Doplňte označené polia.'; return; }
  status.textContent = 'Ďakujeme. Toto je ukážka, formulár sa odosiela až na ostrom webe.';
});

measure();
update();
