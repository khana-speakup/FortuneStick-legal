// The 3D fortune-stick canister. One pose function covers the hero, the scroll-driven draw and the closing scene.
import * as T from './vendor/three-0.188.min.js';

const COUNT = 28, H = 3.2, R = .84, LEN = 4, WIDTH = .2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- textures ---------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

/** Lacquer wall with gold-leaf ornament. `flat` paints the roughness/metalness map from the same drawing. */
function wallTexture(style, flat) {
  const W = 2048, HH = 1024, [c, g] = canvas(W, HH);
  const base = flat ? 'rgb(0,70,0)' : style.body, gold = flat ? 'rgb(0,85,255)' : style.rim;
  g.fillStyle = base; g.fillRect(0, 0, W, HH);
  if (!flat && style.id === 'bamboo') {
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(70,50,15,${Math.random() * .14})`; g.fillRect(Math.random() * W, 0, 1 + Math.random() * 5, HH); }
  }
  g.fillStyle = g.strokeStyle = gold;
  // Four-petal diamonds (prajam yam) in a lattice
  const flower = (x, y, s) => {
    for (let k = 0; k < 4; k++) {
      g.save(); g.translate(x, y); g.rotate(k * Math.PI / 2);
      g.beginPath(); g.moveTo(0, -s * .16); g.quadraticCurveTo(s * .42, -s * .5, 0, -s); g.quadraticCurveTo(-s * .42, -s * .5, 0, -s * .16); g.fill();
      g.restore();
    }
    g.beginPath(); g.arc(x, y, s * .13, 0, 7); g.fill();
  };
  g.globalAlpha = flat ? 1 : .92;
  const cell = 128;
  for (let r = 0; r < 5; r++) for (let i = 0; i < 16; i++) flower(i * cell + (r % 2 ? cell / 2 : 0) + 32, 256 + r * cell, 34);
  g.lineWidth = 3;
  for (let i = -8; i < 24; i++) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(i * cell + 96, 192); g.lineTo(i * cell + 96 + d * 640, 832); g.stroke(); }
  // Lotus-petal borders
  const petals = (y, dir) => {
    for (let i = 0; i < 32; i++) {
      const x = i * 64 + 32;
      g.beginPath(); g.moveTo(x - 30, y); g.quadraticCurveTo(x - 30, y + dir * 46, x, y + dir * 84); g.quadraticCurveTo(x + 30, y + dir * 46, x + 30, y); g.fill();
      g.save(); g.fillStyle = base; g.beginPath(); g.moveTo(x - 15, y + dir * 6); g.quadraticCurveTo(x - 15, y + dir * 34, x, y + dir * 58); g.quadraticCurveTo(x + 15, y + dir * 34, x + 15, y + dir * 6); g.fill(); g.restore();
    }
  };
  // Clear the border strips first so the lattice stops cleanly
  g.save(); g.fillStyle = base; g.fillRect(0, 0, W, 196); g.fillRect(0, 828, W, 196); g.restore();
  for (const [y, h] of [[0, 70], [180, 10], [834, 10], [954, 70]]) g.fillRect(0, y, W, h);
  petals(78, 1); petals(946, -1);
  // Name plate, front and back
  for (const x of [W * .25, W * .75]) {
    g.save();
    g.beginPath(); g.ellipse(x, 512, 236, 150, 0, 0, 7); g.fillStyle = gold; g.fill();
    g.beginPath(); g.ellipse(x, 512, 222, 136, 0, 0, 7); g.fillStyle = base; g.fill();
    if (!flat && style.id !== 'gold') { g.fillStyle = 'rgba(20,0,0,.55)'; g.fill(); } // darker field so the name reads
    g.fillStyle = gold; g.font = '900 128px "Noto Serif Thai"'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText('เซียมซี', x, 560);
    g.restore();
  }
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.wrapS = T.RepeatWrapping;
  if (!flat) t.colorSpace = T.SRGBColorSpace;
  return t;
}

function stickTexture(style, number) {
  const [c, g] = canvas(128, 1024);
  g.fillStyle = style.stick; g.fillRect(0, 0, 128, 1024);
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(90,55,15,${Math.random() * .16})`; g.fillRect(Math.random() * 128, 0, 1 + Math.random() * 4, 1024); }
  g.fillStyle = style.tip; g.fillRect(0, 0, 128, 150);
  g.fillStyle = style.rim; g.fillRect(0, 150, 128, 8);
  if (number) {
    g.fillStyle = '#fff6df'; g.font = '600 92px "IBM Plex Sans Thai"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(64, 90); g.scale(1, .78); g.fillText(number, 0, 0); g.restore();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function stickGeometry() {
  const s = new T.Shape(), w = WIDTH / 2, r = .09;
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, LEN - r); s.quadraticCurveTo(w, LEN, w - r, LEN); s.lineTo(-w + r, LEN); s.quadraticCurveTo(-w, LEN, -w, LEN - r); s.closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 5 });
  geo.translate(0, 0, -.025);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / WIDTH + .5, p.getY(i) / LEN);
  return geo;
}

/* ---------- stage ---------- */
export function createStage({ canvas: el, grab, view, reduced, style, draw, onNumber }) {
  const renderer = new T.WebGLRenderer({ canvas: el, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 60);
  camera.position.z = 14;
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), .03).texture; pm.dispose();
  scene.environmentIntensity = .75;
  const key = new T.DirectionalLight('#ffe2b8', 2.6); key.position.set(-4, 6, 7);
  const back = new T.DirectionalLight('#ff9a5c', 2.2); back.position.set(5, 3, -5);
  scene.add(key, back);

  const body = new T.Group(); scene.add(body);
  const wall = new T.MeshPhysicalMaterial({ metalness: 1, roughness: 1, clearcoat: .8, clearcoatRoughness: .18 });
  const trim = new T.MeshStandardMaterial({ metalness: .9, roughness: .3 });
  const inner = new T.MeshStandardMaterial({ color: '#1c0705', roughness: 1, side: T.BackSide, envMapIntensity: .2 });
  // +90deg puts the name plate (u = .25) at the front
  const shell = new T.Mesh(new T.CylinderGeometry(R, R * .92, H, 72, 1, true), wall); shell.rotation.y = -Math.PI / 2;
  const hollow = new T.Mesh(new T.CylinderGeometry(R * .93, R * .86, H, 48, 1, true), inner);
  const rim = new T.Mesh(new T.TorusGeometry(R * .965, .055, 14, 72), trim); rim.rotation.x = Math.PI / 2; rim.position.y = H / 2;
  const foot = new T.Mesh(new T.TorusGeometry(R * .92, .06, 14, 72), trim); foot.rotation.x = Math.PI / 2; foot.position.y = -H / 2;
  const base = new T.Mesh(new T.CircleGeometry(R * .92, 48), trim); base.rotation.x = Math.PI / 2; base.position.y = -H / 2;
  body.add(shell, hollow, rim, foot, base);

  const geo = stickGeometry();
  const plain = new T.MeshStandardMaterial({ roughness: .55 }), marked = new T.MeshStandardMaterial({ roughness: .95, envMapIntensity: .7 });
  const bundle = new T.InstancedMesh(geo, plain, COUNT - 1); bundle.frustumCulled = false; body.add(bundle);
  const chosen = new T.Mesh(geo, marked); scene.add(chosen);
  const sticks = Array.from({ length: COUNT }, (_, i) => {
    const a = i * 2.39996, r = .56 * Math.sqrt((i + .5) / COUNT);
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, turn: Math.sin(i * 7.3) * .9, y: Math.sin(i * 5.1) * .13, lx: 0, lz: 0, vx: 0, vz: 0, hop: 0, vh: 0, k: 90 + (i * 37 % 60) };
  });
  const pick = COUNT - 6; // an outer stick near the front rim

  /* gold leaf */
  const LEAVES = reduced ? 40 : innerWidth <= 760 ? 50 : 90, leaf = new T.Object3D();
  const leaves = new T.InstancedMesh(new T.PlaneGeometry(1, 1, 1, 1), new T.MeshStandardMaterial({ color: '#f0bd55', metalness: 1, roughness: .32, side: T.DoubleSide }), LEAVES);
  leaves.frustumCulled = false; scene.add(leaves);
  const flakes = Array.from({ length: LEAVES }, () => ({ x: Math.random() - .5, y: Math.random() - .5, z: Math.random(), s: .035 + Math.random() ** 3 * .13, a: Math.random() * 6, w: .4 + Math.random() * 1.4, v: .1 + Math.random() * .25, px: 0, py: 0 }));

  let look = style, label = -1;
  function setLabel(n) { if (n === label) return; label = n; marked.map?.dispose(); marked.map = stickTexture(look, n); marked.needsUpdate = true; }
  function setStyle(s) {
    look = s;
    for (const m of [wall.map, wall.roughnessMap, plain.map]) m?.dispose();
    wall.map = wallTexture(s, false); wall.roughnessMap = wall.metalnessMap = wallTexture(s, true); wall.needsUpdate = true;
    trim.color.set(s.rim); plain.map = stickTexture(s); plain.needsUpdate = true;
    const n = label; label = -1; setLabel(n); dirty = true;
  }

  let W = 1, tall = false, dirty = true;
  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    W = 2 * 14 * Math.tan(Math.PI / 12) * camera.aspect;
    tall = innerWidth <= 760 || camera.aspect < 1; dirty = true;
  }
  new ResizeObserver(resize).observe(el);

  /* ---------- shaking ---------- */
  const hand = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, ax: 0 };
  // idle -> (energy fills) -> flying -> shown -> returning -> idle
  let phase = 'idle', energy = 0, flight = 0, auto = 0, number = 1, motion = 0;
  function begin() { if (phase === 'shown') phase = 'returning'; }
  function shake() {
    if (phase === 'flying') return;
    begin();
    if (reduced) { number = draw(); setLabel(number); phase = 'shown'; flight = 1; dirty = true; onNumber(number); return; }
    auto = 4;
  }
  let hold = null;
  grab.addEventListener('pointerdown', e => { hold = [e.clientX, e.clientY]; grab.setPointerCapture(e.pointerId); grab.classList.add('on'); begin(); });
  grab.addEventListener('pointermove', e => {
    if (!hold) return;
    const u = 7.5 / innerHeight;
    hand.tx = clamp((e.clientX - hold[0]) * u, -1.6, 1.6); hand.ty = clamp((hold[1] - e.clientY) * u, -1.1, 1.1);
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) grab.addEventListener(t, () => { hold = null; hand.tx = hand.ty = 0; grab.classList.remove('on'); });
  addEventListener('devicemotion', e => {
    const a = e.acceleration; if (!a || a.x == null || reduced) return;
    const m = Math.hypot(a.x, a.y, a.z);
    if (m > 5 && view.enter < .2) { if (phase === 'shown' && m > 9) begin(); hand.vx += clamp(a.x, -20, 20) * .09; hand.vy += clamp(a.y, -20, 20) * .05; motion = 1; }
  });

  /* ---------- pose ---------- */
  const pose = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0 };
  let scrollQ = 0, spin = 0;
  function targets() {
    const q = scrollQ, inDraw = ramp(view.enter, 0, 1);
    if (view.end) return tall ? { x: 0, y: (.5 - (view.spot ?? .7)) * 7.5 - .2, s: .62, rx: .16, rz: -.08, creep: 0, fly: 0, jolt: 0 } : { x: W * .23, y: -.25, s: 1.08, rx: .16, rz: -.08, creep: 0, fly: 0, jolt: 0 };
    const tilt = ramp(q, .19, .36) * (1 - ramp(q, .74, .84)), leave = ramp(q, .78, .92);
    const x0 = tall ? 0 : W * .235, y0 = tall ? -1.25 : -.35, s0 = tall ? .56 : 1.05;
    const x1 = tall ? .25 : W * .2, y1 = tall ? -1.15 : -.55;
    return {
      x: mix(x0, x1, inDraw) + tilt * (tall ? .3 : .9), y: mix(y0, y1, inDraw) - leave * 7.5, s: s0,
      rx: mix(.2, .3, tilt), rz: mix(-.1, .78, tilt),
      creep: ramp(q, .4, .64), fly: clamp((q - .64) / .16), jolt: ramp(q, .37, .43) * (1 - ramp(q, .6, .67)),
    };
  }

  const m4 = new T.Matrix4(), pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3(), eul = new T.Euler();
  const toPos = new T.Vector3(), toQuat = new T.Quaternion(), flip = new T.Quaternion(), X = new T.Vector3(1, 0, 0);
  const dummy = new T.Object3D();
  function placeStick(s, lift, out) {
    out.position.set(s.x, -H / 2 + .06 + s.y + .13 + s.hop + lift, s.z);
    out.rotation.set(s.lz, s.turn, -s.lx); out.updateMatrix();
  }

  function simulate(dt, tg) {
    // The hand: pointer, auto-shake or the scroll-driven draw
    let tx = hand.tx, ty = hand.ty;
    if (auto > 0) { auto -= dt; tx = Math.sin(auto * 21) * .75; ty = Math.sin(auto * 42) * .2; }
    if (tg.jolt && !reduced) { const t = performance.now() / 1000; tx = Math.sin(t * 19) * .42 * tg.jolt; ty = Math.sin(t * 38) * .16 * tg.jolt; }
    const ax = (tx - hand.x) * 420 - hand.vx * 26, ay = (ty - hand.y) * 420 - hand.vy * 26;
    hand.vx += ax * dt; hand.vy += ay * dt; hand.x += hand.vx * dt; hand.y += hand.vy * dt;
    const rough = Math.hypot(ax, ay);
    // Sticks lean with gravity and get thrown about by the canister's acceleration
    const gx = -Math.sin(pose.rz) * .2, gz = Math.sin(pose.rx) * .12;
    for (const s of sticks) {
      s.vx += ((gx - s.x * .1 - s.lx) * s.k - s.vx * 9 - ax * .035) * dt;
      s.vz += ((gz - s.z * .1 - s.lz) * s.k - s.vz * 9 + (Math.random() - .5) * rough * .05) * dt;
      s.lx = clamp(s.lx + s.vx * dt, -.17, .17); s.lz = clamp(s.lz + s.vz * dt, -.17, .17);
      // keep the stick inside the mouth
      const mx = s.x + s.lx * 3.1, mz = s.z + s.lz * 3.1, over = Math.hypot(mx, mz) / .7;
      if (over > 1) { s.lx = (mx / over - s.x) / 3.1; s.lz = (mz / over - s.z) / 3.1; }
      s.vh += (-26 + (rough > 60 ? Math.random() * rough * .55 : 0)) * dt;
      s.hop += s.vh * dt; if (s.hop < 0) { s.hop = 0; s.vh = 0; } if (s.hop > .3) { s.hop = .3; s.vh = 0; }
    }
    // Hero draw
    if (view.enter > .25) { auto = 0; if (phase !== 'idle') phase = 'returning'; energy = 0; }
    if (phase === 'idle') {
      if (view.enter < .25) energy = Math.max(0, energy + (rough > 70 ? Math.min(rough, 320) * .0021 : -.35) * dt);
      if (energy >= 1) { number = draw(); setLabel(number); phase = 'flying'; auto = 0; }
    } else if (phase === 'flying') { flight += dt / 1.25; if (flight >= 1) { flight = 1; phase = 'shown'; energy = 0; onNumber(number); } }
    else if (phase === 'returning') { flight -= dt / .55; if (flight <= 0) { flight = 0; phase = 'idle'; } }
  }

  let last = performance.now(), clock = 0, lastY = scrollY;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!view.visible || document.hidden) return;
    if (!reduced) clock += dt;
    scrollQ = reduced ? view.q : mix(scrollQ, view.q, 1 - Math.exp(-dt * 9));
    const tg = targets(), ease = reduced || dirty ? 1 : 1 - Math.exp(-dt * 10);
    if (!reduced) for (let i = 0; i < 4; i++) simulate(dt / 4, tg);
    else if (view.enter > .25) { phase = 'idle'; flight = 0; }
    const dy = scrollY - lastY; lastY = scrollY;
    if (view.end) spin += reduced ? 0 : dt * .45; else spin = mix(spin, Math.round(spin / Math.PI) * Math.PI, ease);
    for (const k of ['x', 'y', 's', 'rx', 'rz']) pose[k] = mix(pose[k], tg[k], ease);
    if (view.end && tall) pose.y = tg.y; // scrolls with the page

    body.position.set(pose.x + hand.x, pose.y + hand.y + Math.sin(clock * .9) * .06, 0);
    body.rotation.set(pose.rx, 0, pose.rz - hand.x * .16 + Math.sin(clock * .7) * .015);
    body.rotateY(spin - pose.x / 14); body.scale.setScalar(pose.s); body.updateMatrixWorld();

    let j = 0;
    sticks.forEach((s, i) => { if (i === pick) return; placeStick(s, 0, dummy); bundle.setMatrixAt(j++, dummy.matrix); });
    bundle.instanceMatrix.needsUpdate = true;

    // The chosen stick creeps up the canister, then leaves it and tumbles towards the viewer
    const hero = flight, out = Math.max(tg.fly, hero), fly = ramp(out, .28, 1); // slide clear of the mouth first
    if (view.enter > .3 && !view.end) setLabel(1);
    const creep = Math.max(tg.creep, clamp(energy), hero > 0 ? 1 : 0);
    placeStick(sticks[pick], creep * 1.5 + ramp(out, 0, .34) * 1.9, dummy);
    m4.multiplyMatrices(body.matrixWorld, dummy.matrix).decompose(pos, quat, scl);
    if (fly > 0) {
      const inRitual = view.enter > .3;
      if (tall) toPos.set(inRitual ? -W * .27 : W * .22, inRitual ? -2.35 : -2.2, 3); else toPos.set(inRitual ? W * .015 : W * .075, -1.75, 3.5);
      const size = tall ? .72 : 1;
      eul.set(0, 0, inRitual ? .1 : -.12); toQuat.setFromEuler(eul);
      quat.slerp(toQuat, fly);
      flip.setFromAxisAngle(X, fly * Math.PI * 2); quat.multiply(flip); // one end-over-end turn
      pos.lerp(toPos, fly); pos.y += Math.sin(fly * Math.PI) * 1.1; pos.z += Math.sin(fly * Math.PI) * 1.2;
      scl.setScalar(mix(pose.s, size, fly));
    }
    chosen.position.copy(pos); chosen.quaternion.copy(quat); chosen.scale.copy(scl);

    // Gold leaf drifts down, and swirls when the canister is shaken or the page moves
    const stir = Math.min(3, Math.hypot(hand.vx, hand.vy) * .25);
    flakes.forEach((f, i) => {
      if (!reduced) {
        f.a += dt * f.w * (1 + stir);
        f.px = mix(f.px, Math.sin(f.a * 2.1 + i) * stir * .5, .06);
        f.py = mix(f.py, stir * .5 + dy * .012, .08);
        f.y += (-f.v * .12 + f.py * .12 * f.w) * dt; f.x += (Math.sin(f.a) * .012 + f.px * .1) * dt;
        f.y -= Math.floor(f.y + .5); f.x -= Math.floor(f.x + .5);
      }
      const z = mix(-6, 4, f.z), spread = (14 - z) / 14 * 1.15;
      leaf.position.set(f.x * W * spread, f.y * 7.6 * spread, z);
      leaf.rotation.set(f.a * 1.3, f.a, f.a * .6 + i); leaf.scale.set(f.s, f.s * (.6 + (i % 5) * .1), 1); leaf.updateMatrix();
      leaves.setMatrixAt(i, leaf.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera); dirty = false;
  }

  setStyle(style); setLabel(0); resize();
  requestAnimationFrame(frame);
  return { shake, setStyle };
}
