// Page behaviour: scroll-driven steps, number shuffle, theme picker. The 3D canister lives in canister.js.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Uniform integer in [0, n) without modulo bias. */
function randomInt(n) {
  const limit = Math.floor(2 ** 32 / n) * n, buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}
function shuffled(n) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- canister and theme picker (same names and colours as the app's catalogue) ---------- */
const CANISTERS = [
  { id: 'classic', name: 'แดงชาด', body: '#8e1b1b', rim: '#d9a441', stick: '#c9a46a', tip: '#b22222' },
  { id: 'bamboo', name: 'ไม้ไผ่', body: '#b89b5e', rim: '#6e5a2e', stick: '#e2cf9f', tip: '#2e6b3a' },
  { id: 'gold', name: 'ทอง', body: '#c8962e', rim: '#7a1010', stick: '#ead7a6', tip: '#7a1010' },
];
const THEMES = [
  { id: 'classic', name: 'แดงทอง', bg: '#6b1414', deep: '#3e0b0b', accent: '#d9a441' },
  { id: 'night', name: 'ราตรีทอง', bg: '#1e2347', deep: '#0e1128', accent: '#e2b651' },
  { id: 'jade', name: 'หยกเขียว', bg: '#1f5b47', deep: '#0f3328', accent: '#e7c982' },
  { id: 'lotus', name: 'บัวชมพู', bg: '#8a3a55', deep: '#4e1c30', accent: '#f2c66d' },
];
let stage = null;
function picker(box, name, items, colours, pick) {
  items.forEach((it, i) => {
    const label = document.createElement('label'), input = document.createElement('input'), chip = document.createElement('i');
    Object.assign(input, { type: 'radio', name, value: it.id, checked: i === 0 });
    const [a, b] = colours(it);
    chip.style.setProperty('--a', a); chip.style.setProperty('--b', b);
    label.append(input, chip, it.name);
    input.addEventListener('change', () => pick(it));
    box.append(label);
  });
}
picker($('#canisters'), 'canister', CANISTERS, c => [c.body, c.rim], c => stage?.setStyle(c));
picker($('#themes'), 'theme', THEMES, t => [t.bg, t.accent], t => {
  for (const k of ['bg', 'deep', 'accent']) root.style.setProperty('--' + k, t[k]);
  $('meta[name=theme-color]').content = t.bg;
});

/* ---------- fairness: numbers hop to new sticks ---------- */
const row = $('#row');
shuffled(28).forEach((n, i) => {
  const stick = document.createElement('div'), num = document.createElement('span');
  num.textContent = n;
  stick.style.setProperty('--h', `${Math.round(28 + 16 * Math.sin(i * 1.9) + 8 * Math.sin(i * 4.3))}px`);
  stick.append(num); row.append(stick);
});
function mix() {
  const nums = $$('span', row), slots = [...row.children];
  const from = new Map(nums.map(n => [n, n.getBoundingClientRect()]));
  const byNumber = new Map(nums.map(n => [+n.textContent, n]));
  shuffled(28).forEach((n, i) => slots[i].append(byNumber.get(n)));
  if (reduced) return;
  nums.forEach(n => {
    const a = from.get(n), b = n.getBoundingClientRect(), dx = a.x - b.x, dy = a.y - b.y;
    const lift = 34 + Math.abs(dx) * .1, ink = getComputedStyle(root).getPropertyValue('--deep');
    n.animate([
      { transform: `translate(${dx}px,${dy}px)` },
      { transform: `translate(${dx}px,${dy - lift}px)`, color: ink, offset: .22 },
      { transform: `translate(0,${-lift}px)`, color: ink, offset: .78 },
      { transform: 'none' },
    ], { duration: 1100, delay: randomInt(260), easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
  });
}
$('#mix').addEventListener('click', mix);

const seen = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target);
  if (e.target === row) mix(); else e.target.classList.add('in');
}), { threshold: .35 });
[row, ...$$('.rise')].forEach(el => seen.observe(el));

/* ---------- scroll ---------- */
const ritual = $('.ritual'), steps = $$('.steps li'), slip = $('.slip'), tally = $$('.tally i');
const bands = $('.bands'), dress = $('#dress'), spot = $('.spot'), fair = $('.fair');
const CUTS = [0, .19, .38, .64, .81, 1.01];
const view = { q: 0, enter: 0, end: false, spot: null, visible: true };
function onScroll() {
  const vh = innerHeight, r = ritual.getBoundingClientRect();
  view.q = clamp(-r.top / (r.height - vh));
  view.enter = clamp(1 - r.top / vh);
  view.end = r.bottom < vh * .5;
  const s = spot.getBoundingClientRect();
  view.spot = s.height ? (s.top + s.height / 2) / vh : null; // where the canister sits on narrow screens
  view.visible = fair.getBoundingClientRect().top > 0 || dress.getBoundingClientRect().top < vh;
  steps.forEach((li, i) => {
    const a = CUTS[i], b = CUTS[i + 1];
    const show = (i ? ramp(view.q, a, a + .035) : ramp(view.enter, .7, 1)) * (i < 4 ? 1 - ramp(view.q, b - .035, b) : 1);
    li.style.setProperty('--o', show);
    li.style.setProperty('--v', show > .01 ? 'visible' : 'hidden');
    li.style.setProperty('--y', reduced ? '0px' : `${(1 - show) * (view.q < (a + b) / 2 ? 46 : -46)}px`);
    tally[i].style.setProperty('--r', show);
  });
  const unroll = ramp(view.q, .83, .95);
  slip.style.setProperty('--unroll', unroll);
  slip.style.setProperty('--sv', unroll > 0 ? 'visible' : 'hidden');
  const b = bands.getBoundingClientRect(), t = clamp((vh - b.top) / (vh + b.height));
  for (const el of bands.children) {
    const travel = el.scrollWidth - innerWidth;
    // Wide rows pan end to end; rows that already fit just drift.
    const x = travel > 0 ? -travel * (el.dataset.dir < 0 ? t : 1 - t) : -travel * (el.dataset.dir < 0 ? 1 - t : t);
    el.style.transform = `translateX(${reduced ? Math.min(0, x) : x}px)`;
  }
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

/* ---------- hero: draw a stick ---------- */
const button = $('#shake'), result = $('#result');
function showNumber(n) {
  const b = document.createElement('b'); b.textContent = n;
  result.replaceChildren('ได้เลข', b);
  button.textContent = 'เขย่าอีกครั้ง';
}
button.addEventListener('click', async () => {
  // iOS only hands out motion data after a tap; everywhere else this is a no-op.
  try { await window.DeviceMotionEvent?.requestPermission?.(); } catch { /* declined: the button still works */ }
  if (stage) stage.shake(); else showNumber(randomInt(28) + 1);
});

try {
  const { createStage } = await import('./canister.js');
  await Promise.all(['900 40px "Noto Serif Thai"', '600 40px "IBM Plex Sans Thai"'].map(f => document.fonts.load(f, 'เซียมซี 28')));
  stage = createStage({ canvas: $('#stage'), grab: $('#grab'), view, reduced, style: CANISTERS[0], draw: () => randomInt(28) + 1, onNumber: showNumber });
  root.classList.add('ready');
} catch (err) {
  console.warn('3D stage unavailable, page continues without it.', err);
  result.textContent = '';
}
