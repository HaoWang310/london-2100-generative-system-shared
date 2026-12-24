// The isolated module (v3, 19 Dec): double-click a rack, a bay or a tank in the lattice and it opens here on its own, built by the
// module library's own generator (lib/families.js) at full detail: frames, trays, lights, the plants and their fruit, with its sizes.
(function (root) {
'use strict';
const T = root.THREE, PK = root.PK, FAM = root.FAM;
let R = null, scene, cam, world, box, ui = {}, onClose = null, need = true, mode = 'dark', LBL = [];
const V = { az: -40, el: 24, d: 12, tx: 0, ty: 0, tz: 1 };
const PAL = { dark: { bg: 0x000000, floor: 0x111111, ink: '#F0F0F0', dim: 0xCBCBC6 }, light: { bg: 0xFFFFFF, floor: 0xF0F0F0, ink: '#2B2B2B', dim: 0x4D4D4D } };
function init() {
  if (R) return;
  ui.wrap = document.getElementById('iso'); ui.cv = document.getElementById('isoview'); ui.head = document.getElementById('isohead'); ui.info = document.getElementById('isoinfo');
  R = new T.WebGLRenderer({ canvas: ui.cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(1.5, root.devicePixelRatio || 1));
  scene = new T.Scene(); cam = new T.PerspectiveCamera(35, 1, 0.05, 500); cam.up.set(0, 0, 1);
  scene.add(new T.HemisphereLight(0xffffff, 0x777777, 1.3)); const sun = new T.DirectionalLight(0xffffff, 1.3); sun.position.set(-6, -9, 14); scene.add(sun);
  world = new T.Group(); scene.add(world);
  let drag = null;
  ui.cv.addEventListener('contextmenu', e => e.preventDefault());
  ui.cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey, v: Object.assign({}, V) }; ui.cv.setPointerCapture(e.pointerId); });
  ui.cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.pan) { const k = V.d / ui.cv.clientHeight * 0.8, a = V.az * Math.PI / 180; V.tx = drag.v.tx - (dx * Math.cos(a) + dy * Math.sin(a) * 0) * k; V.ty = drag.v.ty - dx * Math.sin(a) * k; V.tz = drag.v.tz + dy * k; }
    else { V.az = drag.v.az + dx * 0.35; V.el = Math.max(-10, Math.min(89, drag.v.el + dy * 0.3)); } place(); });
  ui.cv.addEventListener('pointerup', () => { drag = null; });
  ui.cv.addEventListener('wheel', e => { e.preventDefault(); V.d = Math.max(1.2, Math.min(120, V.d * Math.exp(e.deltaY * 0.0012))); place(); }, { passive: false });
  root.addEventListener('resize', () => { if (ui.wrap.style.display === 'block') size(); });
  (function loop() { if (need && ui.wrap.style.display === 'block') { R.setClearColor(PAL[mode].bg, 1); R.render(scene, cam); need = false; } requestAnimationFrame(loop); })();
}
function size() { const w = ui.cv.clientWidth, h = ui.cv.clientHeight; R.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); place(); }
function place() {
  const az = V.az * Math.PI / 180, el = V.el * Math.PI / 180;
  cam.position.set(V.tx + V.d * Math.cos(el) * Math.sin(az), V.ty - V.d * Math.cos(el) * Math.cos(az), V.tz + V.d * Math.sin(el)); cam.lookAt(V.tx, V.ty, V.tz);
  const h = ui.cv.clientHeight || 600; LBL.forEach(L => { const d = cam.position.distanceTo(L.s.position), hh = L.px * d * 2 * Math.tan(17.5 * Math.PI / 180) / h; L.s.scale.set(hh * L.a, hh, 1); });
  need = true;
}
const mats = {};
function mat(name) {
  if (mats[name]) return mats[name];
  const c = name === 'figure' ? (mode === 'dark' ? 0xF0F0F0 : 0x2B2B2B) : name === 'water' ? (mode === 'dark' ? 0x3A4046 : 0xD6E4EE) : name === 'wall' ? (mode === 'dark' ? 0x2B2B2B : 0xCBCBC6) : PK.MATC[name] != null ? PK.MATC[name] : 0x888888;
  const op = PK.OPAC[name] != null ? PK.OPAC[name] : name === 'water' ? 0.6 : name === 'wall' ? 0.5 : 1;
  const m = new T.MeshLambertMaterial({ color: c, transparent: op < 1, opacity: op, side: T.DoubleSide });
  if (name === 'led' || name === 'ledv') { m.emissive = new T.Color(0xF0F0F0); m.emissiveIntensity = 0.6; }
  if (op < 1) m.depthWrite = false;
  return (mats[name] = m);
}
function label(txt, px) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 56; x.font = `500 ${fs}px "DM Sans","Segoe UI",Arial`; const w = Math.ceil(x.measureText(txt).width) + 16;
  c.width = w; c.height = fs + 16; x.font = `500 ${fs}px "DM Sans","Segoe UI",Arial`; x.fillStyle = PAL[mode].ink; x.textBaseline = 'middle'; x.fillText(txt, 8, c.height / 2);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.renderOrder = 10;
  LBL.push({ s, a: w / c.height, px }); return s;
}
function clear() {
  while (world.children.length) { const o = world.children.pop(); o.traverse(q => { if (q.material) { q.material.map && q.material.map.dispose(); if (!Object.values(mats).includes(q.material)) q.material.dispose(); } if (q.geometry && !Object.values(PK.G).includes(q.geometry)) q.geometry.dispose(); }); }
  LBL = [];
}
let FIT = null;
function fit(asp) {                       // frame the module by its height and by its width
  if (!FIT) return; const { c, s } = FIT, tf = 2 * Math.tan(17.5 * Math.PI / 180); asp = Math.max(0.4, asp);
  V.tx = c.x; V.ty = c.y; V.tz = c.z * 0.8; V.d = Math.max(4, 1.3 * Math.max(s.z + 1, Math.hypot(s.x, s.y) / asp) / tf);
}
function build(fk, P) {
  clear(); for (const k in mats) { mats[k].dispose(); delete mats[k]; }
  const f = FAM.F[fk]; const r = f.build(P, 2, 0); const cut = !!(r.m && r.m.cutaway); const buckets = new Map();
  for (const it of r.it) { const key = it[0], sk = PK.SPECIAL.has(key) ? key + '|' + it[5].toFixed(3) + '|' + it[7].toFixed(3) : key, id = sk + '#' + it[1];
    if (!buckets.has(id)) buckets.set(id, { key, m: it[1], list: [], it0: it }); buckets.get(id).list.push(it); }
  const bb = new T.Box3();
  for (const b of buckets.values()) {
    const sp = PK.SPECIAL.has(b.key), geo = sp ? PK.special(b.key, b.it0, cut) : PK.G[b.key]; if (!geo) continue;
    const im = new T.InstancedMesh(geo, mat(b.m), b.list.length);
    b.list.forEach((it, i) => { const m4 = sp ? PK.M4(it[2], it[3], it[4], 1, 1, 1, it[8], it[9], it[10]) : PK.M4(it[2], it[3], it[4], it[5], it[6], it[7], it[8], it[9], it[10]); im.setMatrixAt(i, m4);
      if (b.key !== 'figure') bb.expandByPoint(new T.Vector3(it[2], it[3], it[4])); });
    world.add(im);
  }
  // the sizes
  const lm = new T.LineBasicMaterial({ color: PAL[mode].dim });
  for (const d of r.dims || []) {
    const a = new T.Vector3(...d.a), b = new T.Vector3(...d.b), o = new T.Vector3(...d.o).multiplyScalar(0.35), pa = a.clone().add(o), pb = b.clone().add(o);
    world.add(new T.LineSegments(new T.BufferGeometry().setFromPoints([a, pa, b, pb, pa, pb]), lm));
    const s = label(d.t, 15); s.position.copy(pa.clone().add(pb).multiplyScalar(0.5)).add(o.clone().normalize().multiplyScalar(0.25)); world.add(s);
  }
  const fl = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshLambertMaterial({ color: PAL[mode].floor })); fl.position.z = -0.01; world.add(fl);
  if (bb.isEmpty()) bb.set(new T.Vector3(0, 0, 0), new T.Vector3(4, 4, 3));
  const c = bb.getCenter(new T.Vector3()), s = bb.getSize(new T.Vector3());
  FIT = { c, s }; fit((ui.cv.clientWidth || 800) / Math.max(1, ui.cv.clientHeight || 600)); V.az = -40; V.el = 22;
  return r;
}
function open(o) {
  init(); mode = o.mode || 'dark'; onClose = o.onClose || null;
  ui.wrap.style.display = 'block'; size();
  const r = build(o.fam, o.P);
  ui.head.innerHTML = ''; const h = document.createElement('div'); h.className = 'isot'; h.innerHTML = (o.icon || '') + '<span>' + o.title + '</span>'; ui.head.appendChild(h);
  const sb = document.createElement('div'); sb.className = 'isos'; sb.textContent = o.sub || ''; ui.head.appendChild(sb);
  ui.info.innerHTML = '';
  const add = (k, v) => { const row = document.createElement('div'); row.className = 'nr'; const a = document.createElement('span'); a.textContent = k; const b = document.createElement('b'); b.textContent = v; row.append(a, b); ui.info.appendChild(row); };
  (o.lines || []).forEach(([k, v]) => add(k, v));
  const m = r.m || {}, f1 = v => (Math.round(v * 10) / 10).toLocaleString('en-GB');
  if (m.floor) add('Floor of this piece', f1(m.floor) + ' m²'); if (m.grow) add('Growing area (all tiers)', f1(m.grow) + ' m²'); if (m.plants) add('Plants at one time', Math.round(m.plants).toLocaleString('en-GB'));
  if (m.clear) add('Clear height it needs', f1(m.clear) + ' m');
  const n = document.createElement('div'); n.className = 'hint'; n.textContent = 'Built by the module library\'s own generator, at full detail. Sizes are the library\'s proposed defaults, fitted to the 6.2 m clear under the deck. Drag to turn, right-drag to move, wheel to zoom. Esc or the cross closes it.'; ui.info.appendChild(n);
  place(); need = true;
}
function close() { if (!ui.wrap) return; ui.wrap.style.display = 'none'; clear(); if (onClose) onClose(); }
function shot(w, h) {
  const v0 = Object.assign({}, V);
  if (w) { R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fit(w / h); V.d *= 0.92; place(); }
  R.setClearColor(PAL[mode].bg, 1); R.render(scene, cam); const data = ui.cv.toDataURL('image/png');
  if (w) { R.setPixelRatio(Math.min(1.5, root.devicePixelRatio || 1)); Object.assign(V, v0); size(); }
  return data;
}
root.ISO = { open, close, shot, isOpen: () => !!ui.wrap && ui.wrap.style.display === 'block', V, place };
})(window);
