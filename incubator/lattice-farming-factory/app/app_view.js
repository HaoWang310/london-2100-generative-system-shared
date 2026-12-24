// The lattice farming factory with its farming towers, v26 (24 Dec): v25 carried forward for the shared repository. Dark by default, light and clay one click away; a live introduction in eight steps
// (tour26.js), drawn by this model itself; no column stands in a walk (LAY.cols26).
// The lattice farming factory with its farming towers, v25 (24 Dec): v24 carried forward. The approved towers and their new retail base stand in three hubs; the lattice's farm floors, walks
// and high line run on into the base; the food hub is below ground (hub25.js). Detail comes in as you zoom in (near25.js). One jump button for every type of place (stops25.js).
// The lattice farming factory, v18 (21 Dec): the public roof is the high line (p18_highline.py, option D with cycle lanes from the roof
// study): a promenade 4 to 6 m clear between kerbed meadow beds, lawn rooms and orchard groves, a cycle lane on the through-routes,
// seats in bays; bikes are wheeled between levels. The factory below is v17's, unchanged.
// v17 (20 Dec): no column in a walk (p17_armcols.py). A column a walk ran through, along an arm or at a fork
// where no room fitted, slides off the walks toward its nearest fork (in the app only, LAY.col_moves), clear of everything; the racks stop short of it.
// v16 (20 Dec): the column in the fork (p16_forkcols.py, the user's idea). At a Y fork the funnel column moves
// into the triangle (here in the app only: LAY.col_moves; the city file and the print stay), a round room (pack, store and seeding, plate
// kind 7) wraps it, sized to its funnel head, and the walks meet a ring walk round the room, a door onto each.
// v15 (20 Dec), the final app: v14 + the last two fixes of the user's list (p15_final.py). In the Y forks,
// floor where the rows did not fit is one enclosed room (nursery and seeding, pack and store, the plant room: plate kinds 4-6) with a door
// onto the walk; every ramp landing reaches a walk (his parapet cut only at the landing) and the street reaches the public roof.
// v14 (20 Dec): v13 with the vents in order: one shaft per junction core that serves the enclosed rooms,
// against the core on the rooms' side, through the lobby on floors 1 and 2, out among the planting round the core's rooflight (j01).
// Fix 2 of the user's spatial list.
// v13 (20 Dec): v12 with no door opening onto a rack: a door no indoor walk reached gets a 1.5 m
// cross-aisle straight in to the nearest walk, and the rows stop for it (p13_doors.py). Fix 1 of the user's spatial list.
// v12 (20 Dec): v11 with the crop mix set by need, not by hand. The film (S06 F1 v6) gives each resident
// 780 m2 of indoor farm floor by food group; every kind of space shares its rows among the crops the research lets grow there, in those
// proportions (equal within a group). Dark crops may stand near the glass in their own closed room. Cucumbers, peppers, fermentation
// (milk and egg proteins) and cultivated meat added; the meat, milk, fish and insects sit in the enclosed junction rooms.
// v11 (20 Dec): v10 with the deck corners filled and rounded, the glass line smoothed (no sharp corners),
// doors only where they lead somewhere and always straight, the facade drawn to the edge of every view, the decks solid when it opens.
// v10 (20 Dec): v9 + the facade (step 2): a sill band and a head band round the whole edge, glass and the chosen frame only between them, solid where a dark room is behind, doors where a walk or a ramp arrives; his parapets exactly as exported. Step 3: a clay look, the journey of junction and farm types, saved views.
// The lattice farming factory, v9 (20 Dec): v8 + smooth, continuous through-walks in the junctions and forks.
// The lattice farming factory, v8 (20 Dec): v7 + the corridor forks by the junction rules, the middle walks round the voids as main walks.
// v7 (20 Dec): v6 (his structure) + the junctions by the approved layout rules; each core comes up through the roof as a low rooflight.
// v5 (19 Dec night): v4 + junction columns moved to the heart as the core (old funnels hidden), clash rules, sunny rows in narrow stretches.
// v4 (19 Dec late): v3 + the cores placed again, at the funnel columns first, each an enclosed shaft, never inside a room.
// v3 (19 Dec evening): v2 + floor by floor in the axonometric, the walk network drawn (orange) and a walkthrough
// at eye height along it, plants as low-poly proxies near the eye, a rack opened on its own, click anything to see what it is,
// icons on the sliders, a key on the drawing, cores by one rule, and where the systems meet.
// v2: the farming laid out INSIDE the real lattice, following its curves.
// Rows, aisles, the central walk and the enclosures are offsets of the deck edge; nothing projects out of the structure;
// heights are capped by the real deck above. Junctions: daylight rows, a light-tight wall, dark racks, a hub; at the ground an
// enclosed room in its walk, vents to planting on the public deck. Cores where the ramps are too far. The top deck as a landscape.
(async function (root) { if (window.BADFILE) return;
'use strict';
const T = root.THREE, LAT = root.LAT, LAY = root.LAY, FAM = root.FAM, MOD = root.MODULE_DATA || {}, PK = root.PK, ISO = root.ISO;
const say = t => { const m = document.getElementById('msg'), c = document.querySelector('#tour:not(.gone) .cover em'); if (c && !document.getElementById('tour').classList.contains('out')) { if (t) c.textContent = t; m.style.display = 'none'; return; } m.textContent = t; m.style.display = t ? 'block' : 'none'; };
async function inflate(b64) {
  const raw = atob(b64), bin = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i);
  if (!root.DecompressionStream) throw new Error('This browser cannot unpack the data; please open the app in Chrome or Edge.');
  return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
}
say('Loading the lattice...');
const G = LAT.grid, GW = G.w, GH = G.h, CS = G.cell, FH = LAT.frame[1];
const [aPart, aCtx, aUse, aZ0, aZ1, mPos, mIdx, mPart, mKind] = await Promise.all(
  [G.part, G.ctx, G.use, G.gz0, G.gz1, LAT.mesh.pos, LAT.mesh.idx, LAT.mesh.part, LAT.mesh.kind].map(inflate));
const PART = new Uint16Array(aPart), CTX = new Uint8Array(aCtx), USE = new Uint8Array(aUse), Z0 = new Uint8Array(aZ0), Z1 = new Uint8Array(aZ1);
const PARTS = LAT.parts, PBY = {}; PARTS.forEach(p => PBY[p.id] = p);
async function polys(pk) {
  const att = new Int32Array(await inflate(pk.att)), nr = new Uint16Array(await inflate(pk.nr)), np = new Uint16Array(await inflate(pk.np)), xy = new Int16Array(await inflate(pk.xy));
  const out = []; let ri = 0, pi = 0;
  for (let i = 0; i < pk.n; i++) {
    const rings = []; let area = 0, cx = 0, cy = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let r = 0; r < nr[i]; r++) {
      const n = np[ri++], a = new Float32Array(n * 2); for (let k = 0; k < n * 2; k++) a[k] = xy[pi * 2 + k] / 10; pi += n; rings.push(a);
      let s = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n; s += a[2 * k] * a[2 * j + 1] - a[2 * j] * a[2 * k + 1]; }
      area += (r === 0 ? 1 : -1) * Math.abs(s) / 2;
      if (r === 0) { for (let k = 0; k < n; k++) { cx += a[2 * k]; cy += a[2 * k + 1]; x0 = Math.min(x0, a[2 * k]); x1 = Math.max(x1, a[2 * k]); y0 = Math.min(y0, a[2 * k + 1]); y1 = Math.max(y1, a[2 * k + 1]); } cx /= n; cy /= n; }
    }
    out.push({ a: Array.from(att.subarray(i * pk.k, i * pk.k + pk.k)), rings, area, cx, cy, bb: [x0, y0, x1, y1], i });
  }
  return out;
}
async function lines(pk) {
  const att = new Int32Array(await inflate(pk.att)), np = new Uint16Array(await inflate(pk.np)), xy = new Int16Array(await inflate(pk.xy)), zt = new Int16Array(await inflate(pk.zt));
  const out = []; let pi = 0;
  for (let i = 0; i < pk.n; i++) { const n = np[i], p = new Float32Array(n * 2), z = new Float32Array(n); let cx = 0, cy = 0;
    for (let k = 0; k < n; k++) { p[2 * k] = xy[2 * (pi + k)] / 10; p[2 * k + 1] = xy[2 * (pi + k) + 1] / 10; z[k] = zt[pi + k] / 10; cx += p[2 * k]; cy += p[2 * k + 1]; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < n; k++) { x0 = Math.min(x0, p[2 * k]); x1 = Math.max(x1, p[2 * k]); y0 = Math.min(y0, p[2 * k + 1]); y1 = Math.max(y1, p[2 * k + 1]); }
    pi += n; out.push({ kind: att[2 * i], z0: att[2 * i + 1] / 10, p, z, cx: cx / n, cy: cy / n, bb: [x0, y0, x1, y1] }); }
  return out;
}
const [SEGS, PLATES, LAND, WALLS] = await Promise.all([polys(LAY.segs), polys(LAY.plates), polys(LAY.land), lines(LAY.walls)]);
const COV = {}; for (const k of ['G', 'F1', 'F2']) COV[k] = new Uint8Array(await inflate(LAY.cov[k]));
const WALKS = LAY.walks ? await lines(LAY.walks) : [];        // the walk network: kind*10 + floor
const HL = LAY.hl ? { seats: await lines(LAY.hl.seats), dash: new Int16Array(await inflate(LAY.hl.dash)), zebra: new Int16Array(await inflate(LAY.hl.zebra)) } : null;   // v18: the high line's seats and lane paint
for (const w of (HL ? HL.seats : [])) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < w.p.length; k += 2) { x0 = Math.min(x0, w.p[k]); x1 = Math.max(x1, w.p[k]); y0 = Math.min(y0, w.p[k + 1]); y1 = Math.max(y1, w.p[k + 1]); } w.bb = [x0, y0, x1, y1]; }
for (const w of WALKS) { w.wk = Math.floor(w.kind / 10); w.fl = w.kind % 10; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < w.p.length; k += 2) { x0 = Math.min(x0, w.p[k]); x1 = Math.max(x1, w.p[k]); y0 = Math.min(y0, w.p[k + 1]); y1 = Math.max(y1, w.p[k + 1]); } w.bb = [x0, y0, x1, y1]; }
say('');

// ---------------------------------------------------------------- state
const FOLK = (() => {                     // v18: low-poly people for scale on the high line: one walking, one on a bike (facing +x)
  const { merge, M4 } = PK, cyl = new T.CylinderGeometry(1, 1, 1, 6).rotateX(Math.PI / 2), bx = new T.BoxGeometry(1, 1, 1), hd = new T.IcosahedronGeometry(1, 0), whl = new T.TorusGeometry(0.33, 0.035, 4, 12).rotateX(Math.PI / 2);
  const body = (z, lean) => [[cyl, M4(0.0, -0.09, z + 0.42, 0.07, 0.07, 0.84)], [cyl, M4(0.0, 0.09, z + 0.42, 0.07, 0.07, 0.84)], [bx, M4(lean, 0, z + 1.12, 0.24, 0.4, 0.6, 0, lean, 0)], [hd, M4(lean * 1.6, 0, z + 1.58, 0.12, 0.12, 0.13)]];
  const walk = merge(body(0, 0));
  const bike = merge([[whl, M4(-0.52, 0, 0.34, 1, 1, 1)], [whl, M4(0.52, 0, 0.34, 1, 1, 1)], [bx, M4(0, 0, 0.62, 1.0, 0.05, 0.05, 0, -0.25, 0)], [bx, M4(0.45, 0, 0.75, 0.05, 0.5, 0.05)],
    [cyl, M4(-0.1, -0.1, 0.62, 0.06, 0.06, 0.55, 0, 0.35, 0)], [cyl, M4(-0.1, 0.1, 0.62, 0.06, 0.06, 0.55, 0, -0.35, 0)], [bx, M4(0.05, 0, 1.16, 0.24, 0.38, 0.55, 0, 0.45, 0)], [hd, M4(0.3, 0, 1.52, 0.12, 0.12, 0.13)]]);
  return { walk, bike };
})();
const KL = 'lf-v26-look', KM = 'lf-v26-mix';
const clone = o => JSON.parse(JSON.stringify(o));
const LOOK0 = { mode: 'dark', colour: 'dark', soft: true, proj: 'axo', ghost: true, ground: true, columns: true, encl: true, names: true, solid: true, fill: 'all', cores: true, land: true, circ: false, walks: true, cov: false, plants: true, meet: false, fac: 'A', hub: { Centre: true, 'North-west': true, 'South-east': true } };
let LOOK = Object.assign(clone(LOOK0), JSON.parse(localStorage.getItem(KL) || '{}'));
const saveL = () => localStorage.setItem(KL, JSON.stringify(LOOK));

// ---------------------------------------------------------------- the systems, from the module library and the indoor research's placement data
const BF = {}; (MOD.families || []).forEach(f => BF[f.id] = f);
const ENT = [
  { k: 'racksG', fam: 'racks', P: { crop: 'lettuce' }, b: 'F01', name: 'Leafy greens and herbs (racks)', col: 0xAFC194, rep: 'shelves', desc: 'Lettuce, kale and basil in trays, up to nine tiers under LED light.' },
  { k: 'racksS', fam: 'racks', P: { crop: 'strawberry' }, b: 'F02', name: 'Strawberries (racks)', col: 0xE8684A, rep: 'shelves', desc: 'Strawberry plants in gullies, the fruit hanging over the edge, under LED light.' },
  { k: 'racksW', fam: 'racks', P: { crop: 'wheat' }, b: 'F03', name: 'Dwarf wheat (racks)', col: 0xF2D99E, rep: 'shelves', desc: 'Dwarf wheat in deep trays under LED light, about four harvests a year.' },
  { k: 'columns', fam: 'columns', P: {}, b: 'F01', name: 'Herbs (vertical columns)', col: 0xCFDCBC, rep: 'shelves', pitch: 0.6, desc: 'Herbs growing out of vertical pipes.' },
  { k: 'rootbox', fam: 'rootbox', P: {}, b: 'F04', name: 'Potatoes (root boxes)', col: 0xEFA65C, rep: 'box', h: 1.6, desc: 'Potatoes in deep boxes, the roots misted in the dark, the leaves on top.' },
  { k: 'highwire', fam: 'highwire', P: { roof: 0 }, b: 'F05', name: 'Tomatoes (high-wire bays)', col: 0x647741, rep: 'canopy', h: 4.8, desc: 'Tomato vines trained up wires 4 to 5 m tall, in the daylight behind the glass.' },
  { k: 'highwireC', fam: 'highwire', P: { roof: 0, crop: 'cucumber' }, b: 'F05', name: 'Cucumbers (high-wire bays)', col: 0x90A470, rep: 'canopy', h: 4.8, desc: 'Cucumber vines trained up wires 4 to 5 m tall, in the daylight behind the glass.' },
  { k: 'highwireP', fam: 'highwire', P: { roof: 0, crop: 'pepper' }, b: 'F05', name: 'Sweet peppers (high-wire bays)', col: 0x5E6A48, rep: 'canopy', h: 4.8, desc: 'Pepper plants trained up wires, in the daylight behind the glass.' },
  { k: 'algae', fam: 'algae', P: {}, b: 'F11', name: 'Algae (clear tubes)', col: 0x445428, rep: 'shelves', pitch: 0.5, h: 3.0, desc: 'Spirulina in walls of clear tubes, in daylight.' },
  { k: 'aqua', fam: 'aqua', P: {}, b: 'F10', name: 'Fish (tanks and rafts)', col: 0xD6E4EE, rep: 'tank', h: 1.4, desc: 'Fish in tanks; their water feeds lettuce floating on rafts.' },
  { k: 'insects', fam: 'insects', P: {}, b: 'F09', name: 'Insects (stacked crates)', col: 0x7C7C7C, rep: 'shelves', pitch: 0.4, h: 3.6, desc: 'Mealworms in stacked crates, fed on the crop waste.' },
  { k: 'mushroom', fam: 'mushroom', P: {}, b: 'F08', name: 'Mushrooms (shelves)', col: 0xF0F0F0, rep: 'shelves', pitch: 0.45, h: 3.6, desc: 'Oyster mushrooms on substrate blocks, in the dark and the damp.' },
  { k: 'ferment', fam: 'fermenter', P: { prod: 'milk' }, b: 'F12', name: 'Milk and egg proteins (fermentation)', col: 0xCBCBC6, rep: 'vessel', h: 4.4, desc: 'Steel vessels in which microbes make milk and egg proteins, in a closed room.' },
  { k: 'meat', fam: 'fermenter', P: { prod: 'meat' }, b: 'F14', name: 'Cultivated meat (bioreactors)', col: 0x4D4D4D, rep: 'vessel', h: 4.4, desc: 'Bioreactors in which animal cells grow into meat, in a clean closed room.' },
  { k: 'walk', fam: null, name: 'Left open: packing, store, maintenance', col: null, desc: 'Floor left free for packing, storage and maintenance.' }];
// small drawings of what grows, for the sliders, the key and the info card (palette colours only)
const ICON = {
  highwireC: '<path d="M10 19C10 13 8 9 10 2" stroke="#647741" stroke-width="1.3" fill="none"/><path d="M10 6C13 4.5 15.5 5 17 7 14.5 8 12 7.6 10 6ZM9.5 9C6.5 7.5 4 8 2.5 10 5 11 7.5 10.6 9.5 9Z" fill="#647741"/><g fill="#A9B57F" stroke="#647741" stroke-width=".6"><rect x="11.2" y="10" width="2.8" height="7.5" rx="1.4"/><rect x="5.6" y="11.5" width="2.8" height="6.5" rx="1.4"/></g>',
  highwireP: '<path d="M10 19C10 13 8 9 10 2" stroke="#647741" stroke-width="1.3" fill="none"/><path d="M10 6C13 4.5 15.5 5 17 7 14.5 8 12 7.6 10 6ZM9.5 9C6.5 7.5 4 8 2.5 10 5 11 7.5 10.6 9.5 9Z" fill="#647741"/><g fill="#EFA65C"><path d="M11.6 11h3.8v4.4a1.9 1.9 0 0 1-3.8 0Z"/><path d="M4.8 12.2h3.6v3.9a1.8 1.8 0 0 1-3.6 0Z"/></g>',
  ferment: '<rect x="6" y="2.5" width="8" height="13.5" rx="4" fill="#CBCBC6" stroke="#6E6E6E" stroke-width=".8"/><path d="M7.2 19l1.4-3M12.8 19l-1.4-3" stroke="#6E6E6E" stroke-width="1.1"/><circle cx="10" cy="8" r="1.6" fill="#F0F0F0"/><circle cx="8.6" cy="11.5" r=".9" fill="#F0F0F0"/>',
  meat: '<rect x="6" y="2.5" width="8" height="13.5" rx="4" fill="#4D4D4D" stroke="#7C7C7C" stroke-width=".8"/><path d="M7.2 19l1.4-3M12.8 19l-1.4-3" stroke="#7C7C7C" stroke-width="1.1"/><circle cx="10" cy="9.2" r="2.2" fill="#E8684A"/>',
  racksG: '<path d="M10 18C5 18 2.5 14 2.5 10.5 5.5 10.5 8 12 10 15 12 12 14.5 10.5 17.5 10.5 17.5 14 15 18 10 18Z" fill="#AFC194"/><path d="M10 15C8.3 12.5 7.6 8.6 9 4.5 10.4 8.6 11.7 12.5 10 15Z" fill="#647741"/><path d="M10 15C7 13.5 4.6 10.8 4 7.5 7 8.3 9 11 10 15ZM10 15C13 13.5 15.4 10.8 16 7.5 13 8.3 11 11 10 15Z" fill="#90A470"/>',
  racksS: '<path d="M10 18.5C5.5 16.5 3.5 12.5 4.5 9.5 5.5 7 8 7 10 8.2 12 7 14.5 7 15.5 9.5 16.5 12.5 14.5 16.5 10 18.5Z" fill="#E8684A"/><path d="M5.5 7.5 8 5.5 10 7 12 5.5 14.5 7.5 12 8.2 10 7.6 8 8.2Z" fill="#647741"/><path d="M10 7V3" stroke="#647741" stroke-width="1.3"/><g fill="#F2D99E"><circle cx="8" cy="11" r=".6"/><circle cx="12" cy="11" r=".6"/><circle cx="10" cy="13.5" r=".6"/><circle cx="7.6" cy="14" r=".6"/><circle cx="12.4" cy="14" r=".6"/><circle cx="10" cy="16.2" r=".6"/></g>',
  racksW: '<path d="M10 19V4" stroke="#A9B57F" stroke-width="1.2"/><g fill="#F2D99E"><ellipse cx="8.3" cy="6" rx="1.4" ry="2.2" transform="rotate(-25 8.3 6)"/><ellipse cx="11.7" cy="6" rx="1.4" ry="2.2" transform="rotate(25 11.7 6)"/><ellipse cx="8.3" cy="9.5" rx="1.4" ry="2.2" transform="rotate(-25 8.3 9.5)"/><ellipse cx="11.7" cy="9.5" rx="1.4" ry="2.2" transform="rotate(25 11.7 9.5)"/><ellipse cx="8.3" cy="13" rx="1.4" ry="2.2" transform="rotate(-25 8.3 13)"/><ellipse cx="11.7" cy="13" rx="1.4" ry="2.2" transform="rotate(25 11.7 13)"/><ellipse cx="10" cy="3.2" rx="1.2" ry="2"/></g>',
  columns: '<rect x="8.5" y="2" width="3" height="16" fill="#CBCBC6"/><g fill="#CFDCBC"><ellipse cx="6" cy="5" rx="3" ry="1.5"/><ellipse cx="14" cy="8" rx="3" ry="1.5"/><ellipse cx="6" cy="11" rx="3" ry="1.5"/><ellipse cx="14" cy="14" rx="3" ry="1.5"/><ellipse cx="6" cy="17" rx="3" ry="1.5"/></g>',
  rootbox: '<path d="M10 9C9 6 6 4 3.5 4.5 4.5 7 7 8.5 10 9ZM10 9C11 6 14 4 16.5 4.5 15.5 7 13 8.5 10 9Z" fill="#90A470"/><rect x="2.5" y="9" width="15" height="9" fill="#4D4D4D"/><g fill="#EFA65C"><ellipse cx="7" cy="14" rx="2.3" ry="1.6"/><ellipse cx="13" cy="15" rx="2.6" ry="1.8"/><ellipse cx="10.5" cy="11.8" rx="1.6" ry="1.2"/></g>',
  highwire: '<path d="M10 19C10 13 8 9 10 2" stroke="#647741" stroke-width="1.3" fill="none"/><path d="M10 6C13 4.5 15.5 5 17 7 14.5 8 12 7.6 10 6ZM9.5 11C6.5 9.5 4 10 2.5 12 5 13 7.5 12.6 9.5 11Z" fill="#647741"/><g fill="#E8684A"><circle cx="13" cy="12.5" r="2.2"/><circle cx="15.3" cy="15.4" r="1.9"/><circle cx="11.6" cy="16" r="1.7"/></g><circle cx="7" cy="16.5" r="1.7" fill="#EFA65C"/>',
  algae: '<g fill="#445428" stroke="#A9B57F" stroke-width=".8"><rect x="3" y="2.5" width="3.4" height="15" rx="1.7"/><rect x="8.3" y="2.5" width="3.4" height="15" rx="1.7"/><rect x="13.6" y="2.5" width="3.4" height="15" rx="1.7"/></g>',
  aqua: '<path d="M2 10C5 6 10 5.5 14 9.2L18 6.5V13.5L14 10.8C10 14.5 5 14 2 10Z" fill="#D6E4EE"/><circle cx="5.5" cy="9.4" r=".9" fill="#3A4046"/><path d="M1 17.5C3.5 16 5 19 7.5 17.5S11.5 16 14 17.5 17.5 19 19 17.5" stroke="#D6E4EE" fill="none"/>',
  insects: '<ellipse cx="10" cy="10" rx="7.5" ry="3" fill="#7C7C7C"/><path d="M5 7.5V12.5M7.5 7.2V12.8M10 7V13M12.5 7.2V12.8M15 7.5V12.5" stroke="#CBCBC6" stroke-width=".9"/><circle cx="17.4" cy="10" r="1.6" fill="#4D4D4D"/>',
  mushroom: '<path d="M2.5 10C2.5 5.5 6 3 10 3S17.5 5.5 17.5 10Z" fill="#F0F0F0"/><path d="M8 10H12L12.6 17.5H7.4Z" fill="#CBCBC6"/><circle cx="7" cy="6.5" r=".8" fill="#CBCBC6"/><circle cx="12" cy="5.5" r=".8" fill="#CBCBC6"/>',
  walk: '<rect x="3" y="3" width="14" height="14" fill="none" stroke="#7C7C7C" stroke-width="1.2"/><path d="M3 9L9 3M3 15L15 3M7 17L17 7M13 17L17 13" stroke="#7C7C7C" stroke-width=".9"/>',
  sun: '<circle cx="10" cy="10" r="3.6" fill="#F2D99E"/><path d="M10 1.5V4M10 16V18.5M1.5 10H4M16 10H18.5M4 4L5.8 5.8M14.2 14.2L16 16M4 16L5.8 14.2M14.2 5.8L16 4" stroke="#F2D99E" stroke-width="1.3"/>',
  moon: '<path d="M13.5 15.8A7 7 0 1 1 13.5 4.2 5.5 5.5 0 0 0 13.5 15.8Z" fill="#7C7C7C"/>',
  room: '<rect x="3" y="5" width="14" height="12" fill="none" stroke="#CBCBC6" stroke-width="1.5"/><path d="M8 5V2H12V5" stroke="#CBCBC6" fill="none" stroke-width="1.2"/>',
  core: '<circle cx="10" cy="10" r="7" fill="#EFA65C"/><path d="M6.5 13.5H8.5V11.5H10.5V9.5H12.5V7.5H14" stroke="#2B2B2B" stroke-width="1.3" fill="none"/>',
  ramp: '<path d="M2 16H18L18 6Z" fill="#EFA65C"/>',
  walkin: '<rect x="1" y="8" width="18" height="4" fill="#EFA65C"/>',
  walkout: '<g fill="#EFA65C"><rect x="1" y="8" width="5" height="4"/><rect x="8" y="8" width="5" height="4"/><rect x="15" y="8" width="4" height="4"/></g>',
  vent: '<circle cx="10" cy="10" r="8" fill="#90A470"/><rect x="7" y="7" width="6" height="6" fill="#6E6E6E"/>',
  tree: '<rect x="9" y="11" width="2" height="8" fill="#5E6A48"/><circle cx="10" cy="8" r="6" fill="#A9B57F"/>',
  strip: '<rect x="1" y="5" width="18" height="10" fill="#647741"/>',
  beds: '<rect x="1" y="3" width="18" height="4" fill="#F2D99E"/><rect x="1" y="9" width="18" height="4" fill="#F2D99E"/><rect x="1" y="15" width="18" height="3" fill="#F2D99E"/>'
};
const icon = (k, s = 16) => ICON[k] ? `<svg class="ic ic-${k}" width="${s}" height="${s}" viewBox="0 0 20 20">${ICON[k]}</svg>` : '';
// the piece of each family the isolated view builds: one bay, light enough to turn round
const ISO_P = { racks: { L: 7.2, racks: 2, aisle: 1.2 }, columns: { L: 4, rows: 2 }, rootbox: { n: 2 }, highwire: { bays: 1, L: 8 }, mushroom: { L: 8 }, insects: { sx: 6, rows: 2 }, algae: { pl: 6 }, aqua: {} };
// how the near plants are spaced (m)
const CROPV = { racksG: { sp: 0.24, tiers: 1 }, racksS: { sp: 0.26, tiers: 1 }, racksW: { sp: 0.14, tiers: 1 }, columns: { sp: 0.3, tiers: 1 }, rootbox: { sp: 0.45 }, highwire: { sp: 0.5 }, highwireC: { sp: 0.5 }, highwireP: { sp: 0.5 },
  algae: { sp: 0.32 }, aqua: { sp: 0.3 }, insects: { sp: 0.7, tiers: 1 }, mushroom: { sp: 0.42, tiers: 1 } };
const EK = {}; ENT.forEach(e => EK[e.k] = e);
for (const e of ENT) {                       // each family at its default size from the library, tiers filled to the 6.2 m clear
  if (!e.fam || !FAM || !FAM.F[e.fam]) { e.H = e.h || 2.4; e.ratio = 0; continue; }
  const f = FAM.F[e.fam], P = {}; f.params.forEach(p => P[p[0]] = p[3]); Object.assign(P, e.P);
  const tp = f.params.find(p => p[0] === 'tiers');
  if (tp) { for (let t = tp[4]; t <= tp[5]; t++) { const r = f.build(Object.assign({}, P, { tiers: t }), 0, 0); if (r.m.clear <= 6.2 + 1e-6) P.tiers = t; } }
  const r = f.build(P, 0, 0); e.P0 = P; e.H = e.h || Math.min(r.m.clear, 6.2) - 0.4; e.ratio = r.m.grow ? r.m.grow / r.m.floor : 0;
  if (!e.pitch) e.pitch = P.tiers ? Math.max(0.35, (Math.min(r.m.clear, 6.2) - 0.6) / P.tiers) : 0.6;
  const y = BF[e.b] && BF[e.b].proposed && BF[e.b].proposed.yield_growing_area; e.yield = y && y.default != null ? y.default : null;
}
const ZONES = [
  ['J_core', 'Junction ground: the enclosed room', 'G', 'enclosed and dark'],
  ['G_edge', 'Ground: daylight rows behind the glass', 'G', 'enclosed with daylight'],
  ['G_deep', 'Ground: dark rows', 'G', 'enclosed and dark'],
  ['F1_edge', 'Floor 1 (+7.2 m): daylight rows', 'F1', 'enclosed with daylight'],
  ['F1_deep', 'Floor 1 (+7.2 m): dark racks', 'F1', 'enclosed and dark'],
  ['F2_edge', 'Floor 2 (+14.4 m): daylight rows', 'F2', 'enclosed with daylight'],
  ['F2_deep', 'Floor 2 (+14.4 m): dark racks', 'F2', 'enclosed and dark']];
const ZK = {}; ZONES.forEach(z => ZK[z[0]] = z);
const LEVEL = { G: 'ground', F1: 'low decks', F2: 'high decks' };
const ROOM = new Set(['aqua', 'insects', 'mushroom', 'ferment', 'meat']), ROOM_ONLY = new Set(['aqua', 'insects', 'ferment', 'meat']);
// The mix by need (v12). The film (S06 F1 v6): each resident needs 780 m2 of indoor farm floor, by food group. A group's floor goes to the
// lattice systems that grow it, each in proportion to how many of the research's crops (B_crops, lattice places) it grows:
// greens racks 5 (lettuce, spinach, kale, pak choi, microgreens), herb columns 1 (basil), fruit racks 2 (strawberry, chilli), high wires 1 each
// (tomato, cucumber, sweet pepper), root boxes 1 (potato); grain racks: wheat, rice; insects 3, mushrooms 3, algae 2. Oil and sugar: no indoor
// system yet. Milk fermentation needs 13.4 m clear (the lattice has 6.2 m), so dairy goes to the tower bases.
const NEED = [['Meat', 200, { meat: 1 }], ['Cereals and rice', 170, { racksW: 2 }],
  ['Fruit and vegetables', 130, { racksG: 5, columns: 1, racksS: 2, highwire: 1, highwireC: 1, highwireP: 1, rootbox: 1 }],
  ['Dairy', 120, { ferment: 1 }], ['Oil and sugar', 80, {}], ['Fish', 60, { aqua: 4 }], ['Eggs and other', 20, { insects: 3, mushroom: 3, algae: 2 }]];
const NEED_TOT = NEED.reduce((t, g) => t + g[1], 0), TGT = {};
NEED.forEach(([g, m2, w]) => { const t = Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) TGT[k] = m2 * w[k] / t; });
const MIX0 = {};                             // every kind of space: the crops that may grow there, in the proportions of the need
ZONES.forEach(z => { const ok = ENT.filter(e => TGT[e.k] && (compat(e, z[0], 'J').ok || compat(e, z[0], 'C').ok)), t = ok.reduce((a, e) => a + TGT[e.k], 0);
  MIX0[z[0]] = {}; ok.forEach(e => MIX0[z[0]][e.k] = Math.max(1, Math.round(100 * TGT[e.k] / t))); });
let MIX = Object.assign(clone(MIX0), JSON.parse(localStorage.getItem(KM) || '{}'));
const saveM = () => localStorage.setItem(KM, JSON.stringify(MIX));
function compat(e, zone, type) {
  if (e.k === 'walk') return { ok: true };
  if (zone === 'J_core' && !ROOM.has(e.k)) return { ok: false, why: 'rows, not the room' };
  if (zone !== 'J_core' && ROOM_ONLY.has(e.k)) return { ok: false, why: 'in the enclosed room' };
  const z = ZK[zone], b = BF[e.b], p = b && b.placement; if (!p) return { ok: false, why: 'no placement data yet' };
  const cd = p.conditions || [];                // a dark crop near the glass stands in its own closed growing room (light-tight)
  if (!cd.includes(z[3]) && !(z[3] === 'enclosed with daylight' && cd.includes('enclosed and dark'))) return { ok: false, why: zone.endsWith('edge') ? 'needs the dark' : 'needs daylight' };
  if (!(p.vertical || []).includes(LEVEL[z[2]])) return { ok: false, why: 'not on this level' };
  const lp = String(p.lattice_part || '');
  if (lp.includes('not in the lattice')) return { ok: false, why: 'not in the lattice' };
  if (type === 'J' && !lp.includes('junction')) return { ok: false, why: 'corridors only' };
  if (type === 'C' && !lp.includes('corridor') && !lp.includes('deck edge')) return { ok: false, why: 'junctions only' };
  if (z[2] !== 'G' && !p.fits_deck_load && !p.light_version_fits_deck) return { ok: false, why: 'too heavy for a deck' };
  if (p.clear_min_m && p.clear_min_m > 6.2) return { ok: false, why: 'too tall' };
  return { ok: true };
}
const FLN = ['G', 'F1', 'F2'], FLZ = [0, 7.2, 14.4];
const zoneKey = s => s.a[2] === 2 ? 'J_core' : FLN[s.a[1]] + (s.a[2] === 0 ? '_edge' : '_deep');
function hash(a, b, c) { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
function sysOf(s) {                          // one system for each run of a ring within about 40 m, so systems read as bands, not confetti
  const zk = zoneKey(s), m = MIX[zk] || {}, t = PBY[s.a[0]] ? PBY[s.a[0]].type : 'C'; let tot = 0; const ok = [];
  for (const k in m) { const e = EK[k]; if (!e || !(m[k] > 0)) continue; if (!compat(e, zk, t).ok) continue; ok.push([e, m[k]]); tot += m[k]; }
  if (!tot) return EK.walk;
  let r = hash(s.a[0] * 7 + s.a[1], s.a[3] * 13 + s.a[2], Math.floor(s.cx / 40) * 1000 + Math.floor(s.cy / 40)) * tot;
  for (const [e, w] of ok) { if ((r -= w) <= 0) return e; } return ok[ok.length - 1][0];
}

// ---------------------------------------------------------------- three.js scene
const canvas = document.getElementById('view');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(1.5, root.devicePixelRatio || 1)); renderer.localClippingEnabled = true;
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); say('The graphics card stopped drawing. Reload the page, and show the detail in one part only.'); });
const scene = new T.Scene();
const camO = new T.OrthographicCamera(-1, 1, 1, -1, -6000, 6000); camO.up.set(0, 0, 1);
const camP = new T.PerspectiveCamera(35, 1, 1, 20000); camP.up.set(0, 0, 1);
const hemi = new T.HemisphereLight(0xffffff, 0x666666, 1.3); scene.add(hemi); const sun = new T.DirectionalLight(0xffffff, 1.4); sun.position.set(-800, -1200, 1500); scene.add(sun);
const under = new T.DirectionalLight(0xffffff, 0); under.position.set(300, 500, -1000); scene.add(under);   // lights the decks' undersides while walking, so a ceiling reads as one
// clipping planes: 0-3 the part's box, 4 the cut from above (a plan, or one floor), 5-6 the section, 7 the cut from below (this floor only)
const PL = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new T.Plane(new T.Vector3(1, 0, 0), 1e7)), PLBOX = PL.slice(0, 5), GPL = [0, 1, 2, 3, 5, 6, 7].map(i => PL[i]), SECD = 30;
const STATE = { sel: 0, hov: 0, box: null, plan: null, sec: null, inPart: 0, floor: 'all', only: false };
const WK = { on: false, play: false, pts: null, cum: null, len: 0, s: 0, speed: 1.4, yaw: 0, pitch: -4, fl: 0, wk: 1, name: '', prevV: null, tick: 0 };
const FZ = { G: 0, F1: 7.2, F2: 14.4 }, FI = { G: 0, F1: 1, F2: 2, TOP: 3 };
let need = true;
function setClip() {
  const b = WK.on ? null : STATE.box;
  if (b) { PL[0].set(new T.Vector3(1, 0, 0), -b[0]); PL[1].set(new T.Vector3(-1, 0, 0), b[2]); PL[2].set(new T.Vector3(0, 1, 0), -b[1]); PL[3].set(new T.Vector3(0, -1, 0), b[3]); }
  else for (let i = 0; i < 4; i++) PL[i].set(new T.Vector3(1, 0, 0), 1e7);
  const f = STATE.floor; let top = STATE.plan != null ? STATE.plan : STATE.sec ? 45 : 1e7;
  if (FZ[f] != null && STATE.plan == null) top = Math.min(top, FZ[f] + 5.6);          // one floor: cut just under the deck above, so you look in
  if (f === 'B') top = -2.4; else if (f === 'F2' && hubOf(STATE.inPart)) top = 19.6;                                                            // the basement: everything above it lifted off, the ground kept round it
  PL[4].set(new T.Vector3(0, 0, -1), WK.on ? 1e7 : top); treeCut(WK.on ? 1e7 : top, !WK.on && STATE.only && (f === 'F1' || f === 'F2') ? FZ[f] - 1.1 : -1e7);
  if (!WK.on && STATE.only && (f === 'F1' || f === 'F2')) PL[7].set(new T.Vector3(0, 0, 1), -(FZ[f] - 1.1)); else PL[7].set(new T.Vector3(0, 0, 1), 1e7);
  if (STATE.sec && !WK.on) { const s = STATE.sec; PL[5].set(s.dir === 'x' ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0), -s.at); PL[6].set(s.dir === 'x' ? new T.Vector3(0, -1, 0) : new T.Vector3(-1, 0, 0), s.at + SECD); }
  else { PL[5].set(new T.Vector3(1, 0, 0), 1e7); PL[6].set(new T.Vector3(1, 0, 0), 1e7); }
  if (gGhost) gGhost.visible = LOOK.ghost && !STATE.sec && !WK.on && f === 'all' && !LOOK.circ;
  allDefs(); hubLod(); secMarks(); floorBar(); need = true;
}
const M = (c, op, extra, kind) => { const m = new T.MeshLambertMaterial(Object.assign({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1, clippingPlanes: kind === 'gnd' ? GPL : PL, side: T.DoubleSide }, extra || {})); m.userData.kind = kind; setDefs(m); return m; };
const UNIT = new T.BoxGeometry(1, 1, 1);
// ---------------------------------------------------------------- v25 (24 Dec): the three farming towers on their retail base, in three of the hubs, as one system with the lattice
// The towers are the approved ones, drawn exactly as modelled (tow_data.js, p25_towers.py). Round them the lattice's farm floors, walks and high line run on into the
// base (hub_*.json, p25_junction.py); below the ground the base has its food hub (basement.json). Inside a hub's outline the old lattice is not drawn. Each hub can go back to farm.
// ---- v26: what the introduction needs from the drawing itself: the levels can move apart, and a front of light can pass over what a step makes.
// Nothing is rebuilt for it: a few numbers per material, read by every shader. All at 0 the drawing is exactly the app's own.
// tZ: how far each level (ground, floor 1, floor 2, roof) is lifted; tVis: how much of each level is shown; tRg: where the front starts (x, y), how far it runs, how much later each level comes; tRim: how bright the edge of the shown piece is; tBg: the page's own colour
const TU = { tZ: { value: new T.Vector4(0, 0, 0, 0) }, tVis: { value: new T.Vector4(1, 1, 1, 1) }, tRg: { value: new T.Vector4(1226, 957, 1500, 0) }, tRim: { value: 1 }, tBg: { value: new T.Color(0) } };
// per material: tEs = 0 never lifted, 1 lifted with its level, 2 stretched between two levels (ramps, columns, cores); tRv = the part still hidden, 0 to 1 (10 to 11: rising from the ground instead of spreading); tDm = how far it fades into the page beyond the front's reach
const tuOf = m => m.userData.tu || (m.userData.tu = { tEs: { value: 0 }, tRv: { value: 0 }, tDm: { value: 0 } });
T.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, TU, tuOf(this)); };
T.ShaderChunk.common += `
uniform vec4 tZ; uniform vec4 tVis; uniform vec4 tRg; uniform float tEs; uniform float tRv; uniform float tRim; uniform float tDm; uniform vec3 tBg; float tGl = 0.0; float tFd = 0.0;
`;
{ const a = 'mvPosition = modelViewMatrix * mvPosition;'; if (!T.ShaderChunk.project_vertex.includes(a)) throw new Error('three.js changed: project_vertex');
  T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace(a, `
#define TMOV
vec4 tP0 = modelViewMatrix * mvPosition; float tSh = 0.0;
if ( tEs > 0.5 ) { float tz = ( modelMatrix * mvPosition ).z;
#ifdef USE_INSTANCING
  if ( tEs < 1.5 ) tz = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).z;
#endif
  float tl = clamp( floor( ( tz + 0.9 ) / 7.2 ), 0.0, 3.0 ); tSh = tl < 0.5 ? tZ.x : tl < 1.5 ? tZ.y : tl < 2.5 ? tZ.z : tZ.w;
  if ( tEs > 1.5 ) tSh = mix( tSh, tl < 0.5 ? tZ.y : tl < 1.5 ? tZ.z : tZ.w, clamp( ( tz - 7.2 * tl - 1.3 ) / 5.0, 0.0, 1.0 ) ); }
mvPosition = tP0 + viewMatrix * vec4( 0.0, 0.0, tSh, 0.0 );`);
  const b = 'vClipPosition = - mvPosition.xyz;'; if (!T.ShaderChunk.clipping_planes_vertex.includes(b)) throw new Error('three.js changed: clipping_planes_vertex');
  T.ShaderChunk.clipping_planes_vertex = T.ShaderChunk.clipping_planes_vertex.replace(b, '\n#ifdef TMOV\n  vClipPosition = - tP0.xyz;\n#else\n  vClipPosition = - mvPosition.xyz;\n#endif\n'); }
T.ShaderChunk.clipping_planes_fragment += `
#if NUM_CLIPPING_PLANES > 0
if ( tEs > 0.5 || tRv > 0.0 || tDm > 0.0 ) { vec3 tw = transpose( mat3( viewMatrix ) ) * ( - vClipPosition - viewMatrix[ 3 ].xyz ); float tl = clamp( floor( ( tw.z + 0.9 ) / 7.2 ), 0.0, 3.0 ), td = length( tw.xy - tRg.xy ) / tRg.z;
  if ( tEs > 0.5 ) { float v = tl < 0.5 ? tVis.x : tl < 1.5 ? tVis.y : tl < 2.5 ? tVis.z : tVis.w; if ( v < 1.0 ) { v *= 1.08; if ( td >= v ) discard; tGl = tRim * smoothstep( v - 0.07, v, td ); } }
  if ( tDm > 0.0 ) tFd = tDm * smoothstep( 0.96, 1.3, td );
  if ( tRv >= 10.0 ) { float f = ( 11.0 - tRv ) * 256.0 - 11.0; if ( tw.z > f ) discard; if ( tRv > 10.0 ) tGl = max( tGl, smoothstep( f - 7.0, f, tw.z ) ); }
  else if ( tRv > 0.0 ) { float f = ( 1.0 - tRv ) * ( 1.08 + 3.0 * tRg.w ), d = td + tl * tRg.w; if ( d >= f ) discard; tGl = max( tGl, smoothstep( f - 0.07, f, d ) ); } }
#endif
`;
T.ShaderChunk.opaque_fragment += `
gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0 ), tGl * 0.7 );
gl_FragColor.rgb = mix( gl_FragColor.rgb, tBg, tFd );
`;
const TOW = root.TOW, H25 = root.HUB25, BSM = root.BASEMENT, D2 = Math.PI / 180;
const HUBS = Object.keys(H25).map((name, i) => { const d = H25[name], f = d.frame; return { name, i, id: 901 + i, cx: f.x, cy: f.y, turn: f.turn, a: f.turn * D2, ro: d.ro, rm: Math.max(...d.ro), d }; });
const toW = (h, x, y) => { const c = Math.cos(h.a), s = Math.sin(h.a); return [h.cx + x * c - y * s, h.cy + x * s + y * c]; };
for (const h of HUBS) {                       // each hub is also a part you can go into, like a junction
  const P = h.ro.map((r, k) => toW(h, r * Math.cos(k * 1.5 * D2), r * Math.sin(k * 1.5 * D2))), X = P.map(p => p[0]), Y = P.map(p => p[1]); let A = 0; P.forEach((p, k) => { const q = P[(k + 1) % 240]; A += (p[0] * q[1] - q[0] * p[1]) / 2; });
  PBY[h.id] = h.part = { id: h.id, name: h.name + ' hub', type: 'H', hub: h.i, cx: h.cx, cy: h.cy, bbox: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], footprint: h.d.stats.high_line.deck_m2 };
}
LOOK.hub = { Centre: true, 'North-west': true, 'South-east': true };      // the app always opens with its towers; the switches last until it is closed
let HOFF = null, WEDGE = null;                // a hub shown as farm for one stop only; the hub whose front is opened (the section through two towers)
const hubOn = h => !!LOOK.hub[h.name] && HOFF !== h.name, hubsOn = () => HUBS.filter(hubOn), hubBy = n => HUBS.find(h => h.name === n), hubOf = id => HUBS.find(h => h.id === id), hasB = () => STATE.inPart ? !!hubOf(STATE.inPart) && hubOn(hubOf(STATE.inPart)) : hubsOn().length > 0;      // hasB: is there a floor below ground here

const hubAt = (x, y, m = 0) => HUBS.find(h => { if (!hubOn(h)) return false; const dx = x - h.cx, dy = y - h.cy, d = Math.hypot(dx, dy); if (d > h.rm + m) return false;
  const a = (((Math.atan2(dy, dx) - h.a) / (Math.PI / 120)) % 240 + 240) % 240, k = Math.floor(a), t = a - k; return d < h.ro[k % 240] * (1 - t) + h.ro[(k + 1) % 240] * t + m; });
const gf = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.0'; };
T.ShaderChunk.clipping_planes_pars_fragment += `
#if NUM_CLIPPING_PLANES > 0 && defined( HUBM ) && ! defined( PLUG )
#ifdef GND
const float HR[240] = float[240]( ${BSM.ro.map(gf).join(', ')} );
#else
const float HR[${HUBS.length * 240}] = float[${HUBS.length * 240}]( ${HUBS.map(h => h.ro.map(gf).join(', ')).join(', ')} );
#endif
bool inHub( vec2 q, float t, float rm, int n ) {
  float d = length( q ); if ( d > rm ) return false;
  float a = mod( ( atan( q.y, q.x ) - t ) * 38.1971863, 240.0 ); int i = int( floor( a ) ) % 240; return d < mix( HR[ n + i ], HR[ n + ( i + 1 ) % 240 ], fract( a ) ) - 0.02; }
#endif
`;
T.ShaderChunk.clipping_planes_fragment += `
#if NUM_CLIPPING_PLANES > 0 && ( defined( HTOP ) || defined( WDGX ) || ( defined( HUBM ) && ! defined( PLUG ) ) )
{ vec3 hw = transpose( mat3( viewMatrix ) ) * ( - vClipPosition - viewMatrix[ 3 ].xyz );
#ifdef HTOP
  if ( hw.z > HTOP ) discard;
#endif
#if defined( HUBM ) && ! defined( PLUG )
#ifdef GND
  #ifdef BSMT
  if ( ${HUBS.map(h => `( ( HUBM & ${1 << h.i} ) != 0 && inHub( hw.xy - vec2( ${gf(h.cx)}, ${gf(h.cy)} ), ${gf(h.a)}, ${gf(Math.max(...BSM.ro) + 1)}, 0 ) )`).join(' || ')} ) discard;
  #endif
#else
  if ( hw.z > -0.3 && ( ${HUBS.map(h => `( ( HUBM & ${1 << h.i} ) != 0 && inHub( hw.xy - vec2( ${gf(h.cx)}, ${gf(h.cy)} ), ${gf(h.a)}, ${gf(h.rm + 1)}, ${h.i * 240} ) )`).join(' || ')} ) ) discard;
#endif
#endif
#ifdef WDGX
  vec2 wq = hw.xy - vec2( WDGX, WDGY ); if ( dot( wq, vec2( WAX, WAY ) ) > 0.0 && dot( wq, vec2( WBX, WBY ) ) > 0.0 ) discard;
#endif
}
#endif
`;
// where a floor cut or an opened tower goes through a solid, you look into its inside: that is drawn flat, so the cut reads as filled, like the section (its alpha tells the soft daylight to leave it flat)
T.ShaderChunk.opaque_fragment += `
#ifdef CUTF
if ( ! gl_FrontFacing ) gl_FragColor = vec4( CUTF, 0.98 );
#endif
`;
const CUTC = (() => { const c = new T.Color(0xA79D90); return `vec3( ${gf(c.r)}, ${gf(c.g)}, ${gf(c.b)} )`; })();
// what a material skips: 'plug' = part of a hub (never cut by its outline), 'gnd' = the ground (a hole over the basement when you look in), 'cap' = the cut faces themselves
const AX = [211.9, 331.9, 91.9], WAZ = [301.9, 241.9];
function defsOf(m) {
  const k = m.userData.kind, on = hubsOn().reduce((t, h) => t | 1 << h.i, 0), D = {}; if (k === 'plug' || k === 'cap' || k === 'tow' || k === 'tree') D.PLUG = 1; else if (on) D.HUBM = on;
  if (m.userData.cut && (k === 'tow' || STATE.floor !== 'all' || STATE.plan != null || STATE.sec)) D.CUTF = CUTC;
  if (m.userData.hub && STATE.floor === 'F2' && STATE.plan == null && !WK.on) D.HTOP = '18.85';       // the farm floor: the base is cut under its terraces (18.9 to 19.9), not through them
  if (k === 'gnd') { D.GND = 1; if (STATE.floor === 'B' || WEDGE) D.BSMT = 1; }
  if (WEDGE && k !== 'cap' && k !== 'tow' && k !== 'tree') { const h = WEDGE, a = WAZ.map(w => w * D2 + h.a); Object.assign(D, { WDGX: gf(h.cx), WDGY: gf(h.cy), WAX: gf(Math.cos(a[0])), WAY: gf(Math.sin(a[0])), WBX: gf(Math.cos(a[1])), WBY: gf(Math.sin(a[1])) }); }
  return D;
}
function setDefs(m) { const D = defsOf(m), s = JSON.stringify(D); if (m.userData.ds === s) return; m.userData.ds = s; m.defines = D; m.needsUpdate = true; }
function allDefs() { scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m.clippingPlanes) setDefs(m); }); need = true; }

// ---- the base's own farm floors, walks and high line, in the same shape as the lattice's
const cm = a => Float32Array.from(a, v => v / 100);
function polyOf(a, rings, i, b, z) {
  let area = 0, cx = 0, cy = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; rings.forEach((r, q) => { let s = 0; const n = r.length / 2; for (let k = 0; k < n; k++) { const j = (k + 1) % n; s += r[2 * k] * r[2 * j + 1] - r[2 * j] * r[2 * k + 1]; if (!q) { cx += r[2 * k] / n; cy += r[2 * k + 1] / n; x0 = Math.min(x0, r[2 * k]); x1 = Math.max(x1, r[2 * k]); y0 = Math.min(y0, r[2 * k + 1]); y1 = Math.max(y1, r[2 * k + 1]); } } area += (q ? -1 : 1) * Math.abs(s) / 2; });
  return { a, rings, area, cx, cy, bb: [x0, y0, x1, y1], i, b, zr: z };
}
function lineOf(o, p, z, b) {
  let cx = 0, cy = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const n = p.length / 2; for (let k = 0; k < n; k++) { cx += p[2 * k] / n; cy += p[2 * k + 1] / n; x0 = Math.min(x0, p[2 * k]); x1 = Math.max(x1, p[2 * k]); y0 = Math.min(y0, p[2 * k + 1]); y1 = Math.max(y1, p[2 * k + 1]); }
  return Object.assign(o, { p, z, cx, cy, bb: [x0, y0, x1, y1], b });
}
for (const h of HUBS) { const d = h.d, b = h.i + 1, n0 = b * 100000;
  h.segs = d.segs.map((s, k) => polyOf(s[0], s[1].map(cm), n0 + k, b)); h.plates = d.plates.map((s, k) => polyOf(s[0], s[1].map(cm), n0 + k, b)); h.land = d.land.map((s, k) => polyOf(s[0], s[1].map(cm), n0 + k, b, s[2].map(cm)));
  h.walls = d.walls.map(s => lineOf({ kind: s[0][0], z0: s[0][1] / 100 }, cm(s[1]), cm(s[2]), b)); h.walks = d.walks.map(s => lineOf({ kind: s[0][0], z0: 0, wk: Math.floor(s[0][0] / 10), fl: s[0][0] % 10 }, cm(s[1]), cm(s[2]), b));
  h.trees = d.trees.map(t => Object.assign(t.slice(), { b })); h.people = d.people.map(t => Object.assign(t.slice(), { b })); }
const FULL = { SEGS: SEGS.slice(), PLATES: PLATES.slice(), LAND: LAND.slice(), WALLS: WALLS.slice(), WALKS: WALKS.slice(), cores: LAY.cores.slice(), vents: LAY.vents.slice(), trees: LAY.trees.slice(), people: LAY.hl ? LAY.hl.people.slice() : [], bikes: LAY.hl ? LAY.hl.bikes.slice() : [] };
const SIX = {}; for (const s of SEGS) SIX[s.i] = s; for (const h of HUBS) for (const s of h.segs) SIX[s.i] = s;
function clipW(w) {                           // a lattice walk stops at the outline of a hub that is on; the base's own walk goes on from there
  const on = hubsOn().filter(h => !(w.bb[2] < h.cx - h.rm || w.bb[0] > h.cx + h.rm || w.bb[3] < h.cy - h.rm || w.bb[1] > h.cy + h.rm)); if (!on.length) return [w];
  const at = k => [w.p[2 * k], w.p[2 * k + 1], w.z[k]], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), n = w.p.length / 2, out = p => !hubAt(p[0], p[1]), R = []; let run = [], a = at(0), oa = out(a), cut = false; if (oa) run.push(a); else cut = true;
  for (let k = 1; k < n; k++) { const b = at(k), ob = out(b); if (oa !== ob) { let lo = 0, hi = 1; for (let q = 0; q < 14; q++) { const m = (lo + hi) / 2; if (out(mix(a, b, m)) === oa) lo = m; else hi = m; } run.push(mix(a, b, lo)); cut = true; if (oa) { R.push(run); run = []; } } if (ob) run.push(b); a = b; oa = ob; }
  if (run.length) R.push(run); if (!cut) return [w];
  return R.filter(r => r.length > 1 && r.reduce((L, p, i) => i ? L + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0, 0) > 1.5).map(r => lineOf({ kind: w.kind, z0: w.z0, wk: w.wk, fl: w.fl }, Float32Array.from(r.flatMap(p => [p[0], p[1]])), Float32Array.from(r.map(p => p[2]))));
}
function hubData() {
  const on = hubsOn(), set = (a, src) => { a.length = 0; for (const o of src) a.push(o); }, own = k => on.flatMap(h => h[k]), pt = (L, m) => L.filter(o => !hubAt(o[0], o[1], m));
  set(SEGS, FULL.SEGS.filter(s => !hubAt(s.cx, s.cy, .5)).concat(own('segs'))); set(PLATES, FULL.PLATES.concat(own('plates'))); set(LAND, FULL.LAND.filter(s => !hubAt(s.cx, s.cy, -30)).concat(own('land'))); set(WALLS, FULL.WALLS.concat(own('walls'))); set(WALKS, FULL.WALKS.flatMap(clipW).concat(own('walks')));
  set(LAY.cores, pt(FULL.cores, 4)); set(LAY.vents, pt(FULL.vents, 3)); set(LAY.trees, pt(FULL.trees, 3).concat(own('trees'))); if (LAY.hl) { set(LAY.hl.people, pt(FULL.people, 1).concat(own('people'))); set(LAY.hl.bikes, pt(FULL.bikes, 1)); }
}
const partHas = (p, s) => p.type === 'H' ? s.b === p.hub + 1 : s.a[0] === p.id && !s.b;

// ---- the drawn towers and base: a light version for whole views, the full one near by
async function dec(b64, t) {
  const u = new Uint8Array(await inflate(b64));
  if (t === 'i') { const n = u.length / 4, o = new Uint32Array(n); let c = 0; for (let k = 0; k < n; k++) { const z = (u[k] | u[n + k] << 8 | u[2 * n + k] << 16 | u[3 * n + k] << 24) >>> 0; c += z & 1 ? -((z + 1) / 2) : z / 2; o[k] = c; } return o; }
  if (t === 'n') { const n = u.length / 3, o = new Int8Array(u.length); for (let a = 0; a < 3; a++) { let c = 0; for (let k = 0; k < n; k++) { c = (c + u[a * n + k]) & 255; o[3 * k + a] = c; } } return o; }
  const N = u.length / 2, n = N / 3, o = new Uint16Array(N); for (let a = 0; a < 3; a++) { let c = 0; for (let k = 0; k < n; k++) { const i = a * n + k; c = (c + u[i] + (u[N + i] << 8)) & 65535; o[3 * k + a] = c; } } return o;
}
const GEOS = new Map();
function geoOf(o) {
  if (!GEOS.has(o)) GEOS.set(o, (async () => { const [p, n, i] = await Promise.all([dec(o.p, 'p'), dec(o.n, 'n'), dec(o.i, 'i')]), P = new Float32Array(p.length); for (let k = 0; k < p.length; k++) P[k] = o.lo[k % 3] + p[k] / 65535 * o.s[k % 3];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3, true)); g.setIndex(new T.BufferAttribute(i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); o.p = o.n = o.i = null; g.userData.shared = true; return g; })());
  return GEOS.get(o);
}
const KM_ = { base: 'deck', arms: 'deck', cascade: 'deck', midb: 'deck', leg3: 'shell', leg12: 'shell', bridge: 'shell', colu: 'col', cols: 'col', glass: 'glass', cglass: 'glass', gglass: 'glass', mull: 'mull', cmull: 'mull', gmull: 'mull', bsm: 'bsm' }, matKey = k => KM_[k] || k.replace(/\d$/, '');
const TKEYS = ['shell', 'floor', 'rail', 'bars', 'band', 'home', 'bed', 'glass', 'mull', 'deck', 'col', 'bsm'], CAPS = { capV: 0xC4BCAF, capJ: 0xA79D90, capT: 0xA79D90, capB: 0xC4BCAF, capG: 0xC4BCAF, capK: 0xC4BCAF, capS: 0x4A403A, capD: 0x4A403A, capH: 0x8C8278, capM: 0x8C8278, capL: 0xA79D90, capC: 0xA79D90, capU: 0xA79D90, capE: 0xCBCBC6 };
const TPL = [new T.Plane(new T.Vector3(0, 0, 1), 1e7), new T.Plane(new T.Vector3(0, 0, -1), 1e7)];      // the opened tower's own cuts: below and above
let HS = null, HT = null, CM = null, gHub = null, gTw = null, gMk = null, BMATS = null; const TW = { on: false, h: null, j: 0, lv: null, grp: null, skin: true, hid: [] };
function hubMats(planes, kind) { const o = {}; for (const k of TKEYS) { const m = o[k] = M(0xECE9E3, k === 'glass' ? .36 : 1, { clippingPlanes: planes }, kind); m.userData.hub = kind === 'plug'; if (['shell', 'floor', 'band', 'home', 'deck', 'col', 'bsm'].includes(k)) { m.userData.cut = true; } setDefs(m); } return o; }
function hubTint(o) {
  const P = pal(), cl = LOOK.mode === 'clay', dk = LOOK.mode === 'dark';
  const C = { shell: cl ? 0xEFEDE8 : 0xF0F0F0, floor: cl ? 0xECE9E3 : dk ? 0xCBCBC6 : 0xF0F0F0, rail: cl ? 0xECE9E3 : 0xCBCBC6, bars: cl ? 0x8C8278 : dk ? 0x7C7C7C : 0x6E6E6E, band: cl ? 0xD9CFC0 : dk ? 0xCBCBC6 : 0xE4E2DD, home: cl ? 0xB3A698 : dk ? 0xA8A8A3 : 0xCBCBC6, bed: cl ? 0x90A470 : 0x90A470, glass: cl ? 0xBFC6C7 : dk ? 0xD6E4EE : 0x9FB0BC, mull: cl ? 0x5B5048 : dk ? 0x2B2B2B : 0x4D4D4D, deck: P.deck, col: cl ? 0xD8D4CC : dk ? 0x7C7C7C : 0xB9B9B4, bsm: cl ? 0xE2DDD3 : dk ? 0x6E6E6E : 0xE4E2DD };
  for (const k in C) if (o[k]) o[k].color.set(C[k]);
}
async function meshes(g, src, keys, mats) { for (const k of keys) { if (!src[k]) continue; const m = new T.Mesh(await geoOf(src[k]), mats[matKey(k)]); m.userData = { shared: true, k }; m.name = k; if (matKey(k) === 'glass') m.renderOrder = 2; g.add(m); } return g; }
const T3 = ['shell', 'floor', 'rail', 'bars', 'band', 'home', 'bed'], TJ = j => T3.map(k => k + (j + 1)), ALLT = [0, 1, 2].flatMap(TJ).concat('bridge'), BKEYS = ['base', 'cascade', 'midb', 'leg3', 'leg12', 'colu', 'glass', 'cglass', 'mull', 'cmull', 'bsm'], PKEYS = ['arms', 'cols', 'gglass', 'gmull'];
async function buildHubs() {                  // the light version of each hub, once
  if (!HS) { HS = hubMats(PL, 'plug'); CM = {}; for (const k in CAPS) { const m = new T.MeshBasicMaterial({ color: CAPS[k], side: T.DoubleSide, clippingPlanes: PL }); m.userData.kind = 'cap'; setDefs(m); CM[k] = m; } } tintHubs();
  if (gHub) return; gHub = new T.Group(); scene.add(gHub);
  for (const h of HUBS) { h.g = new T.Group(); h.g.position.set(h.cx, h.cy, 0); h.g.rotation.z = h.a; h.far = new T.Group(); h.near = new T.Group(); h.near.visible = false; h.g.add(h.far, h.near); gHub.add(h.g); await meshes(h.far, TOW.far, ALLT.concat(BKEYS), HS); await meshes(h.far, TOW.place[h.name].far, PKEYS, HS); h.g.updateMatrixWorld(true); }
  hubLod(); need = true;
}
function tintHubs() { for (const o of [HS, HT]) if (o) hubTint(o); bsmTint(); need = true; }
let nearing = null;
function loadNear() {                         // the full versions, unpacked quietly after the first picture
  if (nearing) return nearing; const rest = () => new Promise(r => setTimeout(r, 15));
  return nearing = (async () => { if (!TOW.near && root.TOWNEAR) await root.TOWNEAR(); for (const k of ALLT.concat(BKEYS)) if (TOW.near[k]) { await geoOf(TOW.near[k]); await rest(); }
    for (const h of HUBS) { await meshes(h.near, TOW.near, ALLT.concat(BKEYS), HS); await meshes(h.near, TOW.place[h.name].near, PKEYS, HS); h.near.updateMatrixWorld(true); await rest(); }
    for (const h of HUBS) { h.caps = new T.Group(); for (const k in TOW.caps) { const q = k.split('|'); if (q.length > 1 && q[0] !== h.name) continue; const c = CM[q[q.length - 1]]; if (!c) continue; h.caps.add(new T.Mesh(await geoOf(TOW.caps[k]), c)); } h.caps.visible = false; h.g.add(h.caps); h.caps.updateMatrixWorld(true); }
    for (const h of HUBS) { h.bas = basement(); h.bas.visible = false; h.g.add(h.bas); h.bas.updateMatrixWorld(true); } NEARY = true; hubLod(); buildNames(); need = true; })();
}
let NEARY = false;
function hubLod() {                           // which version of each hub is drawn: the full one in the hub you are in, or near by
  if (!gHub) return; const b = STATE.box, px = WK.on ? camP.position.x : V.tx, py = WK.on ? camP.position.y : V.ty, low = STATE.floor === 'B' || !!WEDGE;
  gHub.visible = !TW.on;
  for (const h of HUBS) { if (!h.g) continue; const d = Math.hypot(px - h.cx, py - h.cy), nr = NEARY && (STATE.inPart === h.id || WEDGE === h || (WK.on ? d < 420 : V.span < 560 && d < 330));
    h.g.visible = hubOn(h) && !(b && !WK.on && (b[2] < h.part.bbox[0] || b[0] > h.part.bbox[2] || b[3] < h.part.bbox[1] || b[1] > h.part.bbox[3])); h.near.visible = nr; h.far.visible = !nr; if (h.caps) h.caps.visible = WEDGE === h; if (h.bas) h.bas.visible = low || (V.el < 0 && !WK.on); }
}
function useHubs() { hubData(); allDefs(); hubLod(); }
function setHub(h, v) { LOOK.hub[h.name] = v; saveL(); useHubs(); buildGround(); paintLattice(); buildLayout(); buildRight(); }
function hubsAs(o) { if (HUBS.every(h => !!LOOK.hub[h.name] === (o ? !!o[h.name] : true))) return; HUBS.forEach(h => { LOOK.hub[h.name] = o ? !!o[h.name] : true; }); useHubs(); buildGround(); paintLattice(); buildLayout(); }      // all the towers back, or as a saved view had them
// the city's grey buildings: close up, a building that stands in front of what you look at is left out as a whole
const GPV = { value: new T.Vector4(0, 0, 1, 0) };
function ghostGeo(L) {
  const par = L.map((_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, by = new Map(), ky = y => Math.round(y * 10); L.forEach((b, i) => { const k = ky(b[1]); if (!by.has(k)) by.set(k, []); by.get(k).push(i); });
  L.forEach((b, i) => { for (const k of [ky(b[1]), ky(b[4])]) (by.get(k) || []).forEach(j => { if (j !== i && L[j][0] <= b[3] + .01 && b[0] <= L[j][3] + .01) par[f(j)] = f(i); }); });
  const S = {}; L.forEach((b, i) => { const q = S[f(i)] = S[f(i)] || [0, 0, 0], a = (b[3] - b[0]) * (b[4] - b[1]); q[0] += a; q[1] += a * (b[0] + b[3]) / 2; q[2] += a * (b[1] + b[4]) / 2; });
  const g = UNIT.clone(), A = new Float32Array(Math.max(1, L.length) * 2); L.forEach((b, i) => { const q = S[f(i)]; A[2 * i] = q[1] / q[0]; A[2 * i + 1] = q[2] / q[0]; }); g.setAttribute('gc', new T.InstancedBufferAttribute(A, 2)); return g;
}
function ghostMat(m) { m.onBeforeCompile = s => { Object.assign(s.uniforms, TU, tuOf(m)); s.uniforms.uGP = GPV; s.vertexShader = 'attribute vec2 gc; uniform vec4 uGP;\n' + s.vertexShader.replace('#include <clipping_planes_vertex>', '#include <clipping_planes_vertex>\n  if (dot(vec3(gc, 1.0), uGP.xyz) < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);'); }; return m; }
function ghostSide(d) { if (WK.on || V.span > 450 || V.el > 60) { GPV.value.set(0, 0, 1, 0); return; } const l = Math.hypot(d.x, d.y) || 1, x = -d.x / l, y = -d.y / l; GPV.value.set(x, y, -(x * V.tx + y * V.ty), 0); }
function openFront(h) { if (WEDGE === h) return; WEDGE = h; allDefs(); setClip(); hubLod(); if (gLay) buildNames(); need = true; }

// ---- the food hub below ground: rooms round a goods loop, the sorting hall and the cold store inside it
const BTONE = { fish: 0xD6E4EE, mush: 0x7C7C7C, kitchen: 0xF2D99E, makers: 0xEFA65C, loop: 0xA9B57F, dispatch: 0xCBCBC6, sort: 0xCFDCBC, cold: 0xD6E4EE };
function flat(rings, z, acc) { const p = { rings: rings.map(r => Float32Array.from(r.flat())) }; cap(acc, p, z); }
function basement() {
  const g = new T.Group(); if (!BMATS) { BMATS = {}; const mk = (k, op) => BMATS[k] = M(0xECE9E3, op || 1, {}, 'plug'); for (const z of BSM.zones) mk('z_' + z.k); ['wall', 'pale', 'steel', 'soft', 'green', 'loopf'].forEach(k => mk(k)); mk('water', .75); bsmTint(); }
  const add = (acc, m, ud) => { if (!acc.length) return; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(acc, 3)); q.computeVertexNormals(); const o = new T.Mesh(q, BMATS[m]); o.userData = Object.assign({ shared: true, bas: 1 }, ud || {}); if (m === 'water') o.renderOrder = 1; g.add(o); return o; };
  if (basement.src) { for (const o of basement.src.children) { const c = o.isInstancedMesh ? o.clone() : new T.Mesh(o.geometry, o.material); c.userData = o.userData; c.renderOrder = o.renderOrder; g.add(c); } return g; }
  for (const z of BSM.zones) { const a = []; flat(z.r, BSM.z + .04, a); add(a, 'z_' + z.k, { zone: z }); } { const a = []; for (const r of BSM.loop) flat(r, BSM.z + .03, a); add(a, 'loopf'); }
  { const a = []; for (const w of BSM.walls) for (let i = 0; i + 1 < w.length; i++) obox(a, w[i][0], w[i][1], w[i + 1][0], w[i + 1][1], .2, BSM.z, BSM.z + 3.4); add(a, 'wall'); }
  const cyl = new T.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2).translate(0, 0, .5), bx = new T.BoxGeometry(1, 1, 1).translate(0, 0, .5), L = {}, put = (geo, mat, x, y, z, sx, sy, sz, a, tilt) => (L[geo + '|' + mat] = L[geo + '|' + mat] || []).push([x, y, z + BSM.z, sx, sy, sz, a, tilt || 0]);
  for (const [k, x, y, a, w, d, h] of BSM.items) { const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], P = (geo, mat, u, v, z, sx, sy, sz, tl) => put(geo, mat, ...at(u, v), z, sx, sy, sz, a, tl);
    if (k === 'tank') { P('cyl', 'pale', 0, 0, 0, w / 2, w / 2, h); P('cyl', 'water', 0, 0, h, w / 2 - .14, w / 2 - .14, .03); P('cyl', 'steel', 0, 0, h, .12, .12, .5); }
    else if (k === 'shelf') { for (const u of [-w / 2 + .05, 0, w / 2 - .05]) for (const v of [-d / 2 + .05, d / 2 - .05]) P('bx', 'steel', u, v, 0, .07, .07, h); for (let q = 0; q < 6; q++) { P('bx', 'pale', 0, 0, .3 + q * .5, w, d, .05); P('bx', 'soft', 0, 0, .35 + q * .5, w - .4, d - .3, .2); } }
    else if (k === 'counter') { P('bx', 'pale', 0, 0, 0, w, d - .15, h - .06); P('bx', 'steel', 0, 0, h - .06, w + .06, d, .06); }
    else if (k === 'vat') { P('cyl', 'steel', 0, 0, .5, w / 2 - .1, w / 2 - .1, h - 1.1); P('cyl', 'steel', 0, 0, h - .6, w / 2 - .35, w / 2 - .35, .3); P('cyl', 'steel', 0, 0, h - .3, .3, .3, .3); for (let q = 0; q < 4; q++) P('bx', 'steel', Math.cos(q * 1.571 + .785) * w * .36, Math.sin(q * 1.571 + .785) * w * .36, 0, .14, .14, .6); }
    else if (k === 'drum') { P('cyl', 'steel', -w / 2 + .3, 0, h / 2 + .15, d / 2 - .25, d / 2 - .25, w - .6, 1); for (const u of [-w / 3, w / 3]) P('bx', 'pale', u, 0, 0, .5, d - .8, .7); }
    else if (k === 'crate') { P('bx', 'steel', 0, 0, 0, w, d, .15); for (let q = 0; q < 3; q++) for (const u of [-w / 4, w / 4]) P('bx', q % 2 ? 'pale' : 'soft', u, 0, .17 + q * .38, w / 2 - .06, d - .08, .34); }
    else if (k === 'belt') { P('bx', 'steel', 0, 0, h - .12, w, d - .3, .1); for (const v of [-d / 2 + .1, d / 2 - .1]) P('bx', 'pale', 0, v, h - .15, w, .08, .22); for (let u = -w / 2 + .4; u <= w / 2 - .3; u += (w - .8) / 5) for (const v of [-d / 2 + .12, d / 2 - .12]) P('bx', 'pale', u, v, 0, .08, .08, h - .15); for (let u = -w / 2 + 1; u < w / 2; u += 1.7) P('bx', 'green', u, 0, h - .02, .7, .5, .26); }
    else if (k === 'rack') { for (let u = -w / 2 + .06; u <= w / 2; u += (w - .12) / 3) for (const v of [-d / 2 + .06, d / 2 - .06]) P('bx', 'steel', u, v, 0, .1, .1, h); for (let q = 0; q < 4; q++) { P('bx', 'steel', 0, 0, .15 + q * 1.3, w, d, .07); for (let i = 0; i < 6; i++) P('bx', i % 3 ? 'green' : 'soft', -w / 2 + .85 + i * (w - 1.7) / 5, 0, .23 + q * 1.3, 1.1, d - .25, .85); } } }
  const m4 = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2), up = new T.Vector3(0, 0, 1), G_ = { cyl, bx };
  for (const k in L) { const [ge, mt] = k.split('|'), I = new T.InstancedMesh(G_[ge], BMATS[mt], L[k].length); L[k].forEach((t, i) => { q.setFromAxisAngle(up, t[6]); if (t[7]) q.multiply(q2); I.setMatrixAt(i, m4.compose(new T.Vector3(t[0], t[1], t[2]), q, new T.Vector3(t[3], t[4], t[5]))); }); I.computeBoundingSphere(); I.userData = { shared: true, bas: 1 }; if (mt === 'water') I.renderOrder = 1; g.add(I); }
  basement.src = g; return basement();
}
function bsmTint() { if (!BMATS) return; const cl = LOOK.mode === 'clay', dk = LOOK.mode === 'dark', b = new T.Color(cl ? 0xECE9E3 : dk ? 0x7C7C7C : 0xF0F0F0); for (const k in BTONE) BMATS['z_' + k].color.copy(new T.Color(BTONE[k]).lerp(b, cl ? .62 : .3)); for (const [k, c, d] of [['wall', 0xF3F2EF, 0xF0F0F0], ['pale', 0xF3F2EF, 0xF0F0F0], ['steel', 0xB4B0A8, 0xB4B4AF], ['soft', 0xD9CFC0, 0xF2D99E], ['green', 0x90A470, 0x90A470], ['loopf', 0xE2DDD3, 0x9A9A95], ['water', 0x9FB4C4, 0x9FB4C4]]) BMATS[k].color.set(cl ? c : d); }

// ---- one tower on its own, floor by floor
const TOWN = (() => { const H = TOW.box.map((b, j) => [b[1][2], j]).sort((a, b) => b[0] - a[0]), o = []; H.forEach(([z, j], k) => { o[j] = ['tall', 'middle', 'short'][k]; }); return o; })(), towName = j => 'The ' + TOWN[j] + ' tower', TALL = TOWN.indexOf('tall');
const LV = TOW.levels.map((L, j) => { const last = Math.max(...L.filter(q => q[4] > 0 || q[5] > 0).map(q => q[0])); return L.map((q, i) => ({ z: q[0], area: q[1], x: q[2], y: q[3], bed: q[4], home: q[5], nx: i + 1 < L.length ? L[i + 1][0] : TOW.box[j][1][2], kind: q[5] > 0 ? 'home' : q[4] > 0 ? 'farm' : q[0] > last ? 'top' : 'low' })); });
const GRP = LV.map(L => { const o = []; for (const q of L) { const g = o[o.length - 1]; if (g && g.kind === q.kind) g.l.push(q); else o.push({ kind: q.kind, l: [q] }); } o.forEach((g, i) => { g.z0 = g.l[0].z; g.z1 = i + 1 < o.length ? o[i + 1].l[0].z : g.l[g.l.length - 1].nx; g.n = { home: 'Homes', farm: 'Farming floors', top: 'The top', low: 'Above the base' }[g.kind]; }); return o; });
function openTower(h, j, k, grp) { offStop();            // k = a floor, grp = a run of floors (a farming pocket, a band of homes)
  if (!NEARY) { loadNear().then(() => openTower(h, j, k, grp)); return; }
  if (!hubOn(h)) { LOOK.hub[h.name] = true; useHubs(); } if (WEDGE) { WEDGE = null; allDefs(); }
  if (!TW.on) { TW.on = true; TW.hid = scene.children.filter(o => !o.isLight && o.visible && o !== gTw && o !== gHub); TW.hid.forEach(o => { o.visible = false; }); }
  if (gTw) scene.remove(gTw); if (!HT) { HT = hubMats(TPL, 'tow'); hubTint(HT); } gTw = new T.Group(); gTw.position.set(h.cx, h.cy, 0); gTw.rotation.z = h.a; TW.h = h; TW.j = j;
  for (const o of h.near.children) if (TJ(j).includes(o.name)) { const m = new T.Mesh(o.geometry, HT[matKey(o.name)]); m.name = o.name; m.userData = { shared: true }; gTw.add(m); }
  gTw.updateMatrixWorld(true); scene.add(gTw); hubLod(); lightFor(); floorBar(); buildNames(); $('#legend').style.display = 'none'; hiClear(); showLevel(k === undefined ? null : k, grp === undefined ? null : grp);
}
function showLevel(k, grp) { offStop();
  const h = TW.h, j = TW.j, B = TOW.box[j], L = k === null ? null : LV[j][k], g = grp === null || grp === undefined ? null : GRP[j][grp]; TW.lv = k; TW.grp = g ? grp : null;
  TPL[0].constant = L ? -(L.z - .9) : g ? -(g.z0 - .9) : 1e7; TPL[1].constant = L ? Math.min(L.nx - .9, L.z + (L.kind === 'home' ? 3.1 : 4.6)) : g ? g.z1 - .9 : 1e7;
  const z = L || (g ? g.l[Math.floor(g.l.length / 2)] : null), c = z ? toW(h, z.x, z.y) : toW(h, (B[0][0] + B[1][0]) / 2, (B[0][1] + B[1][1]) / 2), ph = AX[j] + h.turn, H = B[1][2];
  Object.assign(V, { tx: c[0], ty: c[1], az: ph + 90 + (L ? 24 : 38), el: L ? 54 : g ? 20 : 8 }); if (L) { V.tz = L.z + 1; V.span = Math.max(34, Math.sqrt(L.area) * 2.1); } else if (g) { V.tz = (g.z0 + g.z1) / 2; V.span = Math.max(46, (g.z1 - g.z0) * 1.3 + Math.sqrt(g.l[0].area) * .8); } else { V.tz = H * .5; V.span = H * 1.14; }
  { const off = 105 * V.span / Math.max(300, canvas.clientHeight || 600), q = V.az * D2; if (L || g) V.span *= 1.14; V.tx -= Math.cos(q) * off * (L || g ? 1 : .3); V.ty -= Math.sin(q) * off * (L || g ? 1 : .3); }      // clear of the list of floors on the left
  skinShow(); placeCam(); towerBar(); levelCard(); need = true;
}
function skinShow() { if (gTw) gTw.children.forEach(o => { if (/^(shell|bars)/.test(o.name)) o.visible = TW.skin; }); need = true; }
function closeTower() { if (!TW.on) return; TW.on = false; if (gTw) { scene.remove(gTw); gTw = null; } TW.hid.forEach(o => { o.visible = true; }); TW.hid = []; const B = document.getElementById('tw'); if (B) B.style.display = 'none'; $('#info').style.display = 'none'; lightFor(); hubLod(); floorBar(); buildNames(); buildLegend(); need = true; }
function cardOf(title, text, rows, btns) {
  const C = $('#info'); C.innerHTML = ''; C.style.display = 'block'; const x = el('button', 'x', '×'); x.title = 'Close'; x.onclick = () => { C.style.display = 'none'; hiClear(); }; C.appendChild(x); const d = el('div', 'ih'); d.appendChild(el('b', null, title)); C.appendChild(d); if (text) C.appendChild(el('div', 'il', text));
  (rows || []).forEach(([k, v]) => { const r = el('div', 'nr'); r.append(el('span', null, k), el('b', null, v)); C.appendChild(r); }); (btns || []).forEach(([t, f]) => { const b = el('button', 'btn', t); b.onclick = f; C.appendChild(b); });
}
const sumOf = (j, f) => LV[j].reduce((a, q) => a + f(q), 0), BANDS = j => GRP[j].filter(g => g.kind === 'home').length;
function levelCard() {
  const j = TW.j, L = TW.lv === null ? null : LV[j][TW.lv], g = TW.grp === null ? null : GRP[j][TW.grp], m2 = v => fmt(Math.round(v / 10) * 10) + ' m²';
  if (L) cardOf({ home: 'Homes at +', farm: 'Farming floor at +', top: 'Top floor at +', low: 'Floor at +' }[L.kind] + fmt(L.z, 1) + ' m', { home: 'One band of homes, cut open just above the rooms.', farm: 'Planting beds along the glass, the rest of the floor free to work and walk.', top: 'The top of the tower.', low: 'The first floor above the retail base.' }[L.kind], [['Tower', towName(j).replace('The ', '')], ['Floor area', m2(L.area)]].concat(L.bed ? [['Planting beds', m2(L.bed)]] : []));
  else if (g) cardOf(g.n + ', +' + fmt(g.z0, 0) + ' to +' + fmt(g.z1, 0) + ' m', { home: 'A band of homes between two farming pockets.', farm: 'A farming pocket: floors stepping back behind the glass, each with its planting beds.', top: 'The top of the tower.', low: 'The first floor above the retail base.' }[g.kind], [['Floors', String(g.l.length)], ['Floor area', m2(g.l.reduce((a, q) => a + q.area, 0))]].concat(g.kind === 'farm' ? [['Planting beds', m2(g.l.reduce((a, q) => a + q.bed, 0))]] : []));
  else cardOf(towName(j) + ', ' + TW.h.name.toLowerCase() + ' hub', 'Farming pockets with bands of homes between them, standing on the retail base. Pick a floor on the left to look into it.', [['Height', fmt(TOW.box[j][1][2]) + ' m'], ['Farming floors', String(LV[j].filter(q => q.kind === 'farm').length)], ['Planting beds', m2(sumOf(j, q => q.bed))], ['Bands of homes', String(BANDS(j))]]);
}
function towerBar() {
  let B = document.getElementById('tw'); if (!B) { B = el('div'); B.id = 'tw'; $('#mid').appendChild(B); } B.style.display = 'flex'; B.innerHTML = ''; const j = TW.j;
  const b = (t, f, on, par) => { const e = el('button', 'btn' + (on ? ' on' : ''), t); e.onclick = f; (par || B).appendChild(e); return e; };
  const rw = el('div', 'twr'); [0, 1, 2].sort((p, q) => TOW.box[q][1][2] - TOW.box[p][1][2]).forEach(q => b(TOWN[q][0].toUpperCase() + TOWN[q].slice(1), () => openTower(TW.h, q), q === j, rw)); B.appendChild(rw);
  const wh = el('div', 'twr'); HUBS.forEach(h => b(h.name, () => openTower(h, j, TW.lv === null ? undefined : TW.lv, TW.grp === null ? undefined : TW.grp), h === TW.h, wh)); B.appendChild(wh);
  b('Whole tower', () => showLevel(null), TW.lv === null && TW.grp === null);
  for (let i = GRP[j].length - 1; i >= 0; i--) { const g = GRP[j][i]; b(g.n, () => showLevel(null, i), TW.grp === i).classList.add('twg'); const r = el('div', 'twr'); g.l.slice().reverse().forEach(q => { const k = LV[j].indexOf(q); b('+' + Math.round(q.z), () => showLevel(k), TW.lv === k, r); }); B.appendChild(r); }
  const l = el('label', 'flo'), c = el('input'); c.type = 'checkbox'; c.checked = TW.skin; c.onchange = () => { TW.skin = c.checked; skinShow(); }; l.append(c, document.createTextNode(' Shell and frame')); B.appendChild(l);
  b('Back to the hub', () => { const h = TW.h; closeTower(); goInto(h.id); }); b('Back to the farm (Esc)', () => { closeTower(); if (STATE.inPart) leave(); });
}
// ---- clicks on a hub
function hubHit(e) {                          // the nearest hub surface under the pointer, if the lattice is not in front of it
  if (!gHub || TW.on) return null; const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam()); const q = new T.Vector3(); let best = null;
  for (const h of HUBS) { if (!h.g || !h.g.visible) continue; const L = []; for (const o of h.far.children) if (!/^(cascade|colu|cols|mull|cmull|rail)/.test(o.name)) L.push(o); if (h.bas && h.bas.visible) for (const o of h.bas.children) L.push(o);
    for (const t of rc.intersectObjects(L, false)) { if (best && t.distance > best.d) break; if (!PL.every(p => p.distanceToPoint(t.point) >= -.05)) continue; if (WEDGE === h) { q.copy(t.point); q.x -= h.cx; q.y -= h.cy; if (WAZ.every(w => q.x * Math.cos(w * D2 + h.a) + q.y * Math.sin(w * D2 + h.a) > .05)) continue; } if (t.point.z < -.5 && !(STATE.floor === 'B' || WEDGE)) continue;
      const m = /^(shell|floor|bars|band|home|bed)(\d)$/.exec(t.object.name); best = { h, d: t.distance, j: m ? +m[2] - 1 : null, k: m ? m[1] : t.object.name, z: t.point.z, zone: t.object.userData.zone, p: t.point.clone() }; break; } }
  return best;
}
function towClick(e, dbl) {                   // in an open tower: a click names the floor, a double-click looks into it
  const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam()); const t = gTw && rc.intersectObjects(gTw.children.filter(o => o.isMesh && o.visible), false).find(q => TPL.every(p => p.distanceToPoint(q.point) >= -.05)); if (!t) { levelCard(); return; }
  const j = TW.j; let k = 0; LV[j].forEach((q, i) => { if (q.z <= t.point.z + .5) k = i; }); if (dbl) { showLevel(k); return; } if (TW.lv === k) { levelCard(); return; } const q = LV[j][k];
  cardOf({ home: 'Homes at +', farm: 'Farming floor at +', top: 'Top floor at +', low: 'Floor at +' }[q.kind] + fmt(q.z, 1) + ' m', '', [['Tower', towName(j).replace('The ', '')], ['Floor area', fmt(Math.round(q.area / 10) * 10) + ' m²']].concat(q.bed ? [['Planting beds', fmt(Math.round(q.bed / 10) * 10) + ' m²']] : []), [['Look into this floor', () => showLevel(k)]]);
}
function hubCard(h) {
  const s = h.d.stats, m2 = v => fmt(Math.round(v / 10) * 10) + ' m²';
  cardOf(h.name + ' hub: three towers on one base', 'The lattice\'s farm floors and the high line run on into the base. Its public halls and the market face the middle, the farm floors the lattice; the food hub is below ground.', [['Towers', [0, 1, 2].map(j => Math.round(TOW.box[j][1][2])).sort((a, b) => b - a).join(', ') + ' m'], ['Farm floor at +7.2 m', m2(s.f1.floor_m2)], ['Farm floor at +14.4 m', m2(s.f2.floor_m2)], ['High line on the deck', m2(s.high_line.beds_m2)], ['Food hub below ground', m2(BSM.area)]],
    [STATE.inPart === h.id ? null : ['Go into this hub', () => goInto(h.id)], ['Section through two towers', () => hubSection(h)], ['Open ' + towName(TALL).toLowerCase(), () => openTower(h, TALL)], ['Look into the food hub', () => { if (STATE.inPart !== h.id) goInto(h.id); setFloor('B'); hubView(h, { el: 56, tz: -9, span: 200, at: [-9, -11] }); }]].filter(Boolean));
}
function hubClick(t, dbl) {
  const h = t.h; if (t.zone) { cardOf(t.zone.n, t.zone.d, [['Floor area', fmt(t.zone.a) + ' m²'], ['Below ground', '9 m, 8 m clear']]); return; }
  if (t.j !== null && t.z > 26) { const j = t.j; let k = 0; LV[j].forEach((q, i) => { if (q.z <= t.z + .5) k = i; }); if (dbl) { openTower(h, j); return; } const q = LV[j][k]; cardOf(towName(j) + ', ' + h.name.toLowerCase() + ' hub', { home: 'Here: a band of homes', farm: 'Here: a farming pocket', top: 'Here: the top', low: 'Here: just above the retail base' }[q.kind] + ', floor at +' + fmt(q.z, 1) + ' m.', [['Height', fmt(TOW.box[j][1][2]) + ' m']], [['Open this tower', () => openTower(h, j)], ['Look into this floor', () => openTower(h, j, k)]]); return; }
  if (dbl && STATE.inPart !== h.id) goInto(h.id); else hubCard(h);
}
function hubView(h, o) { const c = o.at ? toW(h, o.at[0], o.at[1]) : [h.cx, h.cy]; Object.assign(V, { az: (o.az === undefined ? -128 : o.az) + h.turn, el: o.el, tz: o.tz, span: o.span, tx: c[0], ty: c[1] }); placeCam(); }
function hubSection(h, o) { if (!hubOn(h)) { LOOK.hub[h.name] = true; useHubs(); } if (STATE.inPart !== h.id) goInto(h.id); STATE.floor = 'all'; STATE.plan = null; STATE.sec = null; openFront(h); setClip(); buildLayout(); $('#info').style.display = 'none'; hubView(h, Object.assign({ az: 361.9, el: 5, tz: 34, span: 150 }, o || {})); buildRight(); }
// ---- the whole farm: every piece of the lattice sends its harvest to the nearest hub, shown in three tones
const SH = { on: false, of: {} }, SHC = [0xA9B57F, 0x445428, 0xCFDCBC];
function shareMap() { if (!Object.keys(SH.of).length) for (const p of PARTS) { let b = 0, d = 1e18; HUBS.forEach((h, i) => { const e = Math.hypot(p.cx - h.cx, p.cy - h.cy); if (e < d) { d = e; b = i; } }); SH.of[p.id] = b; } return SH.of; }
function shareOff() { if (!SH.on) return; SH.on = false; if (gLay) gLay.visible = true; paintLattice(); buildNames(); buildLegend(); $('#info').style.display = 'none'; }
function wholeFarm() {
  if (STATE.inPart) leave(); closeTower(); shareMap(); SH.on = true; if (gLay) gLay.visible = false; buildNames(); buildLegend(); paintLattice(); const R = HUBS.map(() => 0); for (const s of SEGS) R[s.b ? s.b - 1 : SH.of[s.a[0]] || 0] += s.area; const ha = v => fmt(v / 1e4, 1) + ' ha';
  cardOf('Which hub each piece feeds', 'Each piece of the lattice sends its harvest along the decks to the nearest hub, where it is sorted, made into food, sold and sent out.', HUBS.map((h, i) => [h.name + ' hub', ha(R[i]) + ' of rows']).concat([['Planting beds in the nine towers', ha(3 * [0, 1, 2].reduce((a, j) => a + sumOf(j, q => q.bed), 0))]]), HUBS.map(h => [h.name + ' hub', () => { shareOff(); goInto(h.id); }]));
  [...$('#info').querySelectorAll('.btn')].forEach((b, i) => { b.style.borderLeft = '10px solid #' + SHC[i].toString(16).padStart(6, '0'); }); need = true;
}
function hubKey(sec, row, swc) {
  if (TW.on) return true; if (SH.on) { sec('Which hub each piece feeds'); HUBS.forEach((h, i) => row(swc(SHC[i]), h.name)); return true; }
  if (STATE.floor === 'B' && BMATS) { sec('The food hub below ground'); for (const z of BSM.zones) row(swc(BMATS['z_' + z.k].color.getHex()), z.n); return true; } return false;
}
function markOff() { if (gMk) { scene.remove(gMk); gMk = null; } }

// ---- soft daylight (v23, for every view in v25): once the view rests it is drawn many times with the light in a slightly different place each time and averaged: soft sun, open sky,
// contact shadows, smooth edges. Moving goes straight back to the plain drawing.
const SOFT = (() => {
  const S = { N: 96, n: 0, w: 0, h: 0, ready: false, busy: false, t0: 0, armed: false, dead: false, ms: 0 }; let rt, acc, quadS, quadC, quad, mAdd, mOut, sunL, skyL, amb; const DM = new Map();
  S.on = t => LOOK.soft && !S.dead && S.w8 !== 1 && S.armed && !S.busy && !(WK.on && WK.play) && !document.hidden && t - S.t0 > 420 && S.n < S.N;
  const ready = c => { const by = new Map(), keep = renderer.clippingPlanes; scene.traverse(o => { if (o.material && (o.isMesh || o.isLine || o.isPoints || o.isSprite)) { const m = [].concat(o.material)[0], n = (m.clippingPlanes || []).length; if (!by.has(n)) by.set(n, { P: m.clippingPlanes || [], L: [] }); by.get(n).L.push(o); } });
    const none = new T.Scene(); for (const q of by.values()) { renderer.clippingPlanes = q.P; renderer.render(none, c); renderer.compile({ traverse: f => q.L.forEach(f), traverseVisible: () => { } }, c, scene); } renderer.clippingPlanes = keep; };      // the empty drawing tells three.js how many cutting planes to count on
  S.w8 = 0; S.prep = async () => {
    if (S.w8) return; S.w8 = 1; const c = cam(), was = [hemi.visible, sun.visible, under.visible], ly = c.layers.mask;
    try { if (!S.ready) init(); const v = renderer.getDrawingBufferSize(new T.Vector2()); size(v.x, v.y); who(); ready(c); hemi.visible = sun.visible = under.visible = false; sunL.visible = skyL.visible = amb.visible = true; c.layers.set(0); renderer.setRenderTarget(rt); ready(c); } catch (e) { console.warn('programs not made ahead: ' + e.message); }
    renderer.setRenderTarget(null); if (sunL) sunL.visible = skyL.visible = amb.visible = false; [hemi.visible, sun.visible, under.visible] = was; c.layers.mask = ly; need = true;
    const t0 = performance.now(); try { while (!renderer.info.programs.every(p => p.isReady()) && performance.now() - t0 < 8000) await new Promise(r => setTimeout(r, 25)); } catch (e) { } S.w8 = 2; S.wt = Math.round(performance.now() - t0);
  };
  S.rest = t => { S.t0 = t; S.n = 0; S.armed = true; };
  function init() {
    S.ready = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; quadS = new T.Scene(); quadC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    mAdd = new T.ShaderMaterial({ uniforms: { tC: { value: null }, tD: { value: null }, uP: { value: new T.Matrix4() }, uI: { value: new T.Matrix4() }, uS: { value: 0 }, uR: { value: 1.6 }, uK: { value: .75 } }, vertexShader: vs, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tC, tD; uniform mat4 uP, uI; uniform float uS, uR, uK;
      vec3 vp(vec2 u){ float d = texture2D(tD, u).x; vec4 p = uI * vec4(vec3(u, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      float h(vec2 p, float k){ vec3 q = fract(vec3(p.x + k * 17.13, p.y + k * 5.71, p.x + k * 31.7) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){ vec4 c4 = texture2D(tC, vUv); vec3 c = c4.rgb; float d0 = texture2D(tD, vUv).x, a = 0.0;
        if (d0 < 0.99999 && c4.a > 0.985) { vec3 p = vp(vUv), n = normalize(cross(dFdx(p), dFdy(p)));
          for (int i = 0; i < 4; i++) { float k = uS + float(i) * 0.37; float z = h(gl_FragCoord.xy, k) * 2.0 - 1.0, t = 6.2832 * h(gl_FragCoord.yx, k + 3.1), r = sqrt(max(0.0, 1.0 - z * z)); vec3 v = vec3(r * cos(t), r * sin(t), z); v = normalize(v + n * 1.02); float l = uR * h(gl_FragCoord.xy, k + 9.7); vec3 q = p + n * 0.018 * uR + v * l; vec4 s = uP * vec4(q, 1.0); vec2 u = s.xy / s.w * 0.5 + 0.5; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) continue; float zz = vp(u).z; if (zz > q.z + 0.012 * uR && zz < q.z + uR * 1.6) a += 0.25; } }
        gl_FragColor = vec4(c * (1.0 - uK * a), 1.0); }` });
    mOut = new T.ShaderMaterial({ uniforms: { tC: { value: null }, uE: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tC; uniform float uE; void main(){ vec4 a = texture2D(tC, vUv); vec3 c = a.rgb / max(a.a, 1.0) * uE; c = mix(c, 0.72 + 0.28 * (1.0 - exp(-(c - 0.72) / 0.28)), step(0.72, c)); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0); }` });
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), mAdd); quad.frustumCulled = false; quadS.add(quad);
    const L = s => { const l = new T.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(s, s); l.shadow.radius = 1; l.visible = false; scene.add(l, l.target); return l; }; sunL = L(3072); skyL = L(2048); amb = new T.HemisphereLight(0xffffff, 0xF2EEE6, .3); amb.visible = false; scene.add(amb);
  }
  function size(w, h) { if (S.w === w && S.h === h && rt) return; S.w = w; S.h = h; [rt, acc].forEach(r => r && r.dispose()); rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }); acc = new T.WebGLRenderTarget(w, h, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }); }
  function who() {                             // what throws a shadow: everything solid; a shadow is cut by a hub's outline and by the section like the thing itself
    scene.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material)) return; const m = o.material, u = m.userData, lam = m.isMeshLambertMaterial; o.receiveShadow = !!lam; o.castShadow = !!lam && m.opacity > .6 && u.kind !== 'gnd'; m.clipShadows = true;
      if (!u.ds || u.ds === '{}' || u.ds === '{"PLUG":1}') { o.customDepthMaterial = undefined; return; } let d = DM.get(u.ds); if (!d) { d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.defines = Object.assign({}, m.defines); DM.set(u.ds, d); } o.customDepthMaterial = d; });
  }
  S.step = quiet => {
    if (S.w8 !== 2) { S.prep(); return false; }
    if (!S.ready) init(); const v = renderer.getDrawingBufferSize(new T.Vector2()), t1 = performance.now(); size(v.x, v.y); if (S.n >= S.N) return false; if (S.n === 0) who();
    const c = cam(), wk = WK.on, i = S.n, hal = (i, b) => { let f = 1, r = 0; i++; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, u = hal(i, 2), w = hal(i, 3), az = wk ? Math.atan2(camP.matrixWorld.elements[9], camP.matrixWorld.elements[8]) : (V.az - 90) * D2, ph = Math.round(az / (Math.PI / 4)) * Math.PI / 4;
    const tg = wk ? camP.position.clone() : new T.Vector3(V.tx, V.ty, V.tz), R = wk ? 60 : Math.max(34, Math.min(1500, V.span * .8)), D = Math.max(260, R * 2.2), aim = (l, d, I) => { const q = l.shadow.camera, tx = 2 * R / l.shadow.mapSize.x, jt = new T.Vector3(hal(i, 11) - .5, hal(i, 13) - .5, hal(i, 17) - .5).multiplyScalar(Math.max(.9, tx * 6)); l.target.position.copy(tg).add(jt); l.position.copy(l.target.position).addScaledVector(d, D); l.intensity = I; q.left = q.bottom = -R; q.right = q.top = R; q.near = 1; q.far = 2 * D; l.shadow.bias = -Math.max(.1, tx * 1.3) / (2 * D); l.shadow.normalBias = Math.max(.03, tx * .5); q.updateProjectionMatrix(); l.updateMatrixWorld(); l.target.updateMatrixWorld(); };
    const sa = ph + .75 + (hal(i, 5) - .5) * .07, se = .7 + (hal(i, 7) - .5) * .07, sd = new T.Vector3(Math.cos(sa) * Math.cos(se), Math.sin(sa) * Math.cos(se), Math.sin(se)), z = .04 + .96 * u, r = Math.sqrt(1 - z * z), a = 2 * Math.PI * w, kd = new T.Vector3(r * Math.cos(a), r * Math.sin(a), z);
    aim(sunL, sd, 2.3); aim(skyL, kd, 2.5); amb.intensity = wk ? .9 : .46; const was = [hemi.visible, sun.visible, under.visible]; hemi.visible = sun.visible = under.visible = false; sunL.visible = skyL.visible = amb.visible = true;
    c.layers.set(0); c.setViewOffset(S.w, S.h, hal(i, 2) - .5, hal(i, 3) - .5, S.w, S.h); c.updateMatrixWorld(); renderer.setClearColor(pal().bg, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, c);
    mAdd.uniforms.tC.value = rt.texture; mAdd.uniforms.tD.value = rt.depthTexture; mAdd.uniforms.uP.value.copy(c.projectionMatrix); mAdd.uniforms.uI.value.copy(c.projectionMatrixInverse); mAdd.uniforms.uS.value = i * 1.618; mAdd.uniforms.uR.value = wk ? 1.8 : Math.max(1, Math.min(16, V.span * .022)); mAdd.uniforms.uK.value = .75; c.clearViewOffset();
    sunL.visible = skyL.visible = amb.visible = false; [hemi.visible, sun.visible, under.visible] = was; const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(acc); if (i === 0) { renderer.setClearColor(0, 0); renderer.clear(); } quad.material = mAdd; renderer.render(quadS, quadC); renderer.setRenderTarget(null);
    S.n++; if (!quiet && (S.n >= 10 || S.n === S.N)) { quad.material = mOut; mOut.uniforms.tC.value = acc.texture; mOut.uniforms.uE.value = 1; renderer.render(quadS, quadC); c.layers.set(1); renderer.clearDepth(); renderer.shadowMap.autoUpdate = false; renderer.render(scene, c); renderer.shadowMap.autoUpdate = true; } c.layers.enable(0); c.layers.enable(1);     // the names on top, sharp
    renderer.autoClear = ac; S.ms = S.ms * .8 + (performance.now() - t1) * .2; return true;
  };
  const step0 = S.step; S.step = q => { try { return step0(q); } catch (e) { S.dead = true; cam().layers.enable(0); cam().layers.enable(1); console.warn('soft daylight off: ' + e.message); renderer.setRenderTarget(null); need = true; return false; } };
  S.run = async n => { const N0 = S.N; S.N = n || S.N; S.busy = true; S.n = 0; while (S.n < S.N && !S.dead) { S.step(); if (S.n % 4 === 0) await new Promise(r => setTimeout(r)); } S.busy = false; const k = S.n; S.N = N0; S.armed = false; need = false; return k; };
  return S;
})();

function boxes(list, mat) {
  const im = new T.InstancedMesh(UNIT, mat, Math.max(1, list.length)); const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3();
  list.forEach((b, i) => { v.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); s.set(Math.max(0.01, b[3] - b[0]), Math.max(0.01, b[4] - b[1]), Math.max(0.01, b[5] - b[2])); im.setMatrixAt(i, m4.compose(v, q, s)); });
  im.count = list.length; return im;
}
function runs(test, z0, z1) {
  const out = [];
  for (let j = 0; j < GH; j++) { let s = -1, key = null;
    for (let i = 0; i <= GW; i++) { const k = i < GW ? test(j * GW + i) : null;
      if (k !== key) { if (key != null && key !== false) { const y1 = FH - j * CS; out.push([key, [s * CS, y1 - CS, typeof z0 === 'function' ? z0(key) : z0, i * CS, y1, typeof z1 === 'function' ? z1(key) : z1]]); } s = i; key = k; } } }
  return out;
}
const PAL = {
  dark: { bg: 0x000000, mesh: 0x7C7C7C, ground: 0x0d0d0d, water: 0x3A4046, road: 0x2B2B2B, town: 0x444444, farm: 0x445428, park: 0x5E6A48, lfarm: 0x90A470, lcom: 0xECF4E1, lpark: 0x5E6A48, ghost: 0xCBCBC6, ink: '#F0F0F0',
    jA: 0xCBCBC6, jB: 0xF0F0F0, cA: 0x6E6E6E, cB: 0x7C7C7C, deck: 0xCBCBC6, sel: 0xA9B57F, hov: 0x5E6A48, col: 0x4D4D4D, ramp: 0xEFA65C,
    indoor: 0x2B2B2B, ring: 0x7C7C7C, room: 0x444444, hub: 0x6E6E6E, glass: 0xD6E4EE, wall: 0x4D4D4D, core: 0xEFA65C, walk: 0xEFA65C, vent: 0x6E6E6E, strip: 0x647741, bed: 0xF2D99E, meadow: 0x90A470, crown: 0xA9B57F, dim: 0x4D4D4D,
    lawn: 0xAFC194, bike: 0xD4835C, cross: 0xE9B79B, slow: 0xF6ECE4, seat: 0x7C7C7C, paint: 0xF0F0F0, folk: 0xCBCBC6 },
  light: { bg: 0xFFFFFF, mesh: 0x7C7C7C, ground: 0xF6F6F4, water: 0xD6E4EE, road: 0xCBCBC6, town: 0xCBCBC6, farm: 0xAFC194, park: 0xA9B57F, lfarm: 0x90A470, lcom: 0xECF4E1, lpark: 0xA9B57F, ghost: 0x7C7C7C, ink: '#2B2B2B',
    jA: 0x7C7C7C, jB: 0x6E6E6E, cA: 0xCBCBC6, cB: 0xB9B9B4, deck: 0xCBCBC6, sel: 0x5E6A48, hov: 0xA9B57F, col: 0x7C7C7C, ramp: 0xEFA65C,
    indoor: 0x6E6E6E, ring: 0xF0F0F0, room: 0x4D4D4D, hub: 0xF0F0F0, glass: 0x3A4046, wall: 0x4D4D4D, core: 0xEFA65C, walk: 0xEFA65C, vent: 0x7C7C7C, strip: 0x647741, bed: 0xF2D99E, meadow: 0x90A470, crown: 0xA9B57F, dim: 0xCBCBC6,
    lawn: 0xAFC194, bike: 0xD4835C, cross: 0xE9B79B, slow: 0xF6ECE4, seat: 0x6E6E6E, paint: 0xFFFFFF, folk: 0x4D4D4D } };
PAL.clay = Object.fromEntries(Object.entries(PAL.light).map(([k_, v_]) => [k_, typeof v_ === 'number' ? 0xECE9E3 : v_]));
Object.assign(PAL.clay, { bg: 0xF3F2EF, ground: 0xF3F2EF, water: 0xF0F0F0, road: 0xF0F0F0, glass: 0xFFFFFF, sel: 0xCBCBC6, hov: 0xCBCBC6, walk: 0xCBCBC6, ramp: 0xECE9E3, core: 0xECE9E3, col: 0xCBCBC6, ghost: 0x7C7C7C, mesh: 0xCBCBC6, strip: 0xCBCBC6, meadow: 0xAFC194, lawn: 0xCFDCBC, crown: 0x90A470, bike: 0xE8684A, cross: 0xF0F0F0, slow: 0xF0F0F0, seat: 0xCBCBC6, paint: 0xFFFFFF, folk: 0x7C7C7C });
const pal = () => PAL[LOOK.mode] || PAL.dark;
const uiMode = () => LOOK.mode === 'clay' ? 'light' : LOOK.mode;

// ---- the lattice
const n = LAT.mesh.n, qp = new Uint16Array(mPos), pos = new Float32Array(n * 3);
for (let i = 0; i < n; i++) { pos[3 * i] = qp[3 * i] / 65535 * 2400; pos[3 * i + 1] = qp[3 * i + 1] / 65535 * 1800; pos[3 * i + 2] = qp[3 * i + 2] / 65535 * LAT.mesh.zmax; }
for (const m of (LAY.col_moves || [])) for (let k = 0; k < m.i.length; k++) { const i = m.i[k]; pos[3 * i] = m.p[3 * k]; pos[3 * i + 1] = m.p[3 * k + 1]; pos[3 * i + 2] = m.p[3 * k + 2]; }   // v16: a column moved into its fork
const vPart = new Uint16Array(mPart), vKind = new Uint8Array(mKind);
const lgeo = new T.BufferGeometry(); lgeo.setAttribute('position', new T.BufferAttribute(pos, 3)); lgeo.setIndex(new T.BufferAttribute(new Uint32Array(mIdx), 1));
lgeo.computeVertexNormals(); const vcol = new Float32Array(n * 3); lgeo.setAttribute('color', new T.BufferAttribute(vcol, 3));
const NRM = lgeo.attributes.normal.array;
const lmat = new T.MeshLambertMaterial({ vertexColors: true, clippingPlanes: PL, side: T.DoubleSide });
scene.add(new T.Mesh(lgeo, lmat));
// v10: his parapets, exactly as his code exports them (a 1.2 m wall on every open deck edge, open only where a ramp meets the ground)
let parMat = null;
if (LAY.parapet) {
  const pk = LAY.parapet, qv = new Uint16Array(await inflate(pk.pos)), ix = new Uint32Array(await inflate(pk.idx)), pv = new Float32Array(pk.n * 3);
  for (let i = 0; i < pk.n; i++) { pv[3 * i] = qv[3 * i] / 65535 * 2400; pv[3 * i + 1] = qv[3 * i + 1] / 65535 * 1800; pv[3 * i + 2] = qv[3 * i + 2] / 65535 * pk.zmax; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pv, 3)); pg.setIndex(new T.BufferAttribute(ix, 1)); pg.computeVertexNormals();
  parMat = new T.MeshLambertMaterial({ color: 0xCBCBC6, clippingPlanes: PL, side: T.DoubleSide }); const pm = new T.Mesh(pg, parMat); pm.userData.shared = true; scene.add(pm);
}
// v11: the deck corners filled and rounded (where two arms meet or a ramp leaves a deck, both at one height), drawn as deck
let fillMat = null;
if (LAY.fills) {
  const pk = LAY.fills, qv = new Uint16Array(await inflate(pk.pos)), ix = new Uint32Array(await inflate(pk.idx)), pv = new Float32Array(pk.n * 3);
  for (let i = 0; i < pk.n; i++) { pv[3 * i] = qv[3 * i] / 65535 * 2400; pv[3 * i + 1] = qv[3 * i + 1] / 65535 * 1800; pv[3 * i + 2] = qv[3 * i + 2] / 65535 * pk.zmax; }
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(pv, 3)); fg.setIndex(new T.BufferAttribute(ix, 1)); fg.computeVertexNormals();
  fillMat = new T.MeshLambertMaterial({ color: 0xCBCBC6, clippingPlanes: PL, side: T.DoubleSide }); const fm = new T.Mesh(fg, fillMat); fm.userData.shared = true; scene.add(fm);
}
const cTmp = new T.Color();
function paintLattice() {
  const P = pal(), c = k => new T.Color(P[k]);
  const cols = { jA: c('jA'), jB: c('jB'), cA: c('cA'), cB: c('cB'), sel: c('sel'), hov: c('hov'), col: c('col'), deck: c('deck'), ramp: c('ramp') };
  for (let i = 0; i < n; i++) {
    const p = vPart[i], k = vKind[i], pt = PBY[p], ramp = k === 1 && Math.abs(NRM[3 * i + 2]) < 0.995;
    const cc = k === 3 ? cols.col : ((LOOK.circ || LOOK.cov || (STATE.inPart && LOOK.walks)) && ramp) ? cols.ramp : STATE.inPart ? cols.deck : p === STATE.sel ? cols.sel : p === STATE.hov ? cols.hov : pt && pt.type === 'J' ? (p % 2 ? cols.jA : cols.jB) : (p % 2 ? cols.cA : cols.cB);
    if (SH.on && k !== 3) cTmp.set(SHC[SH.of[p]] === undefined ? P.deck : SHC[SH.of[p]]); else cTmp.copy(cc); if (k === 2) cTmp.multiplyScalar(0.62);
    vcol[3 * i] = cTmp.r; vcol[3 * i + 1] = cTmp.g; vcol[3 * i + 2] = cTmp.b;
  }
  lgeo.attributes.color.needsUpdate = true;
  if (parMat) { parMat.color.set(P.deck); parMat.needsUpdate = true; }
  const see = STATE.inPart && !hubOf(STATE.inPart) && !LOOK.solid && STATE.plan == null && STATE.floor === 'all' && !WK.on; lmat.transparent = see; lmat.opacity = see ? 0.28 : 1; lmat.depthWrite = !see; lmat.needsUpdate = true;
  if (fillMat) { fillMat.color.set(STATE.inPart ? P.deck : P.cA); fillMat.transparent = see; fillMat.opacity = see ? 0.28 : 1; fillMat.depthWrite = !see; fillMat.needsUpdate = true; }
  need = true;
}
const idxAll = (() => { const ix = lgeo.index.array, P_ = lgeo.attributes.position.array, mv = LAY.moved_cols || [], a = [];   // v5: a column moved to a junction heart is drawn as its core, not where it stood
  for (let k = 0; k < ix.length; k += 3) { if (vKind[ix[k]] === 3 && mv.length) { const x = (P_[3 * ix[k]] + P_[3 * ix[k + 1]] + P_[3 * ix[k + 2]]) / 3, y = (P_[3 * ix[k] + 1] + P_[3 * ix[k + 1] + 1] + P_[3 * ix[k + 2] + 1]) / 3; if (mv.some(m => Math.hypot(x - m[0], y - m[1]) < 9)) continue; } a.push(ix[k], ix[k + 1], ix[k + 2]); }
  return new Uint32Array(a); })(), idxNoCol = (() => { const a = []; for (let k = 0; k < idxAll.length; k += 3) if (vKind[idxAll[k]] !== 3) a.push(idxAll[k], idxAll[k + 1], idxAll[k + 2]); return new Uint32Array(a); })();
function columnsShown(on) { lgeo.setIndex(new T.BufferAttribute(on ? idxAll : idxNoCol, 1)); need = true; }

// ---- the ground and the buildings as ghosts
let gGround = null, gGhost = null; const GND = {}, GORD = ['lpark', 'park', 'farm', 'lfarm', 'lcom', 'town', 'road', 'water'];
if (LAT.ground) for (const k of GORD) { const g = LAT.ground[k]; if (!g) continue; const q = new Uint16Array(await inflate(g.pos)), p = new Float32Array(g.n * 3), nr = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) { p[3 * i] = q[2 * i] / 65535 * 2400; p[3 * i + 1] = q[2 * i + 1] / 65535 * 1800; p[3 * i + 2] = 0.01; nr[3 * i + 2] = 1; } const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(p, 3)); b.setAttribute('normal', new T.BufferAttribute(nr, 3)); b.setIndex(new T.BufferAttribute(new Uint32Array(await inflate(g.idx)), 1)); GND[k] = b; }
function buildGround() {
  if (gGround) { scene.remove(gGround); gGround.traverse(o => o.material && o.material.dispose()); } gGround = new T.Group(); const P = pal();
  const base = new T.Mesh(new T.PlaneGeometry(2400, 1800), M(P.ground, 1, null, 'gnd')); base.position.set(1200, 900, -0.05); base.renderOrder = -30; gGround.add(base);
  if (LOOK.ground && GND.road) GORD.forEach((k, i) => { if (!GND[k]) return; const m = new T.Mesh(GND[k], M(P[k], 1, { depthFunc: T.AlwaysDepth }, 'gnd')); m.renderOrder = i - 20; m.userData.shared = true; gGround.add(m); });
  else if (LOOK.ground) {
    const cls = i => { const c = CTX[i]; if (c & 32) return 'water'; if (c & 8) return 'road'; const u = USE[i]; if (u === 3) return 'lfarm'; if (u === 4) return 'lcom'; if (u === 5) return 'lpark'; if (u === 1) return 'farm'; if (u === 2) return 'park'; if (c & 64) return 'town'; return null; };
    const by = {}; runs(cls, 0, 0.02).forEach(([k, b]) => (by[k] = by[k] || []).push(b));
    for (const k in by) gGround.add(boxes(by[k], M(P[k], 1, null, 'gnd')));
  }
  scene.add(gGround);
  if (gGhost) { scene.remove(gGhost); gGhost.material.dispose(); gGhost.children.forEach(o => o.material.dispose()); gGhost.geometry.dispose(); }
  const list = runs(i => Z1[i] > 0 ? (Math.round(Z0[i] / 4) * 1000 + Math.round(Z1[i] / 4)) : null, k => Math.floor(k / 1000) * 4, k => Math.max(1, (k % 1000) * 4));
  const gl_ = list.map(r => r[1]).filter(b => !hubAt((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, 3)); gGhost = boxes(gl_, M(P.ghost, LOOK.mode === 'clay' ? 0.16 : LOOK.mode === 'dark' ? 0.2 : 0.2)); gGhost.visible = LOOK.ghost && !STATE.sec && STATE.floor === 'all' && !LOOK.circ; scene.add(gGhost);
  { const pre = new T.InstancedMesh(UNIT, M(P.ghost, .01, { colorWrite: false, depthWrite: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), Math.max(1, gGhost.count)); pre.instanceMatrix = gGhost.instanceMatrix; pre.count = gGhost.count; pre.renderOrder = 4; gGhost.renderOrder = 5; gGhost.add(pre); pre.geometry = gGhost.geometry = ghostGeo(gl_); ghostMat(pre.material); ghostMat(gGhost.material); }      // v25: only the nearest face of the city's buildings is drawn, so they read as calm volumes, not as streaks
  need = true;
}

// ---- geometry helpers: polygons extruded, walls along lines with their own top heights
function tri(p) {
  if (p.tri) return p.tri;
  const toV = r => { const a = []; for (let k = 0; k < r.length; k += 2) a.push(new T.Vector2(r[k], r[k + 1])); return a; };
  const c = toV(p.rings[0]), h = p.rings.slice(1).map(toV); let f = [];
  try { f = T.ShapeUtils.triangulateShape(c, h); } catch (e) { f = []; }
  p.tri = { f, all: [].concat(c, ...h) }; return p.tri;
}
function cap(acc, p, z) { const { f, all } = tri(p); for (const t of f) for (const k of t) acc.push(all[k].x, all[k].y, z); }
function sides(acc, p, z0, z1) {
  for (const r of p.rings) { const m = r.length / 2;
    for (let i = 0; i < m; i++) { const j = (i + 1) % m, x0 = r[2 * i], y0 = r[2 * i + 1], x1 = r[2 * j], y1 = r[2 * j + 1];
      acc.push(x0, y0, z0, x1, y1, z0, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y0, z1); } }
}
function wall(acc, w) {
  for (let i = 0; i + 1 < w.p.length / 2; i++) { const x0 = w.p[2 * i], y0 = w.p[2 * i + 1], x1 = w.p[2 * i + 2], y1 = w.p[2 * i + 3], a = w.z0, t0 = w.z[i], t1 = w.z[i + 1];
    acc.push(x0, y0, a, x1, y1, a, x1, y1, t1, x0, y0, a, x1, y1, t1, x0, y0, t0); }
}
// ---- v10: the facade (the rules study's, 10 v3-v7). A band at the sill (0.9 m) and the head (0.7 m under the deck above) runs round the
// whole edge; glass, mullions, fins, louvres or the green screen only between them. Solid runs: a dark room behind (on the ground, no daylight
// rows behind). Doors where a walk or a ramp's mouth meets the edge: open under a 3 m lintel, glass above, marked on the floor.
const SILL = 0.9, HEAD = 0.7, DOORH = 3.0, SUN2 = [-0.34, -0.94];
const FAC = {
  off: ['Plain glass between the bands', 'Glass from the sill band to the head band; no frame shown.'],
  A: ['A  Slim curtain wall', 'Mullions every 1.5 m and a transom at 3.1 m, only between the sill band and the head band: the most daylight for the rows by the glass.'],
  B: ['B  Deep vertical fins', 'Fins every 1.2 m, 0.6 m deep (0.9 m on the sunny faces), between the bands: they cut the low sun from the side.'],
  C: ['C  Louvres on the sunny faces', 'Horizontal blades from 2.2 m up to the head band, 0.5 m out, only where the glass faces the sun; slim mullions elsewhere.'],
  D: ['D  Green screen', 'A steel mesh 0.9 m out between the bands, with climbers from a trough at its foot. All but the north faces.'],
};
function obox(a, x0, y0, x1, y1, w, za, zb) {          // a box along a segment, w wide, from za to zb
  const L = Math.hypot(x1 - x0, y1 - y0) || 1e-6, nx = -(y1 - y0) / L * w / 2, ny = (x1 - x0) / L * w / 2;
  const P = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
  const q = (A, B, C, D) => a.push(...A, ...B, ...C, ...A, ...C, ...D);
  q([...P[0], zb], [...P[1], zb], [...P[2], zb], [...P[3], zb]);
  for (let i = 0; i < 4; i++) { const u = P[i], v = P[(i + 1) % 4]; q([...u, za], [...v, za], [...v, zb], [...u, zb]); }
}
function facade(rec, w, det) {
  const I = { t: 'wall', w }, opt = LOOK.fac, z0 = w.z0, zs = z0 + SILL, n = w.p.length / 2;
  // v11: a door that follows a bend is drawn as straight pieces, each with its own jambs (split where it strays over 0.35 m from straight)
  const BRK = new Set();
  if (w.kind === 4) { const sp = (a, b) => { if (b - a < 2) return; const ax = w.p[2 * a], ay = w.p[2 * a + 1], tx = w.p[2 * b] - ax, ty = w.p[2 * b + 1] - ay, L = Math.hypot(tx, ty) || 1; let m = -1, dm = 0.35;
      for (let k = a + 1; k < b; k++) { const d = Math.abs((w.p[2 * k] - ax) * ty - (w.p[2 * k + 1] - ay) * tx) / L; if (d > dm) { dm = d; m = k; } }
      if (m > 0) { BRK.add(m); sp(a, m); sp(m, b); } }; sp(0, n - 1); }
  let side = 1;                                            // which side is out: the side away from the floor's inside is unknown here; the boxes are centred, so it only matters for fins and screens
  for (let i = 0; i + 1 < n; i++) {
    const ax = w.p[2 * i], ay = w.p[2 * i + 1], bx = w.p[2 * i + 2], by = w.p[2 * i + 3], len = Math.hypot(bx - ax, by - ay); if (len < 0.02) continue;
    const tx = (bx - ax) / len, ty = (by - ay) / len, z1a = w.z[i], z1b = w.z[i + 1], z1 = Math.min(z1a, z1b), zh = z1 - HEAD;
    const onx = ty * side, ony = -tx * side, sun = Math.abs(onx * SUN2[0] + ony * SUN2[1]);
    if (det !== 'frame') {
    rec('deck|1', I, a => obox(a, ax, ay, bx, by, 0.3, zh, z1));                                  // the head band: everywhere
    if (w.kind === 3) { rec('deck|1', I, a => obox(a, ax, ay, bx, by, 0.3, z0, zh)); continue; }  // solid
    if (w.kind === 4) {                                                                           // a door
      rec('walk|1', I, a => obox(a, ax, ay, bx, by, 2.8, z0 + 0.02, z0 + 0.06));
      rec('deck|1', I, a => { obox(a, ax, ay, bx, by, 0.3, z0 + DOORH, z0 + DOORH + 0.35); if (i === 0 || BRK.has(i)) obox(a, ax - tx * 0.15, ay - ty * 0.15, ax + tx * 0.15, ay + ty * 0.15, 0.35, z0, z0 + DOORH); if (i + 2 === n || BRK.has(i + 1)) obox(a, bx - tx * 0.15, by - ty * 0.15, bx + tx * 0.15, by + ty * 0.15, 0.35, z0, z0 + DOORH); });
      rec('glass|0.24', I, a => a.push(ax, ay, z0 + DOORH + 0.35, bx, by, z0 + DOORH + 0.35, bx, by, zh, ax, ay, z0 + DOORH + 0.35, bx, by, zh, ax, ay, zh));
      continue;
    }
    rec('deck|1', I, a => obox(a, ax, ay, bx, by, 0.3, z0, zs));                                    // the sill band
    rec('glass|0.24', I, a => a.push(ax, ay, zs, bx, by, zs, bx, by, zh, ax, ay, zs, bx, by, zh, ax, ay, zh));
    }
    if (!det || opt === 'off' || w.kind !== 0) continue;
    const along = (step, f) => { const m = Math.max(1, Math.round(len / step)); for (let k = 0; k <= m; k++) f(ax + tx * len * k / m, ay + ty * len * k / m); };
    if (opt === 'A' || (opt === 'C' && sun <= 0.15) || opt === 'D') rec('deck|1', I, a => along(opt === 'D' ? 3.0 : 1.5, (x, y) => obox(a, x - tx * 0.03, y - ty * 0.03, x + tx * 0.03, y + ty * 0.03, 0.16, zs, zh)));
    if (opt === 'A') rec('deck|1', I, a => obox(a, ax, ay, bx, by, 0.12, z0 + 3.06, z0 + 3.14));
    if (opt === 'B') rec('deck|1', I, a => along(1.2, (x, y) => { const d = sun > 0.2 ? 0.9 : 0.6; obox(a, x - onx * d / 2, y - ony * d / 2, x + onx * d / 2, y + ony * d / 2, 0.08, zs, zh); }));
    if (opt === 'C' && sun > 0.15) rec('deck|1', I, a => { for (let z = z0 + 2.2; z < zh - 0.15; z += 0.4) obox(a, ax, ay, bx, by, 1.0, z, z + 0.03); });
    if (opt === 'D' && sun > 0.1) { rec('mesh|0.35', I, a => obox(a, ax, ay, bx, by, 1.8, zs, zh)); rec('strip|1', I, a => obox(a, ax, ay, bx, by, 1.9, z0, zs)); }
  }
}
function meshOf(arr, color, op, kind) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, M(color, op, null, kind)); if (op < 1) m.renderOrder = 2; return m;
}
const inBox = (o, b) => b ? (o.cx >= b[0] && o.cx <= b[2] && o.cy >= b[1] && o.cy <= b[3]) : true;

// ---- the farming layout: detail inside a part, flat colours everywhere else. Everything drawn remembers what it is, for the click.
let gLay = null, gHi = null, DRAWN = {};
const FLNAME = ['Ground (±0)', 'Floor 1 (+7.2 m)', 'Floor 2 (+14.4 m)', 'Roof (the public top deck)'];
// the walk kinds: name, indoor or outdoor, width (m)
const WKIND = [['The covered edge walk', 'outdoor', 2.0], ['The central walk', 'indoor', 3.0], ['A cross-aisle', 'indoor', 1.5], ['A ramp', 'outdoor', 0],
  ['The high line promenade', 'outdoor', 5.0], ['The walk round the enclosed room', 'indoor', 4.0], ['A crossing through the planting', 'outdoor', 2.4], ['A landing or a link on the open deck', 'outdoor', 2.4],
  ['The cycle lane', 'outdoor', 3.0]];
function ribbon(acc, w, box, wd, dash, dz) {           // a flat band along a walk line, dashed for the outdoor walks
  const p = w.p, z = w.z, n = p.length / 2; let s = 0;
  for (let i = 0; i + 1 < n; i++) {
    const x0 = p[2 * i], y0 = p[2 * i + 1], x1 = p[2 * i + 2], y1 = p[2 * i + 3], L = Math.hypot(x1 - x0, y1 - y0); if (L < 1e-6) continue;
    if (box && !((x0 >= box[0] && x0 <= box[2] && y0 >= box[1] && y0 <= box[3]) || (x1 >= box[0] && x1 <= box[2] && y1 >= box[1] && y1 <= box[3]))) { s += L; continue; }
    const nx = -(y1 - y0) / L * wd / 2, ny = (x1 - x0) / L * wd / 2, IV = [];
    if (!dash) IV.push([0, L]);
    else { const per = dash[0] + dash[1]; for (let k = Math.floor(s / per); k * per < s + L; k++) { const a0 = Math.max(0, k * per - s), b0 = Math.min(L, k * per + dash[0] - s); if (b0 - a0 > 0.05) IV.push([a0, b0]); } }
    for (const [a, b] of IV) {
      const t0 = a / L, t1 = b / L, ax = x0 + (x1 - x0) * t0, ay = y0 + (y1 - y0) * t0, bx = x0 + (x1 - x0) * t1, by = y0 + (y1 - y0) * t1;
      const za = z[i] + (z[i + 1] - z[i]) * t0 + dz, zb = z[i] + (z[i + 1] - z[i]) * t1 + dz;
      acc.push(ax - nx, ay - ny, za, bx - nx, by - ny, zb, bx + nx, by + ny, zb, ax - nx, ay - ny, za, bx + nx, by + ny, zb, ax + nx, ay + ny, za);
    }
    s += L;
  }
}
const wbInBox = (w, b) => !b || !(w.bb[2] < b[0] || w.bb[0] > b[2] || w.bb[3] < b[1] || w.bb[1] > b[3]);
// ---------------------------------------------------------------- v25: detail comes in as you zoom in. Far: flat rows, bands and glass, tiny low-poly crowns. Near, outside a part too: the glass frame,
// the racks tier by tier, kerbs, seats, people; nearest of all, real trees and planting in place of the low-poly ones.
let gNear = null, nrKey = '', gTr = null, trKey = '', trHid = [];
const wipe = g => { if (!g) return; scene.remove(g); g.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.material && !o.userData.keep) [].concat(o.material).forEach(m => m.dispose()); if (o.isInstancedMesh) o.dispose(); }); };
function nearOff() { if (gNear) { wipe(gNear); gNear = null; need = true; } nrKey = ''; }
function flush(acc, IR, g, P) {                // the collected triangles as meshes, one per colour; base pieces ('|b') are never cut by the hub's outline
  for (const key in acc) { if (!acc[key].length) continue; const [c, op, b] = key.split('|'), color = (LOOK.mode === 'clay' && P[c] == null) ? 0xECE9E3 : P[c] != null ? P[c] : c === 'frame' ? (LOOK.mode === 'dark' ? 0xCBCBC6 : 0x7C7C7C) : parseInt(c, 16);
    const m = meshOf(acc[key], color, +op, b ? 'plug' : undefined); m.userData = { pick: true, items: IR[key] || [], key: c + '|' + op }; g.add(m); }
}
function recorder() { const acc = {}, IR = {}; return { acc, IR, rec: (key, info, fn) => { const o = info.s || info.p || info.w, k = o && o.b ? key + '|b' : key, a = (acc[k] = acc[k] || []), s0 = a.length; fn(a); if (a.length > s0) (IR[k] = IR[k] || []).push([s0 / 9, a.length / 9, info]); } }; }
function segDetail(rec, s) {
  const e = sysOf(s); if (e.col == null) return; const z0 = FLZ[s.a[1]] + 0.05, clear = s.a[4] / 10, H = Math.max(1.0, Math.min(e.H, clear - 0.8)), col = e.col.toString(16), I = { t: 'seg', s };
  if (e.rep === 'shelves') {
    rec('frame|0.16', I, a => { sides(a, s, z0, z0 + H); cap(a, s, z0 + H); });
    rec(col + '|1', I, a => { for (let zz = z0 + 0.35; zz <= z0 + H - 0.05; zz += e.pitch) cap(a, s, zz); });
  } else if (e.rep === 'canopy') {
    rec('4d4d4d|1', I, a => { sides(a, s, z0, z0 + 0.45); cap(a, s, z0 + 0.45); });
    rec(col + '|0.28', I, a => { sides(a, s, z0 + 0.45, z0 + H); cap(a, s, z0 + H); });
  } else if (e.rep === 'tank') {
    rec(col + '|0.4', I, a => sides(a, s, z0, z0 + H)); rec('d6e4ee|0.55', I, a => cap(a, s, z0 + H));
  } else if (e.rep === 'vessel') {
    rec(col + '|0.92', I, a => { sides(a, s, z0, z0 + H); cap(a, s, z0 + H); });
  } else if (e.rep === 'box') {
    rec(col + '|1', I, a => { sides(a, s, z0, z0 + 1.0); cap(a, s, z0 + 1.0); }); rec('90a470|0.3', I, a => { sides(a, s, z0 + 1.0, z0 + H); cap(a, s, z0 + H); });
  }
}
const landZ = p => p.zf || (p.zf = p.zr ? [].concat(...p.zr.map(r => Array.from(r))) : null);
function landCap(acc, p, h) { const { f, all } = tri(p), z = landZ(p), z0 = p.a[1] / 10; for (const t of f) for (const k of t) acc.push(all[k].x, all[k].y, (z ? z[k] : z0) + h); }
function landSides(acc, p, h) { if (!p.zr) { sides(acc, p, p.a[1] / 10, p.a[1] / 10 + h); return; }
  p.rings.forEach((r, q) => { const m = r.length / 2, z = p.zr[q]; for (let i = 0; i < m; i++) { const j = (i + 1) % m, x0 = r[2 * i], y0 = r[2 * i + 1], x1 = r[2 * j], y1 = r[2 * j + 1]; acc.push(x0, y0, z[i], x1, y1, z[j], x1, y1, z[j] + h, x0, y0, z[i], x1, y1, z[j] + h, x0, y0, z[i] + h); } }); }
function roofBits(g, box, P) {                 // seats, the lane's paint, people and cyclists on the high line
  if (!HL) return; const sa = [], si = [], pa = [], inb = (x, y) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
  for (const w of HL.seats) { if (!wbInBox(w, box)) continue; const s0 = sa.length; for (let k = 0; k + 3 < w.p.length; k += 2) obox(sa, w.p[k], w.p[k + 1], w.p[k + 2], w.p[k + 3], 0.55, w.z[0] + 0.02, w.z[0] + 0.45); si.push([s0 / 9, sa.length / 9, { t: 'seat', w }]); }
  if (sa.length) { const m = meshOf(sa, P.seat, 1); m.userData = { pick: true, items: si }; g.add(m); }
  for (let i = 0; i < HL.dash.length; i += 5) { const x0 = HL.dash[i] / 10, y0 = HL.dash[i + 1] / 10; if (!inb(x0, y0)) continue; const z = HL.dash[i + 4] / 100 - 0.03; obox(pa, x0, y0, HL.dash[i + 2] / 10, HL.dash[i + 3] / 10, 0.12, z + 0.05, z + 0.065); }
  for (let i = 0; i < HL.zebra.length; i += 9) { const c = HL.zebra, x0 = c[i] / 10, y0 = c[i + 1] / 10; if (!inb(x0, y0)) continue; const z = c[i + 8] / 100 - 0.03 + 0.07;
    pa.push(c[i] / 10, c[i + 1] / 10, z, c[i + 2] / 10, c[i + 3] / 10, z, c[i + 4] / 10, c[i + 5] / 10, z, c[i] / 10, c[i + 1] / 10, z, c[i + 4] / 10, c[i + 5] / 10, z, c[i + 6] / 10, c[i + 7] / 10, z); }
  if (pa.length) g.add(meshOf(pa, P.paint, 1));
  const q = new T.Quaternion(), m4 = new T.Matrix4(), up = new T.Vector3(0, 0, 1);
  const place = (geo, list, dz) => { for (const b of [0, 1]) { const L = list.filter(o => inb(o[0], o[1]) && !!o.b === !!b); if (!L.length) continue; const im = new T.InstancedMesh(geo, M(P.folk, 1, null, b ? 'plug' : undefined), L.length); im.userData.shared = true; im.userData.folk = true; im.visible = !WK.on;
    L.forEach((o, i) => im.setMatrixAt(i, m4.compose(new T.Vector3(o[0], o[1], o[2] + dz), q.setFromAxisAngle(up, o[3]), new T.Vector3(1, 1, 1)))); im.computeBoundingSphere(); g.add(im); } };
  place(FOLK.walk, LAY.hl.people, 0.02); place(FOLK.bike, LAY.hl.bikes, 0.05);
}
function nearUpdate(force) {
  treesNear(force);
  if (STATE.inPart || WK.on || TW.on || SH.on || LOOK.circ || LOOK.fill !== 'all' || V.span > 330 || STATE.plan != null) return nearOff();
  const R = Math.min(190, Math.max(60, V.span * .7)), cx = V.tx, cy = V.ty, key = [Math.round(cx / 25), Math.round(cy / 25), Math.round(R / 30), STATE.floor, STATE.only, LOOK.mode, LOOK.fac, LOOK.encl, LOOK.land].join(); if (!force && key === nrKey) return;
  nearOff(); nrKey = key; const P = pal(), g = new T.Group(), { acc, IR, rec } = recorder(), hit = o => Math.max(o.bb[0] - cx, 0, cx - o.bb[2]) ** 2 + Math.max(o.bb[1] - cy, 0, cy - o.bb[3]) ** 2 < R * R, top = FI[STATE.floor] === undefined ? 3 : FI[STATE.floor], fl = f => STATE.floor !== 'B' && f <= top && !(STATE.only && f !== top);
  for (const s of SEGS) if (fl(s.a[1]) && hit(s)) segDetail(rec, s);
  if (LOOK.encl) for (const w of WALLS) if ((w.kind === 0 || w.kind === 4) && fl(Math.round(w.z0 / 7.2)) && hit(w)) facade(rec, w, 'frame');
  flush(acc, IR, g, P);
  if (LOOK.land && top === 3) { const la = {}; for (const p of LAND) if (p.a[0] < 2 && hit(p)) landSides(la[p.a[0] + (p.b ? 'b' : '')] = la[p.a[0] + (p.b ? 'b' : '')] || [], p, .45); for (const k in la) g.add(meshOf(la[k], [P.meadow, P.lawn][+k[0]], 1, k[1] ? 'plug' : undefined)); roofBits(g, [cx - R, cy - R, cx + R, cy + R], P); }
  gNear = g; scene.add(g); need = true;
}
// ---- the trees: every tree has a tiny far crown and a low-poly near one; the nearest few become real trees
const TSP = ['apple', 'pear', 'cherry', 'cherry', 'olive', 'fig', 'pomegranate', 'citrus'];
function treeSize(t) { const h = hash(Math.round(t[0] * 10), Math.round(t[1] * 10), 3), v = 0.8 + 0.45 * h, sh = t[4] === 2 ? 1.2 : 1; return { s: t[3], v, sp: t[4] === 2 ? 1.6 : 1, sh, h }; }
function treeSet(g, ts, P, dia) {
  const trunk = new T.CylinderGeometry(0.22, 0.3, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), crown = new T.IcosahedronGeometry(1, 1), tiny = new T.IcosahedronGeometry(1, 0), m4 = new T.Matrix4(), q = new T.Quaternion(); g.userData.tr = [];
  for (const b of [0, 1]) { const L = ts.filter(t => !!t.b === !!b); if (!L.length) continue; const kd = b ? 'plug' : undefined, it = new T.InstancedMesh(trunk, M(LOOK.mode === 'clay' ? 0xB4B0A8 : 0x5E6A48, 1, { clippingPlanes: TRPL }, 'tree'), L.length), mc = M(dia ? P.dim : P.crown, 1, { clippingPlanes: TRPL }, 'tree'), ic = new T.InstancedMesh(crown, mc, L.length), fr = new T.InstancedMesh(tiny, mc, L.length);
    L.forEach((t, i) => { const { s, v, sp, sh } = treeSize(t), c = m4.compose(new T.Vector3(t[0], t[1], t[2] + 0.6 + 4.6 * s * v * sh), q, new T.Vector3(3.0 * s * v * sp, 3.0 * s * v * sp, 2.4 * s * v * sh)); ic.setMatrixAt(i, c); fr.setMatrixAt(i, c); it.setMatrixAt(i, m4.compose(new T.Vector3(t[0], t[1], t[2] + 0.6), q, new T.Vector3(v, v, 3.2 * s * v * sh))); t.px = [it, ic, i]; });
    [it, ic, fr].forEach((m, k) => { m.userData = { pick: true, t: 'tree', list: L, tr: k === 2 ? 'far' : 'mid', shared: k > 0 }; m.computeBoundingSphere(); m.userData.m0 = m.instanceMatrix.array.slice(); g.add(m); }); }
  treeLod(); treeCut();
}
// a tree shows, whole, where the ground it stands on shows: never sliced by a floor cut, a section or the edge of a part, never left floating
const TCUT = [1e7, -1e7, '']; const TRPL = [new T.Plane(new T.Vector3(1, 0, 0), 1e7)];
function treeCut(hi, lo) {
  if (hi !== undefined) { const k = JSON.stringify([hi, lo, WK.on, STATE.sec, WEDGE && WEDGE.id, STATE.floor === 'F2']); if (TCUT[2] === k) return; TCUT[0] = hi; TCUT[1] = lo; TCUT[2] = k; } if (!gLay) return; if (gTr) treesOff();
  const Q = !WK.on && STATE.box, S = !WK.on && STATE.sec, W = !WK.on && WEDGE, wa = W && WAZ.map(w => w * D2 + W.a), F2 = STATE.floor === 'F2' && !WK.on;
  const off = t => { const [x, y, z] = t; if (!(z < Math.min(TCUT[0], t.b && F2 ? 18.85 : 1e7) - .1 && z > TCUT[1])) return true;
    if (Q && (x < Q[0] + 1 || y < Q[1] + 1 || x > Q[2] - 1 || y > Q[3] - 1)) return true;                  // just past the edge of the part: its deck is cut away there
    if (S) { const d = (S.dir === 'x' ? y : x) - S.at; if (d < 1 || d > SECD) return true; }
    return !!W && wa.every(a => (x - W.cx) * Math.cos(a) + (y - W.cy) * Math.sin(a) > -2); };
  for (const m of gLay.children) { if (!m.userData.m0) continue; const A = m.instanceMatrix.array; A.set(m.userData.m0); m.userData.list.forEach((t, i) => { t.off = off(t); if (t.off) A.fill(0, 16 * i, 16 * i + 12); }); m.instanceMatrix.needsUpdate = true; }
  need = true;
}
function treeLod() { if (!gLay) return; const far = !WK.on && V.span > 620; for (const o of gLay.children) if (o.userData.tr && o.isInstancedMesh) o.visible = o.userData.tr === (far ? 'far' : 'mid'); }
function treesOff() { if (gTr) { wipe(gTr); gTr = null; need = true; } for (const [m, i, a] of trHid) { m.setMatrixAt(i, a); m.instanceMatrix.needsUpdate = true; } trHid = []; trKey = ''; }
function treesSeen() {                          // the trees in the picture: all of them become real, or, looking down on a big orchard, none, so the two kinds never stand side by side
  const c = cam(), v = new T.Vector3(), o = []; c.updateMatrixWorld(); for (const t of LAY.trees) { if (!t.px || t.off || (STATE.box && !inBox({ cx: t[0], cy: t[1] }, STATE.box))) continue; v.set(t[0], t[1], t[2] + 3).project(c); if (Math.abs(v.x) < 1.12 && Math.abs(v.y) < 1.15 && v.z > -1 && v.z < 1) o.push([v.z, t]); }
  if (V.span > 130 || (o.length > 90 && V.el > 25)) return []; return o.sort((a, b) => a[0] - b[0]).slice(0, 90).map(q => q[1]);
}
function treesNear(force) {
  treeLod(); const roof = WK.on ? (WK.fl === 3 || WK.wk === 3) : V.span < 210 && (STATE.floor === 'all' || STATE.floor === 'TOP') && STATE.plan == null;
  if (!LOOK.plants || !LOOK.land || !roof || TW.on || SH.on || LOOK.circ || !gLay) { if (gTr || trHid.length) treesOff(); return; }
  const cx = WK.on ? camP.position.x : V.tx, cy = WK.on ? camP.position.y : V.ty, R = WK.on ? 110 : V.span * .75, key = (WK.on ? [Math.round(cx / 6), Math.round(cy / 6), LOOK.mode] : [Math.round(cx / 4), Math.round(cy / 4), Math.round(V.az / 4), Math.round(V.el / 4), Math.round(Math.log(V.span) * 9), LOOK.mode, STATE.inPart]).join(); if (!force && key === trKey) return;
  treesOff(); trKey = key; const dd = o => (o[0] - cx) ** 2 + (o[1] - cy) ** 2, L = WK.on ? LAY.trees.filter(t => t.px && !t.off && dd(t) < R * R).sort((a, b) => dd(a) - dd(b)).slice(0, 60) : treesSeen(), by = {}; gTr = new T.Group(); const cl = LOOK.mode === 'clay', P = pal(), z0 = new T.Matrix4().makeScale(0, 0, 0);
  const mats = (b, id) => [cl ? 0xB4B0A8 : 0x6E6E6E, cl ? P.crown : id === 'olive' ? 0xA9B57F : id === 'citrus' || id === 'fig' ? 0x647741 : 0x90A470, cl ? 0xEFA65C : id === 'olive' ? 0x5E6A48 : id === 'citrus' ? 0xEFA65C : id === 'pear' ? 0xCFDCBC : 0xE8684A].map(c => M(c, 1, { clippingPlanes: TRPL }, 'tree'));
  for (const t of L) { const id = TSP[t[5]] || 'apple', k = id + '|' + (Math.floor(treeSize(t).h * 97) % 2) + '|' + (t.b ? 1 : 0); (by[k] = by[k] || []).push(t); for (const m of [t.px[0], t.px[1]]) { const a = new T.Matrix4(); m.getMatrixAt(t.px[2], a); trHid.push([m, t.px[2], a]); m.setMatrixAt(t.px[2], z0); m.instanceMatrix.needsUpdate = true; } }
  const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 0, 1);
  for (const k in by) { const [id, v, b] = k.split('|'), ge = root.PLANTLIB.geometry(T, id, 11 + v * 7, 5), I = new T.InstancedMesh(ge, mats(+b, id), by[k].length); by[k].forEach((t, i) => { const z = treeSize(t), H = 6.6 * z.s * z.v * z.sh / (ge.userData.H || 5), w = H * z.sp; I.setMatrixAt(i, m4.compose(new T.Vector3(t[0], t[1], t[2] + .55), q.setFromAxisAngle(up, z.h * 40), new T.Vector3(w, w, H))); }); I.userData = { shared: true }; I.computeBoundingSphere(); gTr.add(I); }
  // the beds near the eye: grasses and herbs in drifts
  const rB = WK.on ? 13 : V.span < 90 ? Math.min(26, V.span * .5) : 0; if (rB) { const B = {}; let n = 0; for (const p of LAND) { if (p.a[0] !== 0) continue; const bb = p.bb; if (Math.max(bb[0] - cx, 0, cx - bb[2]) ** 2 + Math.max(bb[1] - cy, 0, cy - bb[3]) ** 2 > rB * rB) continue; const zs = landZ(p), sp = .62;
      for (let gx = Math.floor(Math.max(bb[0], cx - rB) / sp); gx * sp <= Math.min(bb[2], cx + rB); gx++) for (let gy = Math.floor(Math.max(bb[1], cy - rB) / sp); gy * sp <= Math.min(bb[3], cy + rB); gy++) { const h1 = hash(gx, gy, 11), h2 = hash(gy, gx, 12), x = (gx + h1) * sp, y = (gy + h2) * sp; if ((x - cx) ** 2 + (y - cy) ** 2 > rB * rB || n > 1500 || !pip(p.rings, x, y)) continue; n++;
        const z = zs ? p.rings[0].reduce((a, _, i, r) => { if (i & 1) return a; const d = (r[i] - x) ** 2 + (r[i + 1] - y) ** 2; return d < a[0] ? [d, zs[i / 2]] : a; }, [1e18, 0])[1] : p.a[1] / 10, dr = hash(Math.floor(x / 5), Math.floor(y / 5), 13), id = dr < .55 ? 'grass' : dr < .8 ? 'herb' : 'shrub', k = id + '|' + (p.b ? 1 : 0); (B[k] = B[k] || []).push([x, y, z + .44, h1 * 6.28, .7 + .6 * h2]); } }
    for (const k in B) { const [id, b] = k.split('|'), ge = root.PLANTLIB.geometry(T, { grass: 'grass', herb: 'cover', shrub: 'chard' }[id], 3), mt = M({ grass: cl ? P.meadow : 0xA9B57F, herb: cl ? P.crown : 0x90A470, shrub: cl ? P.crown : 0x647741 }[id], 1, null, +b ? 'plug' : undefined), I = new T.InstancedMesh(ge, [mt, mt, mt], B[k].length), f = { grass: 1.45, herb: .85, shrub: 1.25 }[id]; B[k].forEach((t, i) => I.setMatrixAt(i, m4.compose(new T.Vector3(t[0], t[1], t[2]), q.setFromAxisAngle(up, t[3]), new T.Vector3(t[4] * f, t[4] * f, t[4] * f)))); I.userData = { shared: true }; I.computeBoundingSphere(); gTr.add(I); } }
  scene.add(gTr); need = true;
}

function buildLayout() {
  nearOff(); treesOff();
  if (gLay) { scene.remove(gLay); gLay.traverse(o => { if (o.geometry && o.geometry !== UNIT && !o.userData.shared) o.geometry.dispose(); if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }
  hiClear(); DRAWN = {}; LBL = LBL.filter(L => !L.keep);
  gLay = new T.Group(); const P = pal();
  const mode = STATE.inPart ? 'detail' : LOOK.fill === 'all' ? 'flat' : LOOK.fill === 'part' && STATE.sel ? 'flatpart' : 'none';
  const box = STATE.box ? [STATE.box[0] - 20, STATE.box[1] - 20, STATE.box[2] + 20, STATE.box[3] + 20] : null;
  const selB = PBY[STATE.sel] ? PBY[STATE.sel].bbox : null;
  const take = o => mode === 'detail' ? inBox(o, box) : mode === 'flat' ? true : mode === 'flatpart' ? inBox(o, selB) : false;
  const takeB = o => mode === 'detail' ? wbInBox(o, box) : mode === 'flat' ? true : mode === 'flatpart' ? wbInBox(o, selB) : false;   // v11: by the box, not the middle
  const pick = s => mode === 'flatpart' ? !PBY[STATE.sel] || partHas(PBY[STATE.sel], s) : take(s);
  const indoor = STATE.floor !== 'B' && !(STATE.floor === 'TOP' && STATE.only), dia = LOOK.circ;
  const { acc, IR, rec } = recorder();
  if (mode !== 'none' && indoor) {
    // floors: indoor farm floor, the walk round the room, the room, the hubs
    for (const p of PLATES) { if (!takeB(p)) continue; const fl = p.a[0], kind = p.a[1]; rec(['indoor', 'ring', 'room', 'hub', 'room', 'room', 'room', 'room'][kind] + '|1', { t: 'plate', p }, a => cap(a, p, FLZ[fl] + 0.04 + 0.03 * kind)); }
    for (const s of SEGS) {
      if (!pick(s)) continue; const e = sysOf(s);
      if (e.col == null) continue;
      const z0 = FLZ[s.a[1]] + 0.05, clear = s.a[4] / 10, H = Math.max(1.0, Math.min(e.H, clear - 0.8)), col = e.col.toString(16), I = { t: 'seg', s };
      DRAWN[e.k] = (DRAWN[e.k] || 0) + s.area;
      if (dia) { rec('dim|1', I, a => cap(a, s, z0 + 0.2)); continue; }
      if (mode !== 'detail') { rec(col + '|1', I, a => cap(a, s, z0 + 0.35)); continue; }
      segDetail(rec, s);
    }
    // enclosures: glass at the edge, the light-tight wall between daylight and dark, the room's insulated wall
    if (LOOK.encl && !dia) for (const w of WALLS) { if (!takeB(w)) continue; if (w.kind === 1 || w.kind === 2) rec(['', 'wall|0.92', 'wall|1'][w.kind], { t: 'wall', w }, a => wall(a, w)); else facade(rec, w, mode === 'detail'); }
    // v16: the room round a fork column has its own ceiling at 5.4 m, so the funnel head above it stays hidden, in the cut-away views too
    if (LOOK.encl && !dia) for (const p of PLATES) { if (p.a[1] !== 7 || !takeB(p)) continue; rec('wall|1', { t: 'plate', p }, a => cap(a, p, FLZ[p.a[0]] + 5.4)); }
  }
  // the walk network, orange: solid bands indoors, dashed outdoors; drawn wide over the whole sample in the circulation diagram
  if ((STATE.inPart && (LOOK.walks || dia)) || (!STATE.inPart && dia)) {
    const wb = STATE.inPart ? box : null, k = STATE.inPart ? (dia ? 1.5 : 1) : 4;
    for (const w of WALKS) {
      if (!wbInBox(w, wb)) continue; if (!indoor && w.fl !== 3 && w.wk !== 3) continue;
      if (w.wk === 8 && STATE.inPart && LOOK.land && !dia) continue;
      const out = WKIND[w.wk][1] === 'outdoor' && w.wk !== 3, wd = [0.7, 1.1, 0.6, 1.3, 0.8, 0.8, 0.6, 0.8, 1.0][w.wk] * k;
      rec(w.wk === 8 ? 'bike|1' : 'walk|1', { t: 'walk', w }, a => ribbon(a, w, wb, wd, out && STATE.inPart ? [2.2, 1.4] : null, 0.16));
    }
  }
  flush(acc, IR, gLay, P);
  // cores and vents; the top deck landscape; trees
  const near = o => mode === 'detail' ? inBox({ cx: o[0], cy: o[1] }, box) : true;
  if (LOOK.cores || dia) {
    const cyl = new T.CylinderGeometry(1, 1, 1, 28); cyl.rotateX(Math.PI / 2); cyl.translate(0, 0, 0.5);
    const cs = LAY.cores.filter(near), im = new T.InstancedMesh(cyl, M(P.core, 1), Math.max(1, cs.length)), m4 = new T.Matrix4(), q = new T.Quaternion();
    cs.forEach((c, i) => im.setMatrixAt(i, m4.compose(new T.Vector3(c[0], c[1], c[2]), q, new T.Vector3(c[5] || LAY.rules.core_r, c[5] || LAY.rules.core_r, c[3] - 0.4 - c[2])))); im.count = cs.length;
    im.userData = { pick: true, t: 'core', list: cs }; im.computeBoundingSphere(); gLay.add(im);
    const ds = [], dl = []; for (const c of cs) for (const z of [0, 7.2, 14.4, 21.6]) if (z >= c[2] - 0.1 && z <= c[3] - 2) { ds.push([c[0], c[1], z, c[5] || LAY.rules.core_r]); dl.push(c); }
    const dm = new T.InstancedMesh(cyl, M(P.core, 1), Math.max(1, ds.length)); ds.forEach((d, i) => dm.setMatrixAt(i, m4.compose(new T.Vector3(d[0], d[1], d[2] + 1.2), q, new T.Vector3(d[3] + 0.3, d[3] + 0.3, 0.08)))); dm.count = ds.length;
    dm.userData = { pick: true, t: 'core', list: dl, shared: true }; dm.computeBoundingSphere(); gLay.add(dm);
    // v7: the core top is a low rooflight (the user's pick, 19 Dec): the core stops 1 m above the deck under a glass cap, in a planted ring with a seat edge
    const lid = (dr, z0, h, col, op) => { const mm = new T.InstancedMesh(cyl, M(col, op), Math.max(1, cs.length));
      cs.forEach((c, i) => mm.setMatrixAt(i, m4.compose(new T.Vector3(c[0], c[1], c[3] - 1 + z0), q, new T.Vector3((c[5] || LAY.rules.core_r) + dr, (c[5] || LAY.rules.core_r) + dr, h)))); mm.count = cs.length;
      mm.userData = { pick: true, t: 'core', list: cs, shared: true }; mm.computeBoundingSphere(); gLay.add(mm); };
    lid(1.9, 0, 0.42, P.ring, 1); lid(1.5, 0, 0.5, P.strip, 1); lid(0, 0.6, 0.4, P.glass, 0.55);
    const vl = LAY.vents.filter(near), vs = vl.map(v => [v[0] - 0.8, v[1] - 0.8, v[2], v[0] + 0.8, v[1] + 0.8, v[3]]);
    if (vs.length) { const vm = boxes(vs, M(dia ? P.dim : P.vent, 1)); vm.userData = { pick: true, t: 'vent', list: vl, shared: true }; vm.computeBoundingSphere(); gLay.add(vm); }
  }
  if (LOOK.land) {
    // v18: the high line. Kerbed meadow beds and lawn rooms (0.45 m), the cycle lane, its crossings and the slow zones round the cores
    const la = {}, LIR = {}; const H_ = [0.45, 0.45, 0.05, 0.06, 0.04], C_ = [P.meadow, P.lawn, P.bike, P.cross, P.slow];
    for (const p of LAND) { if (!(mode === 'detail' ? wbInBox(p, box) : true)) continue; const k0 = p.a[0], k = k0 + (p.b ? 'b' : ''), arr = (la[k] = la[k] || []), s0 = arr.length;
      landCap(arr, p, H_[k0]); if (mode === 'detail' && k0 < 2) landSides(arr, p, H_[k0]); (LIR[k] = LIR[k] || []).push([s0 / 9, arr.length / 9, { t: 'land', p }]); }
    for (const k in la) if (la[k].length) { const m = meshOf(la[k], dia ? P.dim : C_[+k[0]], 1, k[1] ? 'plug' : undefined); m.userData = { pick: true, items: LIR[k] }; gLay.add(m); }
    const ts = LAY.trees.filter(near);
    if (ts.length) treeSet(gLay, ts, P, dia);
    if (mode === 'detail' && !dia) roofBits(gLay, box, P);           // up close: seats, the lane's paint, people and cyclists
  }
  if (STATE.inPart && LOOK.meet) gLay.add(meetMarks(box));
  if (LOOK.cov) gLay.add(circLayer(mode === 'detail' ? box : null));
  scene.add(gLay); if (WK.on) canopyFade(true); numbers(); buildNames(); buildLegend(); plantsUpdate(true); nearUpdate(true); hubLod(); need = true;
}
function hiClear() { if (gHi) { scene.remove(gHi); gHi.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.material) o.material.dispose(); }); gHi = null; need = true; } }
function highlight(h) {                        // the clicked thing, drawn over in white (dark) or ink (light)
  hiClear(); if (!h) return; gHi = new T.Group();
  const mat = new T.MeshBasicMaterial({ color: LOOK.mode === 'dark' ? 0xF0F0F0 : 0x2B2B2B, transparent: true, opacity: 0.55, depthTest: false, side: T.DoubleSide, clippingPlanes: PL });
  const o = h.object;
  if (o.isInstancedMesh) { const m = new T.Mesh(o.geometry, mat); m.userData.shared = true; const m4 = new T.Matrix4(); o.getMatrixAt(h.instanceId, m4); m.applyMatrix4(m4); m.renderOrder = 20; gHi.add(m); }
  else if (h.item) { const src = o.geometry.attributes.position.array, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(src.slice(h.item[0] * 9, h.item[1] * 9), 3)); const m = new T.Mesh(g, mat); m.renderOrder = 20; gHi.add(m); }
  scene.add(gHi); need = true;
}

// ---- the plants, near the eye: low-poly proxies with two levels of detail, sizes and growth stages varied tray by tray
let gPl = null, plKey = '', plT = null;
function plantsClear() { if (gPl) { scene.remove(gPl); gPl.traverse(o => { if (o.material) o.material.dispose(); }); gPl = null; } }
function pip(rings, x, y) { let c = false; for (const r of rings) { const n = r.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = r[2 * i], yi = r[2 * i + 1], xj = r[2 * j], yj = r[2 * j + 1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } } return c; }
function plantOne(k, put, near, x, y, zt, z0, H, v, rz, h1, h2, tray, si) {
  const zz = zt + 0.04;
  if (k === 'racksG') { const c = tray < 0.55 ? 'lettuce' : tray < 0.8 ? 'kale' : 'herb'; put(c, c === 'lettuce' ? (h2 < 0.5 ? 0xA9B57F : 0xAFC194) : c === 'kale' ? 0x647741 : 0x90A470, near, x, y, zz, v, v, v, rz, si); }
  else if (k === 'racksS') { put('straw', 0x647741, near, x, y, zz, v, v, v, rz, si); if (tray > 0.3) put('berries', h1 < 0.75 ? 0xE8684A : 0xEFA65C, near, x, y, zz + 0.02, v, v, v, rz, si); }
  else if (k === 'racksW') { const t = v * (0.8 + 0.3 * tray); put('wheat', 0x90A470, near, x, y, zz, v, v, t, rz, si); if (tray > 0.4) put('heads', 0xF2D99E, near, x, y, zz, v, v, t, rz, si); }
  else if (k === 'columns') put('herb', h1 < 0.5 ? 0x90A470 : 0xCFDCBC, near, x, y, zz, v, v, v, rz, si);
  else if (k === 'rootbox') put('potato', 0x90A470, near, x, y, z0 + 1.0, v, v, v, rz, si);
  else if (k === 'highwire' || k === 'highwireC' || k === 'highwireP') { const FR = k === 'highwire' ? [0xE8684A, 0xEFA65C] : k === 'highwireC' ? [0xA9B57F, 0xCFDCBC] : [0xEFA65C, 0xF2D99E]; const hh = Math.max(1.5, H - 0.6) * (0.85 + 0.15 * h2); put('vine1', h1 < 0.5 ? 0x647741 : 0x5E6A48, near, x, y, z0 + 0.45, 1, 1, hh, rz, si);
    for (let q = 0; q < 3; q++) put('truss', q === 2 && h1 > 0.5 ? FR[1] : FR[0], near, x + Math.cos(rz + q * 2) * 0.12, y + Math.sin(rz + q * 2) * 0.12, z0 + 0.9 + (q + h2) * 0.55, 1.3, 1.3, 1.3, rz, si); }
  else if (k === 'algae') put('tube', h1 < 0.5 ? 0x445428 : 0x647741, near, x, y, z0, 1, 1, Math.max(1, H - 0.2), 0, si);
  else if (k === 'aqua') { put('lettuce', h2 < 0.5 ? 0xA9B57F : 0xAFC194, near, x, y, z0 + H + 0.06, v, v, v, rz, si); if (near && h1 < 0.2) put('fish', 0xCBCBC6, near, x, y, z0 + H * (0.3 + 0.45 * h2), 1.2, 1.2, 1.2, rz, si); }
  else if (k === 'insects') put('crate', h1 < 0.5 ? 0x7C7C7C : 0x6E6E6E, near, x, y, zt, 1, 1, 1, Math.round(rz / 1.571) * 1.571, si);
  else if (k === 'mushroom') { put('box', 0xF2D99E, near, x, y, zt + 0.18, 0.28, 0.28, 0.34, Math.round(rz / 1.571) * 1.571, si);
    if (tray > 0.25) for (let q = 0; q < 2; q++) { const a = rz + q * 3.14; put('oyster', q ? 0xF0F0F0 : 0xCBCBC6, near, x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, zt + 0.12 + 0.12 * q, 1.3, 1.3, 1.3, a, si); } }
}
function plantsSoon() { clearTimeout(plT); plT = setTimeout(() => { plantsUpdate(false); nearUpdate(false); }, 140); }
function plantsUpdate(force) {
  const off = () => { if (gPl) { plantsClear(); need = true; } plKey = ''; };
  if (!LOOK.plants || TW.on || SH.on || STATE.floor === 'B' || LOOK.circ || (!STATE.inPart && LOOK.fill !== 'all')) return off();
  let cx, cy, rN, rF, fl = null;
  if (WK.on) { cx = camP.position.x; cy = camP.position.y; rN = 9; rF = 22; fl = WK.fl < 3 && WK.wk !== 3 ? WK.fl : null; }
  else { if (V.span > 80) return off(); cx = V.tx; cy = V.ty; rN = Math.max(4, Math.min(9, V.span * 0.16)); rF = Math.min(28, V.span * 0.55); if (FZ[STATE.floor] != null && STATE.only) fl = FI[STATE.floor]; }
  const key = [Math.round(cx / 1.5), Math.round(cy / 1.5), Math.round(rF), fl, STATE.floor, STATE.only, LOOK.mode, WK.on].join(',');
  if (!force && key === plKey) return; plKey = key;
  plantsClear(); gPl = new T.Group();
  const B = {}; let nN = 0, nF = 0; const MAXN = 45000, MAXF = 90000;
  const put = (g, col, nr, x, y, z, sx, sy, sz, rz, si) => { if (nr ? nN >= MAXN : nF >= MAXF) return; nr ? nN++ : nF++; const k = g + '|' + col + '|' + (nr ? 1 : 0) + (si >= 100000 ? '|b' : ''); (B[k] = B[k] || []).push(x, y, z, sx, sy, sz, rz, si); };
  for (const s of SEGS) {
    if (STATE.box && !inBox(s, STATE.box)) continue; const f = s.a[1]; if (fl != null && f !== fl) continue;
    if (FZ[STATE.floor] != null && !STATE.only && f > FI[STATE.floor]) continue;
    const bb = s.bb, ddx = Math.max(bb[0] - cx, 0, cx - bb[2]), ddy = Math.max(bb[1] - cy, 0, cy - bb[3]); if (ddx * ddx + ddy * ddy > rF * rF) continue;
    const e = sysOf(s), cv = CROPV[e.k]; if (!cv) continue;
    const z0 = FLZ[f] + 0.05, clear = s.a[4] / 10, H = Math.max(1.0, Math.min(e.H, clear - 0.8));
    const tiers = []; if (cv.tiers) for (let zz = z0 + 0.35; zz <= z0 + H - 0.05; zz += e.pitch) tiers.push(zz); else tiers.push(z0);
    const sp = cv.sp, x0 = Math.max(bb[0], cx - rF), x1 = Math.min(bb[2], cx + rF), y0 = Math.max(bb[1], cy - rF), y1 = Math.min(bb[3], cy + rF);
    for (let gx = Math.floor(x0 / sp); gx * sp <= x1; gx++) for (let gy = Math.floor(y0 / sp); gy * sp <= y1; gy++) {
      const h1 = hash(gx, gy, s.i + 1), h2 = hash(gy, gx, s.i + 7);
      const x = (gx + 0.15 + 0.7 * h1) * sp, y = (gy + 0.15 + 0.7 * h2) * sp, d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d2 > rF * rF) continue; const nr = d2 < rN * rN; if (!nr && ((gx & 1) || (gy & 1))) continue;
      if (!pip(s.rings, x, y)) continue;
      const rz = h1 * 6.283;
      for (let t = 0; t < tiers.length; t++) {
        const tray = hash(t + 3, Math.floor(x / 1.2), Math.floor(y / 1.2) + s.i), stage = 0.45 + 0.55 * tray, v = (0.8 + 0.4 * h2) * stage * (nr ? 1 : 1.4);
        plantOne(e.k, put, nr, x, y, tiers[t], z0, H, v, rz, h1, h2, tray, s.i);
      }
    }
  }
  const m4 = new T.Matrix4(), q = new T.Quaternion(), vv = new T.Vector3(), sc = new T.Vector3(), zA = new T.Vector3(0, 0, 1);
  for (const k in B) {
    const [g, col, nr, b_] = k.split('|'), geo = nr === '1' ? PK.G[g] : (PK.LO[g] || PK.G[g]); if (!geo) continue;
    const a = B[k], n = a.length / 8, im = new T.InstancedMesh(geo, M(+col, 1, null, b_ ? 'plug' : undefined), n), seg = new Array(n);
    for (let i = 0; i < n; i++) { const o = i * 8; q.setFromAxisAngle(zA, a[o + 6]); im.setMatrixAt(i, m4.compose(vv.set(a[o], a[o + 1], a[o + 2]), q, sc.set(a[o + 3], a[o + 4], a[o + 5]))); seg[i] = SIX[a[o + 7]]; }
    im.userData = { pick: true, t: 'plant', seg, crop: g, shared: true }; im.computeBoundingSphere(); gPl.add(im);
  }
  gPl.userData.n = nN + nF; scene.add(gPl); need = true;
}

// ---- where the systems meet: numbered markers at one example of each, in the part, on the floors shown
const MEET = [
  ['Glass line', 'The covered walk outside meets the daylight rows inside. Sliding doors at every cross-aisle.'],
  ['Light-tight wall', 'Daylight rows on one side, dark racks under LED on the other. A light-lock door where each cross-aisle passes.'],
  ['Cross-aisle', 'Straight from the central walk out to the glass, every 14 m: how staff and carts reach the rows.'],
  ['Hub', 'The corridors\' central walks meet here: packing, cold store and the line out, round the lobby of the junction core.'],
  ['Enclosed room', 'Fish, insects and mushrooms, walled and kept apart for their smell, damp and dark.'],
  ['Walk round the room', 'A 4 m walk all round the room, for staff, carts and the doors in.'],
  ['Vent', 'The room\'s air rises in a shaft and comes out, filtered, in a planter on the public deck.'],
  ['Core', 'Two stairs, a lift and a goods lift, from the ground to the roof. Goods go down to the hub.'],
  ['Ramp', 'The public way up from the street to the decks, without steps.'],
  ['The high line', 'The public roof: a promenade between kerbed meadow beds and lawn rooms, a cycle lane on the through-routes.'],
  ['Fruit on the high line', 'Orchard groves and fruit trees here and there, public, fed with compost from the insects and the mushroom blocks below.']];
let MEETP = [];
function numSprite(n) {
  const c = document.createElement('canvas'); c.width = c.height = 72; const x = c.getContext('2d'), dark = LOOK.mode === 'dark';
  x.fillStyle = dark ? '#F0F0F0' : '#2B2B2B'; x.beginPath(); x.arc(36, 36, 33, 0, 6.283); x.fill();
  x.fillStyle = dark ? '#000' : '#fff'; x.font = '600 40px "DM Sans","Segoe UI",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 36, 38);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.renderOrder = 12;
  const L = { s, a: 1, px: 34, keep: true }; LBL.push(L); sizeLabel(L); return s;
}
function meetMarks(box) {
  const g = new T.Group(); MEETP = []; const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
  const inb = (x, y) => x >= box[0] + 14 && x <= box[2] - 14 && y >= box[1] + 14 && y <= box[3] - 14;
  const best = (list, f) => { let b = null, bd = 1e18; for (const o of list) { const p = f(o); if (!p || !inb(p[0], p[1])) continue; const dd = (p[0] - cx) ** 2 + (p[1] - cy) ** 2; if (dd < bd) { bd = dd; b = p; } } return b; };
  const mid = w => { const k = Math.floor(w.p.length / 4); return [w.p[2 * k], w.p[2 * k + 1], k]; };
  const f = STATE.floor, vis = z => { if (f === 'all') return true; if (f === 'TOP') return !(STATE.only && z < 7); return STATE.only ? Math.abs(z - FZ[f]) < 4 : z < FZ[f] + 4; };
  const onF1 = list => list.filter(w => Math.abs(w.z0 - (FZ[f] != null ? FZ[f] : 7.2)) < 0.5);
  const P_ = [
    best(onF1(WALLS.filter(w => w.kind === 0)), w => { const m = mid(w); return [m[0], m[1], w.z0 + 2.6]; }),
    best(onF1(WALLS.filter(w => w.kind === 1)), w => { const m = mid(w); return [m[0], m[1], w.z0 + 2.6]; }),
    best(WALKS.filter(w => w.wk === 2 && w.fl === (FI[f] != null && f !== 'TOP' ? FI[f] : 1)), w => { const m = mid(w); return [m[0], m[1], w.z[m[2]] + 0.3]; }),
    best(PLATES.filter(p => p.a[1] === 3), p => [p.cx, p.cy, FLZ[p.a[0]] + 0.3]),
    best(PLATES.filter(p => p.a[1] === 2), p => [p.cx, p.cy, 2.6]),
    best(PLATES.filter(p => p.a[1] === 1), p => [p.rings[0][0], p.rings[0][1], 0.3]),
    best(LAY.vents, v => [v[0], v[1], v[3]]),
    best(LAY.cores, c => [c[0], c[1], c[3]]),
    best(WALKS.filter(w => w.wk === 3), w => { const m = mid(w); return [m[0], m[1], w.z[m[2]] + 0.3]; }),
    best(LAND.filter(p => p.a[0] === 0), p => [p.rings[0][0], p.rings[0][1], p.a[1] / 10 + 0.45]),
    best(LAY.trees.filter(t => t[4] === 0), t => [t[0], t[1], t[2] + 4.5])];
  const lm = new T.LineBasicMaterial({ color: LOOK.mode === 'dark' ? 0xF0F0F0 : 0x2B2B2B, depthTest: false });
  P_.forEach((p, i) => { if (!p || !vis(p[2])) return; MEETP.push(i);
    const ln = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(p[0], p[1], p[2]), new T.Vector3(p[0], p[1], p[2] + 4)]), lm); ln.renderOrder = 11; g.add(ln);
    const s = numSprite(i + 1); s.position.set(p[0], p[1], p[2] + 4.8); g.add(s); });
  return g;
}
function circLayer(box) {                    // walking distance on each floor: a ramp within 45 m, a core within 45 m, or too far
  const g = new T.Group(), colr = { 1: 0x90A470, 2: 0xF2D99E, 3: 0xE8684A };
  FLN.forEach((fl, f) => {
    const cov = COV[fl], by = {};
    runs(i => { if (!cov[i]) return null; if (box) { const x = (i % GW + 0.5) * CS, y = FH - (Math.floor(i / GW) + 0.5) * CS; if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return null; } return cov[i]; }, FLZ[f] + 0.08, FLZ[f] + 0.12)
      .forEach(([k, b]) => (by[k] = by[k] || []).push(b));
    for (const k in by) g.add(boxes(by[k], M(colr[k], 0.85)));
  });
  return g;
}

// ---------------------------------------------------------------- camera
const V = { az: -35, el: 32, span: 2600, tx: 1200, ty: 900, tz: 0 };
let ASPECT = null;
function placeCam() {
  hubLod(); under.intensity = WK.on ? 0.75 : 0;
  if (WK.on) { walkCam(); LBL.forEach(sizeLabel); need = true; return; }
  const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600, a = ASPECT || w / h, az = V.az * Math.PI / 180, el = V.el * Math.PI / 180;
  const dir = new T.Vector3(Math.cos(el) * Math.sin(az), -Math.cos(el) * Math.cos(az), Math.sin(el)), tgt = new T.Vector3(V.tx, V.ty, V.tz);
  camO.left = -V.span * a / 2; camO.right = V.span * a / 2; camO.top = V.span / 2; camO.bottom = -V.span / 2; camO.position.copy(tgt).addScaledVector(dir, 3000); camO.lookAt(tgt); camO.updateProjectionMatrix();
  camP.aspect = a; camP.position.copy(tgt).addScaledVector(dir, V.span / (2 * Math.tan(17.5 * Math.PI / 180))); camP.lookAt(tgt); camP.near = Math.max(0.5, V.span / 200); camP.updateProjectionMatrix();
  LBL.forEach(sizeLabel); mapMarks(); plantsSoon(); ghostSide(dir); need = true;
}
function mapMarks() {
  const box = document.getElementById('marks'); if (!box) return;
  if (!(V.el > 80 && LOOK.proj === 'axo')) { box.style.display = 'none'; return; } box.style.display = 'block';
  const h = canvas.clientHeight || 600, mpp = V.span / h, nice = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  let m = nice[0]; for (const x of nice) if (x / mpp <= 160) m = x; const px = m / mpp, a = -V.az * Math.PI / 180, ink = pal().ink, ux = Math.sin(a), uy = -Math.cos(a), r = 14;
  box.innerHTML = `<svg width="220" height="64"><g stroke="${ink}" stroke-width="2" fill="none"><circle cx="24" cy="36" r="${r}"/><line x1="24" y1="36" x2="${24 + ux * r}" y2="${36 + uy * r}"/></g>` +
    `<text x="${24 + ux * (r + 9)}" y="${36 + uy * (r + 9)}" fill="${ink}" font-size="12" text-anchor="middle" dominant-baseline="middle">N</text>` +
    `<g fill="${ink}"><rect x="56" y="40" width="${px / 2}" height="4"/><rect x="${56 + px / 2}" y="40" width="${px / 2}" height="4" fill="none" stroke="${ink}" stroke-width="1"/></g>` +
    `<text x="56" y="32" fill="${ink}" font-size="11">0</text><text x="${56 + px}" y="32" fill="${ink}" font-size="11" text-anchor="end">${m} m</text></svg>`;
}
const cam = () => (WK.on || LOOK.proj === 'persp') ? camP : camO;
function fitBox(b, z1) {
  const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600, a = ASPECT || w / h;
  V.tx = (b[0] + b[2]) / 2; V.ty = (b[1] + b[3]) / 2; V.tz = (z1 || 10) / 2;
  const d = Math.max(b[2] - b[0], b[3] - b[1]); V.span = Math.max(40, d * (V.el > 80 ? 1.15 : 0.95) / Math.min(1, a) + 20); placeCam();
}
function resize() { renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); placeCam(); }
root.addEventListener('resize', resize);
let drag = null, moved = false;
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey, v: Object.assign({}, V), yaw: WK.yaw, pitch: WK.pitch }; moved = false; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!drag) { hover(e); return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  if (WK.on) { WK.yaw = drag.yaw - dx * 0.25; WK.pitch = Math.max(-70, Math.min(70, drag.pitch + dy * 0.2)); walkCam(); need = true; return; }
  if (drag.pan) { const k = V.span / canvas.clientHeight, c = cam(); c.updateMatrixWorld(); const rx = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 0), uy = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
    V.tx = drag.v.tx + (-dx * rx.x + dy * uy.x) * k; V.ty = drag.v.ty + (-dx * rx.y + dy * uy.y) * k; V.tz = drag.v.tz + (-dx * rx.z + dy * uy.z) * k; }
  else { V.az = drag.v.az + dx * 0.35; V.el = Math.max(-5, Math.min(89.9, drag.v.el + dy * 0.3)); }
  placeCam();
});
canvas.addEventListener('pointerup', e => { const was = drag; drag = null; if (!was || moved) return; if (TW.on) { towClick(e); return; } markOff(); if (STATE.inPart || WK.on) { clickInfo(e); return; } $('#info').style.display = 'none'; const hh = hubHit(e); if (hh && !latFirst(e, hh.d)) { select(0); hubClick(hh); return; } select(pickAt(e)); });
canvas.addEventListener('dblclick', e => { if (TW.on) { towClick(e, true); return; } if (WK.on) return; const hh = hubHit(e); if (STATE.inPart) { const r = hitsAt(e); if (r && r.info.t === 'seg' && !(hh && hh.d < r.h.distance - .3)) { openIso(r.info.s); return; } if (hh && hh.j !== null && hh.z > 26) hubClick(hh, true); return; } if (hh && !latFirst(e, hh.d)) { hubClick(hh, true); return; } const p = pickAt(e); if (p) goInto(p); });
canvas.addEventListener('wheel', e => { e.preventDefault(); 
  if (WK.on) { WK.s = Math.max(0, Math.min(WK.len, WK.s - e.deltaY * 0.01)); walkCam(); walkTick(true); need = true; return; }
  V.span = Math.max(8, Math.min(6000, V.span * Math.exp(e.deltaY * 0.0012))); placeCam(); }, { passive: false });
root.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key === 'Escape') { if (TOUR) { TOUR = null; buildRight(); return; } if (TW.on) { if (TW.lv !== null || TW.grp !== null) showLevel(null); else { closeTower(); if (STATE.inPart) setClip(); } return; } if (root.ISO && ISO.isOpen()) ISO.close(); else if (WK.on) stopWalk(); else if ($('#info').style.display === 'block') { $('#info').style.display = 'none'; hiClear(); } else leave(); return; }
  if (e.key === ' ' && WK.on) { e.preventDefault(); WK.play = !WK.play; walkBar(); return; }
  if (e.key === 'q') { V.az -= 45; placeCam(); } if (e.key === 'e') { V.az += 45; placeCam(); } });

// ---------------------------------------------------------------- what is this? the click, the card, the module on its own
const rc2 = new T.Raycaster();
function hitsAt(e) {
  const r = canvas.getBoundingClientRect(), nd = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rc2.setFromCamera(nd, cam());
  const objs = []; if (gLay) gLay.traverse(o => { if (o.isMesh && o.userData.pick && o.visible) objs.push(o); }); if (gPl) gPl.traverse(o => { if (o.isMesh && o.userData.pick) objs.push(o); });
  const found = [];
  for (const h of rc2.intersectObjects(objs, false)) {
    if (!PL.every(pl => pl.distanceToPoint(h.point) >= -0.05)) continue;
    if (WEDGE && WAZ.every(w => (h.point.x - WEDGE.cx) * Math.cos(w * D2 + WEDGE.a) + (h.point.y - WEDGE.cy) * Math.sin(w * D2 + WEDGE.a) > .05)) continue;
    const ud = h.object.userData; let info = null; if (h.point.z > 0.1 && !['plug', 'tree'].includes(h.object.material.userData.kind) && hubAt(h.point.x, h.point.y)) continue;
    if (h.object.isInstancedMesh) info = ud.t === 'plant' ? { t: 'seg', s: ud.seg[h.instanceId], crop: ud.crop } : { t: ud.t, o: ud.list ? ud.list[h.instanceId] : null };
    else { const items = ud.items || []; let lo = 0, hi = items.length - 1; const f = h.faceIndex;
      while (lo <= hi) { const m = (lo + hi) >> 1, it = items[m]; if (f < it[0]) hi = m - 1; else if (f >= it[1]) lo = m + 1; else { h.item = it; info = it[2]; break; } } }
    if (!info) continue; found.push({ h, info });
    if (!(info.t === 'wall' && info.w.kind === 0) || found.length >= 2) break;     // through the glass: prefer what is behind it
  }
  if (!found.length) return null;
  if (found.length > 1 && found[1].h.distance - found[0].h.distance < 15) return found[1];
  return found[0];
}
function deckAt(e) {
  const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam());
  const o = rc.ray.origin, d = rc.ray.direction; if (d.z > -1e-4) return null; const TZ = [0, 7.2, 14.4, 21.6], q = new T.Vector3();
  for (let z = 23; z >= -0.5; z -= 0.5) {
    const t = (z - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t; if (!PL.every(pl => pl.distanceToPoint(q.set(x, y, z)) >= -0.05)) continue;
    const i = Math.floor(x / CS), j = Math.floor((FH - y) / CS); if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const c = j * GW + i, L = topL(c);
    if (z > 0.3 && hubAt(x, y)) return null;
    if (PART[c] && L && Math.abs(z - TZ[L]) < 0.6) return { t: 'deck', z: TZ[L], part: PART[c] };
    if (z < 0.3) return { t: 'ground', c };
  }
  return null;
}
function clickInfo(e) { const r = hitsAt(e), hh = WK.on ? null : hubHit(e); if (hh && (!r || hh.d < r.h.distance - .3)) { hiClear(); hubClick(hh); return; } if (r) { highlight(r.h); infoCard(r.info); } else { hiClear(); infoCard(deckAt(e)); } }
function latFirst(e, d) { const p = pickAt(e); return !!p && pickAt.t < d - 1; }          // is the lattice in front of the hub here?
function where(s) { const z = s.a[2]; return FLNAME[s.a[1]] + ': ' + (z === 2 ? 'inside the enclosed room' : z === 0 ? 'a daylight row, behind the glass' : 'a dark rack, behind the light-tight wall'); }
function groundName(i) { const c = CTX[i]; if (c & 32) return 'Water.'; if (c & 8) return 'A road.'; const u = USE[i]; if (u === 3) return 'A farm plot inside the loop.'; if (u === 4) return 'Commons inside the loop.'; if (u === 5) return 'A park plot inside the loop.'; if (u === 1) return 'A farm field.'; if (u === 2) return 'A park.'; if (c & 64) return 'The town.'; return 'Open ground.'; }
function infoCard(info) {
  const C = $('#info'); C.innerHTML = ''; if (!info) { C.style.display = 'none'; return; } C.style.display = 'block';
  const x = el('button', 'x', '×'); x.title = 'Close (Esc)'; x.onclick = () => { C.style.display = 'none'; hiClear(); }; C.appendChild(x);
  const head = (ic, t) => { const d = el('div', 'ih'); d.innerHTML = ic || ''; d.appendChild(el('b', null, t)); C.appendChild(d); };
  const line = t => C.appendChild(el('div', 'il', t));
  const kv = (k, v) => { const r = el('div', 'nr'); r.append(el('span', null, k), el('b', null, v)); C.appendChild(r); };
  const btn = (t, f) => { const b = el('button', 'btn', t); b.onclick = f; C.appendChild(b); };
  const t = info.t, o = info.o;
  if (t === 'seg') {
    const s = info.s, e = sysOf(s), clear = s.a[4] / 10, H = Math.max(1.0, Math.min(e.H, clear - 0.8));
    head(icon(e.k, 24), e.name); line(e.desc);
    kv('Where', where(s)); kv('This piece of row', fmt(s.area) + ' m², 2.4 m wide, following the curve'); kv('Clear under the deck above', fmt(clear, 1) + ' m');
    if (e.rep === 'shelves') kv('Tiers', (Math.max(1, Math.floor((H - 0.4) / e.pitch) + 1)) + ', ' + fmt(e.pitch, 2) + ' m apart');
    const g = s.area * (e.ratio || (e.k === 'highwire' ? 1 : 0)); if (g) kv('Growing area', fmt(g) + ' m²'); if (e.yield && g) kv('Produce a year (proposed)', fmt(g * e.yield / 1000, 1) + ' t');
    if (e.fam) btn('Open this module on its own (or double-click it)', () => openIso(s));
  } else if (t === 'plate') {
    const k = info.p.a[1], fl = info.p.a[0];
    const T_ = [['Indoor farm floor', 'Inside the glass: the rows of racks or bays, 1.2 m aisles, the central walk and the cross-aisles.'], ['The walk round the enclosed room', 'A 4 m walk all round the room, indoors: staff, carts and the doors in.'],
      ['The enclosed room', 'Fish tanks, insect crates and mushroom shelves, walled and kept apart for their smell, damp and dark. Its air rises in one shaft beside the core, out among the planting round the core\'s rooflight.'], ['The hub', 'Where the corridors\' central walks meet: the junction\'s core, packing, the cold store and the line out to the city.'],
      ['Nursery and seeding', 'A walled room in a fork of the lattice, where the rows did not fit: seeds sown in trays, germinated under light, then moved out to the racks. A door onto the walk.'],
      ['Pack and store', 'A walled room in a fork of the lattice, where the rows did not fit: the harvest is washed, packed and kept cool before it leaves. A door onto the walk.'],
      ['Plant room', 'A walled room in a fork of the lattice, where the rows did not fit: the water and nutrient dosing, pumps and the air handling for the floor round it. A door onto the walk.'],
      ['Pack, store and seeding', 'A round room in a fork of the lattice, wrapped round the funnel column so it is not seen: the harvest packed and kept cool, seeds sown and germinated. The walks run round it on a ring, with a door onto each.']][k];
    head(icon(['walkin', 'walkin', 'room', 'core', 'room', 'room', 'room', 'room'][k], 20), T_[0]); line(T_[1]); kv('Where', FLNAME[fl]); kv('Area of this piece', fmt(info.p.area) + ' m²');
  } else if (t === 'wall') {
    const k = info.w.kind, T_ = [['Glass', 'The enclosure, 2 m in from the deck edge, between a sill band (0.9 m) and a head band (0.7 m under the deck above): the covered walk outside, the daylight rows inside. Doors where the walks arrive.'], ['Light-tight wall', 'Between the daylight rows and the dark racks, 8 m in from the glass, with a light-lock door at each cross-aisle.'], ['The room\'s wall', 'Insulated and airtight: it keeps the smell, the damp and the dark in.'], ['Solid edge', 'A closed run of the enclosure: a dark room is behind it (on the ground, no daylight rows behind it). The sill and head bands run over it.'], ['Door', 'An opening in the glass where a walk or a ramp arrives: open under a 3 m lintel, glass above, the threshold marked on the floor.']][k];
    head('', T_[0]); line(T_[1]); kv('Where', FLNAME[Math.round(info.w.z0 / 7.2)] || '');
  } else if (t === 'land') {
    const k = info.p.a[0], z = info.p.a[1] / 10, T_ = [['Meadow bed', 'The high line\'s planting: grasses, herbs, ground cover, shrubs and berries in drifts, in a bed kerbed 0.45 m high, at least 1.6 m wide. The promenade swings between the beds; fruit trees stand here and there where a bed is 3.2 m or wider.', 'strip'],
      ['Lawn room', 'A lawn set back from the promenade, on the side away from the cycle lane: to sit, picnic and play under the orchard trees.', 'strip'],
      ['The cycle lane', 'On the high line\'s through-routes only, 3 m (4.5 m where it is busy), beside the promenade and kept left. Bikes are wheeled between levels: on the stairs a runnel, as in Amsterdam and Rotterdam; nobody rides the ramps.', 'walkout'],
      ['A crossing of the cycle lane', 'Where the walk crosses the lane: striped, so riders give way.', 'walkout'],
      ['Slow zone', 'Round each core head and at the landings, the lane and the walk share the paving: riders slow to walking pace.', 'walkout']][k];
    head(icon(T_[2], 20), T_[0]); line(T_[1]); kv('On the roof at', '+' + fmt(z, 1) + ' m'); kv('Area of this piece', fmt(info.p.area) + ' m²');
  } else if (t === 'seat') { head('', 'Seats'); line('Benches in bays off the promenade, under the trees, looking out over the edge or onto a lawn room.'); kv('On the roof at', '+' + fmt(info.w.z[0], 1) + ' m');
  } else if (t === 'core') {
    const hub = o && o[4], col = o && o[6]; head(icon('core', 20), col ? 'Core round a funnel column: an enclosed stair, a lift and a goods lift' : 'Core: an enclosed stair, a lift and a goods lift');
    line((hub ? 'At a junction, in a lobby where the corridors\' central walks meet. The enclosed rooms (fish, insects, mushrooms) on the ground and the hub\'s packing rooms above sit round the lobby. Produce goes from the hub down this core.' : 'On the corridor\'s central walk, where a ramp is more than 45 m away, so the floors need their own way down.') + ' It never stands inside a room: the rooms give way to its lobby, or its wall keeps 2 m clear of them, and a short landing joins its door to the central walk.');
    if (o) { const fl = ['ground', 'floor 1']; if (o[3] > 21) fl.push('floor 2'); kv('Serves', fl.join(', ')); kv('Size', fmt(2 * (o[5] || LAY.rules.core_r), 0) + ' m across, ' + fmt(o[3] - o[2], 1) + ' m tall'); kv('On the roof', 'a low rooflight: a glass cap 1 m above the deck, in a planted ring with a seat edge; people reach the roof by the ramps'); }
  } else if (t === 'vent') { head(icon('vent', 20), 'Vent stack'); line('The air of the enclosed room below (fish, insects, mushrooms) rises in a shaft, is filtered, and comes out 3 m above the public deck in a round planter.'); }
  else if (t === 'tree') { const sp = o && LAY.hl ? LAY.hl.species[o[5]] : null, kd = o ? o[4] : 0;
    head(icon('tree', 20), (sp ? sp[0].toUpperCase() + sp.slice(1) : 'A tree') + ['', ' in an orchard grove', ' in a seat bay', ', a shade tree', ' in a meadow bed'][kd + 1]);
    line(['Fruit trees in groves beside the promenade, public: fruit to pick, shade over the lawn rooms.', 'Shading a seat bay off the promenade.', 'A single tree where the deck is wide, for shade and to mark the way.', 'A small fruit tree (pomegranate, citrus or fig) here and there in a wide bed.'][kd]);
    kv('On the roof at', '+' + fmt(o[2] + 0.6 - 0.45, 1) + ' m'); }
  else if (t === 'walk') {
    const w = info.w, K = WKIND[w.wk]; head(icon(K[1] === 'indoor' ? 'walkin' : w.wk === 3 ? 'ramp' : 'walkout', 20), K[0] + (w.wk === 3 ? '' : ' (' + K[1] + ')'));
    line(['Along every open edge of the deck, 2 m wide, outside the glass and under the deck above.', 'Down the middle of the floor, 3 m or more, between the rows on either side. It leads to the hub.', 'From the central walk straight out to the glass, every 14 m, 1.5 m wide. The rows stop for it.',
      'The public way between the decks, without steps. Bikes are wheeled, not ridden, between levels.', 'The high line: 4 to 6 m clear, swinging between the meadow beds, wider at the junctions where the ways meet round a core.', 'All round the enclosed room at the ground.', 'Through the planting, from the promenade to the edge.', 'From a ramp or a covered walk onto the high line, across its paving; where a ramp lands in a bed, a path is cut through it.', 'On the high line\'s through-routes, beside the promenade; striped where the walk crosses it.'][w.wk]);
    kv('Where', w.wk === 3 ? 'Up to the deck at +' + [0, 7.2, 14.4, 21.6][w.fl] + ' m' : FLNAME[w.fl]); if (K[2]) kv('Width', fmt(K[2], 1) + ' m');
    const r = routeFrom(w); if (r) btn('Walk along it', () => startWalk(r));
  } else if (t === 'deck') { head('', 'The lattice deck, +' + fmt(info.z, 1) + ' m'); line('The structure: decks 1 m deep, 7.2 m apart. Outdoors and public wherever nothing stands on it.'); }
  else if (t === 'ground') { head('', 'The ground'); line(groundName(info.c)); }
}
function openIso(s) {
  const e = sysOf(s); if (!e.fam || !root.ISO || !FAM || !FAM.F[e.fam]) return;
  const P = Object.assign({}, e.P0 || {}, ISO_P[e.fam] || {});
  ISO.open({ fam: e.fam, P, mode: LOOK.mode, title: e.name, icon: icon(e.k, 26), sub: e.desc, lines: [['Where in the lattice', where(s)], ['This row there', fmt(s.area) + ' m², ' + fmt(s.a[4] / 10, 1) + ' m clear']], onClose: () => { floorBar(); need = true; } });
  floorBar();
}

// ---------------------------------------------------------------- the walkthrough: along a route at eye height
function cropRun(w, b, near) {
  const runs = []; let run = [];
  for (let k = 0; k < w.p.length / 2; k++) { const x = w.p[2 * k], y = w.p[2 * k + 1]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) run.push([x, y, w.z[k]]); else { if (run.length >= 2) runs.push(run); run = []; } }
  if (run.length >= 2) runs.push(run); if (!runs.length) return null;
  const len = r => { let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1], r[i][2] - r[i - 1][2]); return L; };
  let best = null, bv = -1e18;
  for (const r of runs) { const v = near ? -Math.min(...r.map(p => (p[0] - near[0]) ** 2 + (p[1] - near[1]) ** 2)) : len(r); if (v > bv) { bv = v; best = r; } }
  return { pts: best, L: len(best) };
}
function routeName(wk, fl) { return wk === 3 ? 'Ramp up to the deck at +' + [0, 7.2, 14.4, 21.6][fl] + ' m' : FLNAME[fl].replace(' (the public top deck)', '') + ': ' + WKIND[wk][0].replace(/^The |^A /, '') + ' (' + WKIND[wk][1] + ')'; }
function routesIn(pid) {
  const p = PBY[pid]; if (!p) return []; const b = [p.bbox[0] - 8, p.bbox[1] - 8, p.bbox[2] + 8, p.bbox[3] + 8], best = {};
  for (const w of WALKS) { if (w.wk === 2 || w.wk === 6 || w.wk === 7 || !wbInBox(w, b)) continue; const r = cropRun(w, b); if (!r || r.L < 15) continue; const k = w.wk + '_' + w.fl;
    if (!best[k] || r.L > best[k].L) best[k] = Object.assign(r, { wk: w.wk, fl: w.fl, name: routeName(w.wk, w.fl) }); }
  return Object.values(best).sort((a, b) => (a.wk === 3) - (b.wk === 3) || (a.fl - b.fl) || (a.wk - b.wk));
}
function routeFrom(w) { const b = STATE.box || [0, 0, 2400, 1800]; const r = cropRun(w, [b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6]); return r && r.L > 4 ? Object.assign(r, { wk: w.wk, fl: w.fl, name: routeName(w.wk, w.fl) }) : null; }
function roundCores(P0) {                 // the walk steps round a core (its own radius) instead of through it: resample to 1 m, push out to the radius + 1.3 m
  const P = []; for (let i = 0; i + 1 < P0.length; i++) { const a = P0[i], b = P0[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L)); for (let k = 0; k < n; k++) { const t = k / n; P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
  P.push(P0[P0.length - 1].slice());
  for (const c of LAY.cores) for (const p of P) { if (p[2] < c[2] - 0.5 || p[2] > c[3]) continue; const R_ = (c[5] || 4.5) + 1.3, dx = p[0] - c[0], dy = p[1] - c[1], d = Math.hypot(dx, dy); if (d >= R_) continue;
    const ux = d > 1e-3 ? dx / d : 1, uy = d > 1e-3 ? dy / d : 0; p[0] = c[0] + ux * R_; p[1] = c[1] + uy * R_; }
  for (let it = 0; it < 3; it++) for (let i = 1; i + 1 < P.length; i++) { const q = P[i]; let near = false; for (const c of LAY.cores) if (Math.hypot(q[0] - c[0], q[1] - c[1]) < (c[5] || 4.5) + 3.5) { near = true; break; } if (!near) continue;
    const x = (P[i - 1][0] + P[i + 1][0]) / 2, y = (P[i - 1][1] + P[i + 1][1]) / 2; let ok = true; for (const c of LAY.cores) if (Math.hypot(x - c[0], y - c[1]) < (c[5] || 4.5) + 1.1 && q[2] >= c[2] - 0.5 && q[2] <= c[3]) { ok = false; break; } if (ok) { q[0] = x; q[1] = y; } }
  return P;
}
function canopyFade(on) {                // walking: the rows' see-through boxes almost vanish and the shelf trays turn plain grey, so the plants carry the colour
  if (!gLay) return; const shelfCol = new Set(ENT.filter(e => e.rep === 'shelves' && e.col != null).map(e => e.col.toString(16) + '|1'));
  gLay.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material, k = o.userData.key;
    if (m.transparent) { if (o.userData.op0 == null) o.userData.op0 = m.opacity; const op0 = o.userData.op0; if (Math.abs(op0 - 0.28) < 1e-3 || Math.abs(op0 - 0.16) < 1e-3) { m.opacity = on ? 0.04 : op0; m.needsUpdate = true; } }
    if (k && shelfCol.has(k)) { if (o.userData.c0 == null) o.userData.c0 = m.color.getHex(); m.color.setHex(on ? 0xCBCBC6 : o.userData.c0); } });
}
function startWalk(r) {
  if (!r || r.pts.length < 2) return; if (root.ISO && ISO.isOpen()) ISO.close();
  if (!WK.on) WK.prevV = Object.assign({}, V); folkShow(false);
  const pts = roundCores(r.pts), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  Object.assign(WK, { on: true, play: true, pts, cum, len: cum[cum.length - 1], s: 0, fl: r.fl, wk: r.wk, name: r.name, yaw: 0, pitch: -4 });
  STATE.plan = null; STATE.sec = null; $('#info').style.display = 'none'; hiClear();
  setClip(); canopyFade(true); paintLattice(); buildNames(); buildLegend(); walkCam(); walkBar(); plantsUpdate(true); need = true;
}
const folkShow = on => { if (gLay) gLay.traverse(o => { if (o.userData.folk) o.visible = on; }); };   // v18: no figures in the way of the walking eye
function stopWalk() { if (!WK.on) return; WK.on = false; folkShow(true); WK.play = false; camP.fov = 35; canopyFade(false); if (WK.prevV) Object.assign(V, WK.prevV); setClip(); paintLattice(); buildNames(); buildLegend(); walkBar(); placeCam(); plantsUpdate(true); }
function pointAt(s) { const c = WK.cum, P = WK.pts; let lo = 0, hi = c.length - 1; if (s <= 0) return P[0]; if (s >= c[hi]) return P[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; } const t = (s - c[lo]) / Math.max(1e-6, c[hi] - c[lo]), a = P[lo], b = P[hi]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function walkCam() {
  const a = pointAt(WK.s), b = pointAt(Math.min(WK.len, WK.s + 5)), c0 = pointAt(Math.max(0, WK.s - 1));
  let dx = b[0] - c0[0], dy = b[1] - c0[1]; if (Math.hypot(dx, dy) < 1e-3) { dx = 1; dy = 0; }
  const yaw = Math.atan2(dy, dx) + WK.yaw * Math.PI / 180, pit = WK.pitch * Math.PI / 180, eye = a[2] + 1.65, up = (b[2] - a[2]) / 5;
  under.intensity = 0.75; camP.fov = 62; camP.near = 0.05; camP.far = 4000; camP.aspect = ASPECT || (canvas.clientWidth / Math.max(1, canvas.clientHeight));
  camP.position.set(a[0], a[1], eye); camP.lookAt(a[0] + Math.cos(yaw) * Math.cos(pit) * 10, a[1] + Math.sin(yaw) * Math.cos(pit) * 10, eye + (Math.sin(pit) + up) * 10); camP.updateProjectionMatrix();
}
function walkTick(force) {
  const t = performance.now(); if (!force && t - WK.tick < 350) return; WK.tick = t;
  const sl = $('#wkpos'); if (sl) sl.value = WK.s;
  plantsUpdate(false);
  const ps = $('#wkpass'); if (!ps) return; const x = camP.position.x, y = camP.position.y; let best = null, bd = 25;
  for (const s of SEGS) { if (WK.wk !== 3 && WK.fl < 3 && s.a[1] !== WK.fl) continue; const bb = s.bb; if (x < bb[0] - 5 || x > bb[2] + 5 || y < bb[1] - 5 || y > bb[3] + 5) continue;
    const r0 = s.rings[0]; for (let k = 0; k < r0.length; k += 2) { const d = (r0[k] - x) ** 2 + (r0[k + 1] - y) ** 2; if (d < bd) { bd = d; best = s; } } }
  if (WK.fl === 3 && WK.wk !== 3) {             // on the roof: the beds and trees beside you, never the racks on the floor below
    let tr = null, td = 64, bed = ''; for (const o of LAY.trees) { const d = (o[0] - x) ** 2 + (o[1] - y) ** 2; if (d < td) { td = d; tr = o; } } for (const p of LAND) { if (p.a[0] > 1) continue; const b = p.bb; if (x < b[0] - 4 || x > b[2] + 4 || y < b[1] - 4 || y > b[3] + 4) continue; const r0 = p.rings[0]; let q = 25; for (let k = 0; k < r0.length; k += 2) q = Math.min(q, (r0[k] - x) ** 2 + (r0[k + 1] - y) ** 2); if (q < 25) { bed = p.a[0] ? 'a lawn room' : 'a meadow bed'; break; } }
    const nm = tr && LAY.hl.species ? LAY.hl.species[tr[5]] : ''; ps.textContent = bed || nm ? ' · passing ' + [bed, nm ? nm + ' trees' : ''].filter(Boolean).join(' and ') : ''; return; }
  if (best) { const e = sysOf(best); ps.innerHTML = ' · passing ' + icon(e.k, 14) + ' ' + e.name + ', ' + (best.a[2] === 2 ? 'in the room' : best.a[2] === 0 ? 'a daylight row' : 'a dark rack'); } else ps.textContent = '';
}
function walkBar() {
  const B = $('#walkbar'); if (!B) return; if (!WK.on) { B.style.display = 'none'; B.innerHTML = ''; floorBar(); stopBar(); return; } stopBar(); B.style.display = 'flex'; B.innerHTML = '';
  const pb = el('button', 'btn sm', WK.play ? 'Pause' : 'Play'); pb.onclick = () => { if (WK.s >= WK.len) WK.s = 0; WK.play = !WK.play; walkBar(); };
  const sl = el('input'); sl.type = 'range'; sl.min = 0; sl.max = WK.len; sl.step = 0.1; sl.value = WK.s; sl.id = 'wkpos'; sl.oninput = () => { WK.s = +sl.value; walkCam(); walkTick(true); need = true; };
  const sp = el('div', 'seg'); [['Slow', 0.7], ['Walk', 1.4], ['Fast', 4]].forEach(([t, v]) => { const b = el('button', WK.speed === v ? 'on' : '', t); b.onclick = () => { WK.speed = v; walkBar(); }; sp.appendChild(b); });
  const nm = el('div', 'wkn'); nm.appendChild(el('b', null, WK.name + ' · ' + fmt(WK.len) + ' m')); const ps = el('span'); ps.id = 'wkpass'; nm.appendChild(ps);
  const sv = el('button', 'btn sm', 'Save a picture'); sv.onclick = () => savePic('Walk ' + WK.name.replace(/[^\w +.-]/g, '') + ' at ' + Math.round(WK.s) + ' m.png');
  const st = el('button', 'btn sm', 'Stop (Esc)'); st.onclick = stopWalk;
  B.append(pb, sl, sp, nm, sv, st); floorBar(); walkTick(true);
}

const rc = new T.Raycaster(), ndc = new T.Vector2();
const topL = i => CTX[i] & 3;
function pickAt(e) {
  const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam());
  const o = rc.ray.origin, d = rc.ray.direction; if (d.z > -1e-4) return 0;
  const TZ = [0, 7.2, 14.4, 21.6];
  for (let z = 23; z >= -0.5; z -= 0.5) {
    const t = (z - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t;
    if (STATE.box && (x < STATE.box[0] || x > STATE.box[2] || y < STATE.box[1] || y > STATE.box[3])) continue;
    const i = Math.floor(x / CS), j = Math.floor((FH - y) / CS); if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const c = j * GW + i;
    if (z > 0.3 && hubAt(x, y)) return 0;
    if (PART[c] && z <= Math.max(TZ[topL(c)], 1) + 0.3) { pickAt.t = t; return PART[c]; }
  }
  return 0;
}
let hovT = 0; function hover(e) { if (STATE.inPart || TW.on) return; const t = performance.now(); if (t - hovT < 60) return; hovT = t; const p = pickAt(e); if (p !== STATE.hov) { STATE.hov = p; paintLattice(); canvas.style.cursor = p ? 'pointer' : 'default'; } }
function select(p) { if (STATE.inPart && p !== STATE.inPart) return; if (p === STATE.sel) return; STATE.sel = p; paintLattice(); buildLeft(); if (LOOK.fill === 'part') buildLayout(); else numbers(); }
function goInto(p) { offStop();
  if (WK.on) stopWalk(); closeTower(); markOff(); shareOff(); STATE.floor = 'all'; STATE.plan = null; STATE.sec = null; STATE.only = false; if (WEDGE && WEDGE.id !== p) WEDGE = null;
  const b = PBY[p].bbox, m = PBY[p].type === 'H' ? 34 : 14; STATE.sel = p; STATE.inPart = p; STATE.box = [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
  $('#info').style.display = 'none'; setClip(); paintLattice(); buildLeft(); buildLayout(); V.az = -35; V.el = 38; fitBox(STATE.box, 24); { const h = hubOf(p); if (h) hubView(h, { az: -128, el: 22, tz: 92, span: 330 }); } buildRight();
}
function leave() { offStop(); if (WK.on) stopWalk(); closeTower(); markOff(); WEDGE = null; STATE.floor = 'all'; STATE.only = false; $('#info').style.display = 'none'; STATE.inPart = 0; STATE.box = null; STATE.plan = null; STATE.sec = null; setClip(); paintLattice(); V.az = -35; V.el = 32; fitBox([0, 0, 2400, 1800], 30); buildLayout(); buildRight(); buildLeft(); }

// ---------------------------------------------------------------- labels
let LBL = [], gNames = null; camO.layers.enable(1); camP.layers.enable(1);
function label(txt, col, px) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 44; x.font = `500 ${fs}px "DM Sans","Segoe UI",Arial`; const w = Math.ceil(x.measureText(txt).width) + 16;
  c.width = w; c.height = fs + 16; x.font = `500 ${fs}px "DM Sans","Segoe UI",Arial`; x.textBaseline = 'middle';
  x.fillStyle = LOOK.mode === 'dark' ? 'rgba(20,20,20,0.82)' : 'rgba(250,250,248,0.88)'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = col; x.fillText(txt, 8, c.height / 2);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.renderOrder = 10; s.layers.set(1);
  const L = { s, a: w / c.height, px }; LBL.push(L); sizeLabel(L); return L;
}
function sizeLabel(L) { const hh = ASPECT ? 1080 : (canvas.clientHeight || 600); const h = L.px * V.span / Math.max(200, hh); L.s.scale.set(h * L.a, h, 1); }
function buildNames() {
  if (gNames) { scene.remove(gNames); gNames.traverse(o => { if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }
  LBL = LBL.filter(L => L.sec || L.keep); gNames = new T.Group();
  if (LOOK.names && !WK.on && !TW.on && !SH.on) {
    const hp = hubOf(STATE.inPart), put = (t, x, y, z, px) => { const s = label(t, pal().ink, px || 13).s; s.position.set(x, y, z); gNames.add(s); };
    if (hp && !STATE.sec) { if (STATE.floor === 'B') { for (const z of BSM.zones) { let A = 0, X = 0, Y = 0; const r = z.r[0]; r.forEach((p, i) => { const q = r[(i + 1) % r.length], w = p[0] * q[1] - q[0] * p[1]; A += w; X += (p[0] + q[0]) * w; Y += (p[1] + q[1]) * w; }); put(z.n, ...toW(hp, X / 3 / A, Y / 3 / A), -4.6); } }
      else if (STATE.floor === 'F1' && !WEDGE) put('Market hall', ...toW(hp, 47 * Math.cos(151.9 * D2), 47 * Math.sin(151.9 * D2)), 12, 14); }
    else if (STATE.inPart) {
      const lv = STATE.plan != null ? (STATE.plan < 7 ? 'G' : STATE.plan < 14 ? 'F1' : STATE.plan < 21 ? 'F2' : 'TOP') : STATE.floor !== 'all' ? STATE.floor : null;
      if (!STATE.sec) for (const L of LAY.labels) { if (L[0] !== STATE.inPart || (lv && L[1] !== lv)) continue; const s = label(L[2], pal().ink, 13).s; s.position.set(L[3], L[4], L[5] + (lv ? 1 : 3)); gNames.add(s); }
    } else { HUBS.forEach(h => put(h.name + (hubOn(h) ? ' hub' : ' hub, farm'), h.cx, h.cy, hubOn(h) ? 262 : 30, 14)); [['North', 'J39'], ['East', 'J60']].forEach(([n_, j]) => { const q = PARTS.find(p => p.name === j); if (q) put(n_ + ' hub, farm', q.cx, q.cy, 30, 14); }); }
  }
  scene.add(gNames); need = true;
}
let gSec = null;
const b0x = b => b[0];
function secMarks() {
  if (gSec) { scene.remove(gSec); gSec.traverse(o => { if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); LBL = LBL.filter(L => !L.sec); gSec = null; }
  if (!STATE.sec) { need = true; return; }
  gSec = new T.Group(); const s = STATE.sec, b = STATE.box || [0, 0, 2400, 1800], ink = pal().ink;
  const at = (u, z) => s.dir === 'x' ? new T.Vector3(u, s.at - 0.5, z) : new T.Vector3(s.at - 0.5, u, z);
  const u0 = s.dir === 'x' ? b[0] : b[3], du = s.dir === 'x' ? 1 : -1;
  [[0, '±0'], [7.2, '+7.2 m'], [14.4, '+14.4 m'], [21.6, '+21.6 m']].forEach(([z, t]) => { const L = label(t, ink, 15); L.sec = true; L.s.position.copy(at(u0 + du * 8, z + 0.6)); gSec.add(L.s); });
  const fig = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 1.6), new T.MeshBasicMaterial({ color: ink })); fig.position.copy(at(u0 + du * 2, 0.8)); gSec.add(fig);
  const head = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), new T.MeshBasicMaterial({ color: ink })); head.position.copy(at(u0 + du * 2, 1.68)); gSec.add(head);
  const fl = label('1.8 m', ink, 13); fl.sec = true; fl.s.position.copy(at(u0 + du * 2, 3.0)); gSec.add(fl.s);
  const pa = [], ix = lgeo.index.array, ax = s.dir === 'x' ? 1 : 0, ox = 1 - ax, off = s.at - 0.04;
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k], b = ix[k + 1], c = ix[k + 2]; if (vKind[a] !== 1 || vKind[b] !== 1 || vKind[c] !== 1) continue;
    const da = pos[3 * a + ax] - s.at, db = pos[3 * b + ax] - s.at, dc = pos[3 * c + ax] - s.at;
    if ((da > 0 && db > 0 && dc > 0) || (da < 0 && db < 0 && dc < 0)) continue;
    const P = []; for (const [i, j, di, dj] of [[a, b, da, db], [b, c, db, dc], [c, a, dc, da]]) { if ((di > 0) === (dj > 0)) continue; const t = di / (di - dj);
      P.push([pos[3 * i + ox] + (pos[3 * j + ox] - pos[3 * i + ox]) * t, pos[3 * i + 2] + (pos[3 * j + 2] - pos[3 * i + 2]) * t]); }
    if (P.length < 2) continue; const [p0, p1] = P, q = (u, z) => ax ? [u, off, z] : [off, u, z];
    if (Math.min(p0[0], p1[0]) < (ax ? b0x(b) : b[1]) || Math.max(p0[0], p1[0]) > (ax ? b[2] : b[3])) continue;
    pa.push(...q(p0[0], p0[1]), ...q(p1[0], p1[1]), ...q(p1[0], p1[1] - 1), ...q(p0[0], p0[1]), ...q(p1[0], p1[1] - 1), ...q(p0[0], p0[1] - 1));
  }
  if (pa.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pa, 3));
    gSec.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: LOOK.mode === 'dark' ? 0xF0F0F0 : 0x2B2B2B, side: T.DoubleSide, clippingPlanes: PLBOX.slice(0, 4) }))); }
  scene.add(gSec); need = true;
}

// ---------------------------------------------------------------- panels
const $ = s => document.querySelector(s);
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const fmt = (v, d = 0) => (+v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const sw = c => { const s = el('span', 'sw'); s.style.background = c == null ? 'transparent' : '#' + c.toString(16).padStart(6, '0'); if (c == null) s.style.border = '1px solid var(--line)'; return s; };
let tm = null; const remix = () => { saveM(); clearTimeout(tm); tm = setTimeout(buildLayout, 60); };
const FLOWS = ['Fish water, rich in nutrients, is pumped up to feed the racks.',
  'Crop waste goes down in the goods lift to feed the insects.',
  'Insect frass and spent mushroom blocks go up to the roof as compost for the high line\'s beds and orchards.',
  'The room\'s air rises in one shaft beside the core, out among the planting round the core\'s rooflight on the public deck.',
  'Produce from every floor goes to the hub, then down the core and out to the city.'];
function flowSVG() {                       // a schematic section through a junction: what sits on each floor, and what passes between them
  const bx = (x, y, w, h, f, t, tc) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>` + t.split('|').map((s, i, a) => `<text x="${x + w / 2}" y="${y + h / 2 + (i - (a.length - 1) / 2) * 10 + 3}" font-size="8.5" text-anchor="middle" fill="${tc}">${s}</text>`).join('');
  const n = (x, y, k) => `<circle cx="${x}" cy="${y}" r="6.5" style="fill:var(--panel)" stroke="currentColor"/><text x="${x}" y="${y + 3}" font-size="8.5" text-anchor="middle" fill="currentColor">${k}</text>`;
  const D = '#2B2B2B', L = '#F0F0F0', lev = (y, t) => `<text x="2" y="${y}" font-size="9" fill="currentColor" opacity=".7">${t}</text>`;
  return `<svg viewBox="0 0 330 272" width="100%"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="currentColor"/></marker></defs>
  ${lev(36, 'Roof')}${lev(94, 'Floor 2')}${lev(152, 'Floor 1')}${lev(212, 'Ground')}
  ${bx(44, 10, 54, 46, '#90A470', 'Meadow|beds', D)}${bx(102, 10, 44, 46, '#647741', 'Orchards', L)}${bx(166, 10, 56, 46, '#D4835C', 'Cycle|lane', D)}${bx(226, 10, 102, 46, '#CBCBC6', 'The high line:|promenade, lawns', D)}
  ${bx(44, 68, 54, 46, '#445428', 'Daylight:|tomatoes', L)}${bx(102, 68, 44, 46, '#AFC194', 'Dark:|greens', D)}${bx(166, 68, 56, 46, '#6E6E6E', 'Hub:|packing', L)}${bx(226, 68, 102, 46, '#E8684A', 'Dark:|strawberries', D)}
  ${bx(44, 126, 54, 46, '#647741', 'Daylight:|tomatoes,|algae', L)}${bx(102, 126, 44, 46, '#AFC194', 'Dark:|greens,|wheat', D)}${bx(166, 126, 56, 46, '#6E6E6E', 'Hub: packing,|cold store', L)}${bx(226, 126, 102, 46, '#E8684A', 'Dark: strawberries,|potatoes', D)}
  ${bx(44, 186, 54, 50, '#D6E4EE', 'Fish|tanks', D)}${bx(102, 186, 44, 50, '#7C7C7C', 'Insects', L)}${bx(166, 186, 56, 50, '#F0F0F0', 'Mushrooms', D)}${bx(226, 186, 102, 50, '#90A470', 'Rows in the|corridors', D)}
  <rect x="40" y="182" width="186" height="58" fill="none" stroke="currentColor" stroke-dasharray="3 2" opacity=".8"/><text x="44" y="252" font-size="8.5" fill="currentColor" opacity=".8">the enclosed room, a 4 m walk all round it</text>
  <rect x="150" y="8" width="12" height="232" fill="#EFA65C"/><text x="156" y="266" font-size="8.5" text-anchor="middle" fill="currentColor">core</text>
  <g fill="none" stroke="currentColor" stroke-width="1.4">
   <path d="M76 186V179H124V174" marker-end="url(#ah)"/>
   <path d="M146 150H153V206H148" marker-end="url(#ah)"/>
   <path d="M190 186V180H159V33H148" marker-end="url(#ah)"/>
   <path d="M211 186V58" stroke-dasharray="4 3" marker-end="url(#ah)"/>
   <path d="M232 104H224" marker-end="url(#ah)"/><path d="M232 162H224" marker-end="url(#ah)"/>
  </g>
  ${n(100, 179, 1)}${n(153, 194, 2)}${n(159, 120, 3)}${n(211, 120, 4)}${n(232, 150, 5)}
  </svg>`;
}
function buildLeft() {
  const L = $('#left'); L.innerHTML = '';
  const p = PBY[STATE.sel];
  L.appendChild(el('div', 'pt', 'The part'));
  if (!p) L.appendChild(el('div', 'hint', 'Click a part of the lattice, a tower or a base to choose it; double-click to go into it. Or pick a place on the right.'));
  else {
    L.appendChild(el('div', 'big', p.name + (p.type === 'H' ? '' : p.type === 'J' ? ', a junction' : ', a corridor piece')));
    L.appendChild(el('div', 'hint', p.type === 'H' ? 'Three farming towers on one retail base. The lattice\'s farm floors, walks and high line run on into it; the food hub is below ground.' : fmt(p.footprint) + ' m² of lattice' + (p.over_road ? ', ' + fmt(p.over_road) + ' m² over a road' : '') + '.'));
    const row = el('div', 'btns');
    if (STATE.inPart !== p.id) { const b = el('button', 'btn', 'Go into this part'); b.onclick = () => goInto(p.id); row.appendChild(b); }
    if (STATE.inPart) { const b = el('button', 'btn', 'Back to the whole sample (Esc)'); b.onclick = leave; row.appendChild(b); }
    L.appendChild(row);
    if (p.type === 'H') { const h = HUBS[p.hub], r2 = el('div', 'views'), b2 = (t, f) => { const b = el('button', 'btn sm', t); b.onclick = f; r2.appendChild(b); }; [0, 1, 2].sort((a, b) => TOW.box[b][1][2] - TOW.box[a][1][2]).forEach(j => b2('Open the ' + TOWN[j] + ' tower', () => openTower(h, j))); b2(WEDGE === h ? 'Close the section' : 'Section through two towers', () => { if (WEDGE === h) goInto(h.id); else hubSection(h); buildLeft(); }); b2('Food hub below ground', () => { setFloor('B'); hubView(h, { el: 55, tz: -9, span: 165 }); }); L.appendChild(r2); }
  }
  L.appendChild(el('div', 'pt', 'The mix by need'));
  L.appendChild(el('div', 'hint', 'The film gives each resident 780 m² of indoor farm floor, split by food group (need). Each kind of space shares its rows among the crops the research lets grow there, in those proportions. \u201cHere\u201d is what the rows ' + (p ? 'of this part' : 'of the whole sample') + ' hold. Meat and fish need the enclosed junction rooms, and milk fermentation needs 13.4 m clear (the lattice has 6.2 m), so most of those, and oil and sugar, go to the hubs.'));
  { const got = {}; let gt = 0; for (const s of SEGS) if (!p || partHas(p, s)) { const e = sysOf(s); if (e.k === 'walk') continue; got[e.k] = (got[e.k] || 0) + s.area; gt += s.area; }
    const pc = v => v < 0.05 ? '\u2013' : v < 1 ? '<1 %' : Math.round(v) + ' %';
    let h = '<table style="width:100%;border-collapse:collapse;font-size:11.5px;margin:4px 0 10px"><tr style="opacity:.7"><td></td><td style="text-align:right">need</td><td style="text-align:right">here</td></tr>';
    for (const [g, m2, w] of NEED) { const ks = Object.keys(w), a = ks.reduce((t, k) => t + (got[k] || 0), 0);
      h += `<tr><td style="padding:2px 0">${ks.map(k => icon(k, 14)).join('')} ${g}</td><td style="text-align:right">${pc(100 * m2 / NEED_TOT)}</td><td style="text-align:right"><b>${gt ? pc(100 * a / gt) : '\u2013'}</b></td></tr>`;
      if (ks.length > 1) for (const k of ks) h += `<tr style="opacity:.75"><td style="padding:1px 0 1px 18px">${icon(k, 12)} ${EK[k].name.replace(/ \(.*\)/, '')}</td><td style="text-align:right">${pc(100 * TGT[k] / NEED_TOT)}</td><td style="text-align:right">${gt ? pc(100 * (got[k] || 0) / gt) : '\u2013'}</td></tr>`; }
    const tb = el('div'); tb.innerHTML = h + '</table>'; L.appendChild(tb); }
  L.appendChild(el('div', 'pt', 'What grows where: the sliders'));
  L.appendChild(el('div', 'hint', 'Each box is one kind of space (sun = daylight behind the glass, moon = dark, door = the enclosed room). Each slider is the share of the rows there that grows that crop: drag it and the racks change at once. Only crops that fit are offered (light, level, load, height).'));
  const have = {}; for (const s of SEGS) if (!p || partHas(p, s)) { const z = zoneKey(s); have[z] = (have[z] || 0) + s.area; }
  for (const z of ZONES) {
    if (!have[z[0]]) continue;
    const box = el('div', 'zone'), hd = el('div', 'zh'), hb = el('b'); hb.innerHTML = icon(z[0] === 'J_core' ? 'room' : z[0].endsWith('edge') ? 'sun' : 'moon', 15) + ' '; hb.appendChild(document.createTextNode(z[1]));
    hd.append(hb, el('span', 'ar', fmt(have[z[0]]) + ' m² of rows')); box.appendChild(hd);
    const m = MIX[z[0]] = MIX[z[0]] || {}, type = p ? (p.type === 'H' ? 'J' : p.type) : (z[0] === 'J_core' ? 'J' : 'C');
    for (const e of ENT) {
      const c = compat(e, z[0], type); if (!c.ok && !(m[e.k] > 0)) continue;
      const r = el('div', 'mix' + (c.ok ? '' : ' off')), s = el('input'), v = el('span', 'pc');
      s.type = 'range'; s.min = 0; s.max = 100; s.step = 1; s.value = m[e.k] || 0; s.disabled = !c.ok; v.textContent = (m[e.k] || 0) + ' %';
      s.oninput = () => { m[e.k] = +s.value; v.textContent = s.value + ' %'; remix(); };
      const lab = el('label'); lab.innerHTML = icon(e.k, 20); const tx = el('span', 'mn'); tx.append(el('span', null, e.name + (c.ok ? '' : ' (' + c.why + ')')), el('span', 'md', e.desc)); lab.appendChild(tx); lab.title = e.desc;
      r.append(lab, s, v); box.appendChild(r);
    }
    const add = el('select', 'add'); add.appendChild(el('option', null, '+ add a crop that fits here'));
    ENT.forEach(e => { if (!(m[e.k] > 0) && compat(e, z[0], type).ok) { const o = el('option', null, e.name); o.value = e.k; add.appendChild(o); } });
    add.onchange = () => { if (add.value) { m[add.value] = 10; remix(); buildLeft(); } }; if (add.options.length > 1) box.appendChild(add);
    L.appendChild(box);
  }
  const rs = el('button', 'btn', 'Reset the mixes'); rs.onclick = () => { MIX = clone(MIX0); saveM(); buildLeft(); buildLayout(); }; L.appendChild(rs);
  L.appendChild(el('div', 'pt', 'How the systems feed each other (a junction, in section)'));
  const fd = el('div', 'flow'); fd.innerHTML = flowSVG(); L.appendChild(fd);
  FLOWS.forEach((t, i) => { const r = el('div', 'lgr'); r.innerHTML = `<span class="num">${i + 1}</span>`; r.appendChild(el('span', null, t)); L.appendChild(r); });
  L.appendChild(el('div', 'pt', 'How it is laid out (proposed)'));
  ['Everything stays inside the structure and under the deck above. Ramps and the funnel columns stay clear.',
   'A covered walk, outdoors, runs 2 m wide along every open edge. The glass follows the edge behind it.',
   'Inside: a 1.2 m aisle, a 2.4 m row, a 1.2 m aisle, and so on, all following the curve, and a central walk of 3 m or more down the middle.',
   'Cross-aisles 1.5 m wide run straight from the central walk out to the glass, every 14 m. The rows stop for them; the walls have doors there.',
   'Daylight rows within 8 m of the glass. Then a light-tight wall with a walk, then the dark racks.',
   'At a junction the corridors\' central walks arrive at a hub: packing and the line out. Its core stands in a lobby at the heart, the rooms round it, never inside one.',
   'At a junction\'s ground: an enclosed room for fish, insects and mushrooms, with a 4 m walk all round it. Its air rises in one shaft beside the core, out among the planting round the core\'s rooflight.',
   'Cores (two stairs, a lift, a goods lift) by one rule: one at the heart of every junction; then on the corridors\' central walks, evenly, at most 90 m apart, wherever a deck is more than 45 m walk from a ramp. Never in the rows, the planting or the edge walk. On the roof, a paved landing round each.',
   'The ground needs no core to get out: it is at grade, open along its edges.',
   'The top deck is public, a high line: a promenade 4 to 6 m clear swinging between kerbed meadow beds, lawn rooms on the side away from the lane, orchard groves and fruit trees here and there, seats in bays; a cycle lane on the through-routes, striped where the walk crosses, slow round the cores. Bikes are wheeled between levels. Every ramp lands on it.'].forEach(t => L.appendChild(el('div', 'rule', t)));
}
function numbers() {
  const N = $('#nums'); if (!N) return; N.innerHTML = '';
  const add = (k, v, c, sub, ic) => { const r = el('div', 'nr'); const s = el('span'); if (ic) s.innerHTML = ic + ' '; else if (c !== undefined) s.append(sw(c), document.createTextNode(' ')); s.append(document.createTextNode(k)); r.append(s, el('b', null, v)); if (sub) r.appendChild(el('div', 'nsub', sub)); N.appendChild(r); };
  const p = PBY[STATE.sel], list = SEGS.filter(s => !p || partHas(p, s));
  N.appendChild(el('div', 'sub', p ? 'In ' + p.name : 'In the whole sample'));
  const area = {}; let rows = 0, tons = 0;
  for (const s of list) { const e = sysOf(s); area[e.k] = (area[e.k] || 0) + s.area; rows += s.area; }
  add('Floor in growing rows', fmt(rows) + ' m²');
  for (const e of ENT) { if (!area[e.k]) continue; const g = area[e.k] * (e.ratio || (e.k === 'highwire' ? 1 : 0)), t = e.yield && g ? g * e.yield / 1000 : null; if (t) tons += t;
    add(e.name, fmt(area[e.k]) + ' m²', e.col, (g ? fmt(g) + ' m² growing' : '') + (t ? ' · ' + fmt(t) + ' t a year' : ''), icon(e.k, 15)); }
  if (tons) add('Produce a year, where yields are known', fmt(tons) + ' t');
  const st = LAY.stats;
  add('Cores: stairs and lifts', p ? String(LAY.cores.filter(c => { const b = p.bbox; return c[0] >= b[0] && c[0] <= b[2] && c[1] >= b[1] && c[1] <= b[3]; }).length) : String(st.cores), undefined, null, icon('core', 15));
  N.appendChild(el('div', 'hint', 'Whole sample: ' + Math.round(st.ramp_ok.F1 * 100) + ' % of floor 1 and ' + Math.round(st.ramp_ok.F2 * 100) + ' % of floor 2 are within a 45 m walk of a ramp; with the cores, ' + Math.round(st.both_ok.F1 * 100) + ' % and ' + Math.round(st.both_ok.F2 * 100) + ' %. The ground is at grade. Growing area from each module in the library; yields are the indoor research\'s first-pass figures (proposed).'));
}
// ---- v10 step 3: the journey (one stop per junction type and per farm type, each a saved view in colour or in clay), 'Walk me through',
// and your own views, kept in this browser
function lightFor() { const c = LOOK.mode === 'clay' || TW.on; hemi.intensity = c ? 1.9 : 1.3; hemi.groundColor.set(c ? 0xB9B9B4 : 0x666666); sun.intensity = c ? 1.9 : 1.4; need = true; }
function applyMode() { lightFor(); tintHubs(); document.body.dataset.mode = uiMode(); if (LOOK.mode !== 'clay') LOOK.colour = LOOK.mode; saveL(); buildGround(); paintLattice(); buildLayout(); }
// ---- v25: jump to any type of place in the system. One button each; the arrows under the drawing step through them
const JT = TALL, JP = (() => { const g = GRP[JT].findIndex((q, i) => q.kind === 'farm' && i > 1); return g; })(), JH = LV[JT].findIndex(q => q.kind === 'home' && q.z > 100), JF = LV[JT].findIndex(q => q.kind === 'farm' && q.z > 80);
const STOPS = [
  ['The whole farm', null, 'all', 'The lattice on three decks with the towers in three of its hubs.', 'The whole system'],
  ['Three hubs, nine towers', { V: { az: 27, el: 15, tx: 1200, ty: 960, tz: 70, span: 1300 } }, 'all', 'Three towers in each of three hubs; the high line joins them along the roof.', 'The whole system'],
  ['Which hub each piece feeds', { city: 1 }, 'all', 'Every piece of the lattice sends its harvest to the nearest hub.', 'The whole system'],
  ['A hub in the lattice', { hub: 'Centre', v: { az: -128, el: 20, tz: 98, span: 380 } }, 'all', 'Three towers on one base, tied by bridges; the lattice arrives along every arm.', 'The whole system'],
  ['Section: towers and base', { hub: 'Centre', front: 1 }, 'all', 'Cut through two towers and the atrium: food hub below, open ground, market hall, farm floors, high line.', 'Towers and base'],
  ['The whole hub in section', { hub: 'Centre', front: 1, v: { az: 361.9, el: 6, tz: 112, span: 372 } }, 'all', 'The same cut, up to the tops of the towers.', 'Towers and base'],
  ['The retail base', { hub: 'Centre', v: { az: -128, el: 34, tz: 14, span: 175 } }, 'all', 'The base with its atrium; the high line runs round it.', 'Towers and base'],
  ['Market hall floor, +7.2 m', { hub: 'Centre', v: { az: -128, el: 58, tz: 7, span: 225 } }, 'F1', 'Market hall in the middle, a public gallery round it, then the farm.', 'Towers and base'],
  ['Farm floor, +14.4 m', { hub: 'Centre', v: { az: -128, el: 58, tz: 14, span: 225 } }, 'F2', 'The farm floors round the atrium, the walks running in from every arm.', 'Towers and base'],
  ['Ground floor', { hub: 'Centre', v: { az: -128, el: 58, tz: 0, span: 225 } }, 'G', 'Open ground under the base: glass halls round the atrium.', 'Towers and base'],
  ['Food hub below ground', { hub: 'Centre', v: { az: -128, el: 55, tz: -9, span: 200, at: [-9, -11] } }, 'B', 'Sorting hall and cold store in the middle; kitchens, makers, fish, mushrooms, compost and dispatch round a goods loop.', 'Towers and base'],
  ['The tall tower', { tower: ['Centre', JT] }, 'all', 'Farming pockets with bands of homes between them.', 'Towers and base'],
  ['A farming pocket', { tower: ['Centre', JT, null, JP] }, 'all', 'Farming floors stepping back behind the glass, planting beds along the edge.', 'Towers and base'],
  ['One farming floor', { tower: ['Centre', JT, JF] }, 'all', 'One floor of a pocket, looked into from above.', 'Towers and base'],
  ['A floor of homes', { tower: ['Centre', JT, JH] }, 'all', 'One band of homes, cut open.', 'Towers and base'],
  ['Where they meet, outside', { hub: 'Centre', arm: 1, v: { el: 17, tz: 11, span: 78 } }, 'all', 'An arm of the lattice runs into the base: three decks, one facade, one high line.', 'Where lattice and base meet'],
  ['Where they meet, floor 1', { hub: 'Centre', arm: 1, v: { el: 48, tz: 8, span: 105 } }, 'F1', 'Rows, walks and glass carry straight on from the arm into the base.', 'Where lattice and base meet'],
  ['Rows round a tower', { hub: 'Centre', foot: 0, v: { el: 52, tz: 8, span: 105 } }, 'F1', 'The farm floor passes behind the tower and keeps clear of its foot.', 'Where lattice and base meet'],
  ['High line over the base', { hub: 'Centre', v: { az: -128, el: 56, tz: 22, span: 225 } }, 'TOP', 'Beds, orchards and the cycle lane run round the atrium and the towers.', 'Where lattice and base meet'],
  ['Bend', 'J03', 'F1', 'Two legs; one core, the rows turn the corner.', 'The lattice, type by type'],
  ['T junction', 'J30', 'F1', 'Three legs, one straight through.', 'The lattice, type by type'],
  ['Y junction', 'J15', 'F1', 'Three legs evenly spread; the core at the heart, the rows in rings round it.', 'The lattice, type by type'],
  ['Corridor fork', [2299, 899], 'F1', 'Three corridors meet: one smooth walk joins each pair of legs, a round room wraps the column.', 'The lattice, type by type'],
  ['X junction', 'J09', 'F1', 'Four legs.', 'The lattice, type by type'],
  ['Five-legged star', 'J32', 'F1', 'A wider heart.', 'The lattice, type by type'],
  ['A hub without towers', 'J39', 'F1', 'The same kind of hub kept wholly as farm.', 'The lattice, type by type'],
  ['Rooms on the ground', 'J20', 'G', 'Fish, insects and mushrooms in the enclosed rooms, a wide walk round them.', 'The lattice, type by type'],
  ['Corridor', 'C082', 'F1', 'Long rows along a leg, the central walk down the middle.', 'The lattice, type by type'],
  ['The facade from outside', { V: { az: 49, el: 10, tx: 1164, ty: 8, tz: 13, span: 54 } }, 'all', 'Sill and head bands with slim glass between them; the racks show through.', 'The lattice, type by type'],
  ['The high line', [1712, 640], 'TOP', 'The promenade between meadow beds, lawn rooms and orchards; the cycle lane on the through-routes.', 'The high line'],
  ['Walk the high line', { walk: [1712, 640, 4, 3] }, 'TOP', 'At eye height along the promenade.', 'The high line'],
  ['Walk a farm floor', { walk: ['C082', 0, 1, 1] }, 'F1', 'At eye height down the central walk of a corridor.', 'The high line'],
];
let STOPI = -1, GOING = false;
// you went somewhere yourself: the jump button is no longer marked, its line goes, a running tour stops
function offStop() { if (GOING) return; if (TOUR) { TOUR = null; setTimeout(buildRight); } if (STOPI < 0) return; STOPI = -1; stopBar(); document.querySelectorAll('#right .jt .btn.on').forEach(b => b.classList.remove('on')); }
function partNamed(nm) { return Object.values(PBY).find(p => p.name === nm); }
function partAtXY(x, y) { let best = null, ba = 1e18; for (const p of Object.values(PBY)) { const b = p.bbox; if (p.type !== 'H' && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) { const a = (b[2] - b[0]) * (b[3] - b[1]); if (a < ba) { ba = a; best = p; } } } return best; }
function clearAll() { if (WK.on) stopWalk(); if (root.ISO && ISO.isOpen()) ISO.close(); closeTower(); shareOff(); markOff(); if (WEDGE) { WEDGE = null; allDefs(); } $('#info').style.display = 'none'; }
function goStop(i, look) {
  const [nm, ref, fl] = STOPS[i]; GOING = true; queueMicrotask(() => { GOING = false; }); clearAll(); if (look) { const m = look === 'clay' ? 'clay' : (LOOK.colour || 'light'); if (m !== LOOK.mode) { LOOK.mode = m; applyMode(); } }
  const done = () => { STOPI = i; stopBar(); buildRight(); };
  if (!ref || ref.city || ref.V) { hubsAs(null); if (STATE.sel) { STATE.sel = 0; if (!STATE.inPart) { paintLattice(); buildLeft(); } } }
  if (!ref) { leave(); return done(); } if (ref.city) { wholeFarm(); fitBox([0, 0, 2400, 1800], 30); Object.assign(V, { az: -35, el: 46 }); placeCam(); return done(); }
  if (ref.V) { if (STATE.inPart || STATE.floor !== 'all') leave(); Object.assign(V, ref.V); placeCam(); return done(); }
  if (ref.tower) { if (STATE.inPart) leave(); const q = ref.tower; openTower(hubBy(q[0]), q[1], q[2] === null ? undefined : q[2], q[3]); return done(); }
  if (ref.hub) { const h = hubBy(ref.hub); if (!hubOn(h)) { LOOK.hub[h.name] = true; saveL(); useHubs(); buildGround(); } if (ref.front) { hubSection(h, ref.v); return done(); }
    goInto(h.id); STATE.only = false; setFloor(fl); const v = Object.assign({}, ref.v); if (ref.arm !== undefined) { const a = h.d.arms[ref.arm]; Object.assign(V, { az: Math.atan2(a.e[1], a.e[0]) / D2 + 90 + 62, el: v.el, tz: v.tz, span: v.span, tx: a.q[0] - a.e[0] * 6, ty: a.q[1] - a.e[1] * 6 }); placeCam(); } else if (ref.foot !== undefined) { const q = AX[ref.foot] * D2; hubView(h, Object.assign(v, { az: AX[ref.foot] + 90 + 25, at: [78 * Math.cos(q), 78 * Math.sin(q)] })); } else hubView(h, v); return done(); }
  if (ref.walk) { const w = ref.walk, p = typeof w[0] === 'string' ? partNamed(w[0]) : partAtXY(w[0], w[1]); if (!p) return; goInto(p.id); setFloor(fl); const r = routesIn(p.id).find(q => q.wk === w[2] && q.fl === w[3]); if (r) startWalk(r); return done(); }
  const p = Array.isArray(ref) ? partAtXY(ref[0], ref[1]) : partNamed(ref); if (!p) return;
  goInto(p.id); STATE.only = false; setFloor(fl);
  const b = p.bbox, cx = Array.isArray(ref) ? ref[0] : (b[0] + b[2]) / 2, cy = Array.isArray(ref) ? ref[1] : (b[1] + b[3]) / 2;
  Object.assign(V, { az: -35, el: fl === 'TOP' ? 30 : 40, tx: cx, ty: cy, tz: fl === 'G' ? 1 : fl === 'TOP' ? 21.6 : 8, span: Array.isArray(ref) ? (fl === 'TOP' ? 150 : 110) : Math.max(90, Math.min(420, 1.15 * Math.max(b[2] - b[0], b[3] - b[1]))) }); placeCam(); done();
}
function stopBar() {
  const B = $('#stopbar'); if (!B) return; if (STOPI < 0 || WK.on) { B.style.display = 'none'; return; } B.style.display = 'flex'; B.innerHTML = ''; const s = STOPS[STOPI], n = STOPS.length;
  const a = el('button', 'btn sm', '‹'), c = el('button', 'btn sm', '›'), x = el('button', 'btn sm', '×'), t = el('div', 'sbt'); a.title = 'The stop before'; c.title = 'The next stop'; x.title = 'Hide this line'; t.append(el('b', null, s[0]), document.createTextNode('  ' + s[3])); a.onclick = () => goStop((STOPI + n - 1) % n); c.onclick = () => goStop((STOPI + 1) % n); x.onclick = () => { STOPI = -1; stopBar(); buildRight(); };
  B.append(a, el('span', 'sbn', (STOPI + 1) + ' / ' + n), c, t, x);
}
let TOUR = null;
async function walkMeThrough() {
  if (TOUR) { TOUR = null; buildRight(); return; }
  const me = TOUR = {}; buildRight();
  for (let i = 0; i < STOPS.length; i++) { if (TOUR !== me) return; goStop(i); await new Promise(r => setTimeout(r, STOPS[i][1] && STOPS[i][1].walk ? 14000 : 5000)); }
  if (TOUR === me) { TOUR = null; goStop(0); }
}
const KV = KL + '_views';
const myViews = () => JSON.parse(localStorage.getItem(KV) || '[]');
function saveView() {
  const v = myViews(); v.push({ name: 'View ' + (v.length + 1), V: Object.assign({}, V), part: STATE.inPart || 0, floor: STATE.floor, only: STATE.only, mode: LOOK.mode, fac: LOOK.fac, proj: LOOK.proj, hub: Object.assign({}, LOOK.hub), front: WEDGE ? WEDGE.name : null, tower: TW.on ? [TW.h.name, TW.j, TW.lv, TW.grp] : null });
  localStorage.setItem(KV, JSON.stringify(v)); buildRight();
}
function openView(o) {
  clearAll(); LOOK.mode = o.mode || LOOK.mode; LOOK.fac = o.fac || LOOK.fac; LOOK.proj = o.proj || LOOK.proj; applyMode(); STOPI = -1; stopBar(); if (o.hub) hubsAs(o.hub);
  if (o.tower) { const q = o.tower; openTower(hubBy(q[0]), q[1], q[2] === null ? undefined : q[2], q[3] === null ? undefined : q[3]); Object.assign(V, o.V); placeCam(); return; }
  if (o.part && PBY[o.part]) goInto(o.part); else leave(); if (o.front) hubSection(hubBy(o.front));
  setFloor(o.floor || 'all'); STATE.only = !!o.only; setClip(); buildLayout(); Object.assign(V, o.V); placeCam();
}
function journey(R, H) {
  H('', 'Jump to', 'Pick a type of place; the arrows under the drawing step to the next one.');
  const sg = el('div', 'seg'); [['dark', 'Dark'], ['light', 'Light'], ['clay', 'Clay']].forEach(([v, t]) => { const b = el('button', LOOK.mode === v ? 'on' : '', t); b.onclick = () => { LOOK.mode = v; applyMode(); buildRight(); }; sg.appendChild(b); }); R.appendChild(sg);
  let g = null, box = null; STOPS.forEach((st, i) => { if (typeof st[1] === 'string' && !partNamed(st[1])) return; if (st[4] !== g) { g = st[4]; R.appendChild(el('div', 'lgh', g)); box = el('div', 'views jt'); R.appendChild(box); }
    const b = el('button', 'btn sm' + (i === STOPI ? ' on' : ''), st[0]); b.title = st[3]; b.onclick = () => { TOUR = null; goStop(i); }; box.appendChild(b); });
  const wb = el('button', 'btn', TOUR ? 'Stop the tour' : 'Walk me through them all'); wb.onclick = () => walkMeThrough(); const ib = el('button', 'btn', '▶ Play the introduction'); ib.onclick = () => { TOUR = null; TUR.open(true); }; R.append(ib, wb);
  const mv = el('div', 'views'), sv = el('button', 'btn sm', 'Save this view'); sv.onclick = saveView; mv.appendChild(sv);
  myViews().forEach((o, i) => {
    const row = el('div'), b = el('button', 'btn sm', o.name), d = el('button', 'btn sm', 'Remove'); row.style.cssText = 'display:flex;gap:4px;margin:2px 0';
    b.onclick = () => openView(o); d.onclick = () => { const v = myViews(); v.splice(i, 1); localStorage.setItem(KV, JSON.stringify(v)); buildRight(); };
    row.append(b, d); mv.appendChild(row);
  });
  R.appendChild(mv);
}

function buildRight() {
  const R = $('#right'); R.innerHTML = '';
  const H = (n, t, h) => { R.appendChild(el('div', 'pt', n + '   ' + t)); if (h) R.appendChild(el('div', 'hint', h)); };
  journey(R, H);
  H('', 'Hubs with towers', 'Switch one off and that hub is lattice farm again.'); { const row = el('div', 'seg'); HUBS.forEach(h => { const b = el('button', LOOK.hub[h.name] ? 'on' : '', h.name); b.onclick = () => { if (WEDGE === h || (TW.on && TW.h === h) || STATE.inPart === h.id) { clearAll(); leave(); } STOPI = -1; stopBar(); setHub(h, !LOOK.hub[h.name]); if (STATE.floor === 'B' && !hasB()) setFloor('all'); }; row.appendChild(b); }); R.appendChild(row); }
  H('1', 'Look at it', 'An axonometric, a plan of each floor, or a section you can slide.');
  const vs = el('div', 'views'), vb = (t, f) => { const b = el('button', 'btn sm', t); b.onclick = f; vs.appendChild(b); };
  vb('Axonometric', () => axo()); vb('Plan: ground', () => planAt(0)); vb('Plan: floor 1', () => planAt(7.2)); vb('Plan: floor 2', () => planAt(14.4)); vb('Plan: roof', () => planAt(41.6));
  R.appendChild(vs);
  const srow = el('div', 'row3'), sd = el('select'), ss = el('input'), sb = el('button', 'btn sm', 'Section');
  [['x', 'Cut east-west, look north'], ['y', 'Cut north-south, look east']].forEach(([v, t]) => { const o = el('option', null, t); o.value = v; sd.appendChild(o); });
  ss.type = 'range'; ss.min = 0; ss.max = 1; ss.step = 0.005; ss.value = 0.5; ss.className = 'full';
  const sec = () => { const b = STATE.box || [0, 0, 2400, 1800], dir = sd.value; STATE.sec = { dir, at: dir === 'x' ? b[1] + (b[3] - b[1]) * ss.value : b[0] + (b[2] - b[0]) * ss.value }; if (STATE.plan != null) { STATE.plan = null; paintLattice(); } setClip(); buildNames(); };
  sb.onclick = () => { sec(); sectionFit(sd.value); }; ss.oninput = sec; sd.onchange = sec; srow.append(sd, sb);
  R.appendChild(el('div', 'hint', 'Section: pick a direction, press Section, then slide the cut.')); R.appendChild(srow); R.appendChild(ss);
  H('2', 'Floor by floor', 'Cuts the view just under the deck above, so you look into one floor. "This floor only" hides the floors below as well. The same buttons sit at the top of the drawing.');
  const fs = el('div', 'seg'); [['all', 'All'], ['B', 'Basement'], ['G', 'Ground'], ['F1', 'Floor 1'], ['F2', 'Floor 2'], ['TOP', 'Roof']].forEach(([v, t]) => { if (v === 'B' && !hasB()) return; const b = el('button', STATE.floor === v ? 'on' : '', t); b.onclick = () => setFloor(v); fs.appendChild(b); }); R.appendChild(fs);
  { const row = el('div', 'row'), l = el('label'), c = el('input'); c.type = 'checkbox'; c.checked = STATE.only; c.disabled = ['all', 'G', 'B'].includes(STATE.floor); c.onchange = () => { STATE.only = c.checked; setFloor(STATE.floor); }; l.append(c, document.createTextNode(' This floor only')); row.appendChild(l); R.appendChild(row); }
  H('3', 'Walk through', STATE.inPart ? 'Pick a route in this part and press Walk: the view drops to eye height (1.65 m) and walks it. Drag to look round, the wheel steps along, Space pauses, Esc stops. Or click any orange walk in the drawing and press "Walk along it".' : 'Go into a part first: double-click it.');
  if (STATE.inPart) {
    const RT = routesIn(STATE.inPart), row = el('div', 'row3'), sel = el('select'), go = el('button', 'btn sm', 'Walk');
    RT.forEach((r, i) => { const o = el('option', null, r.name + ', ' + fmt(r.L) + ' m'); o.value = i; sel.appendChild(o); });
    const d = RT.findIndex(r => r.wk === 1 && r.fl === 1); if (d >= 0) sel.value = d;
    go.onclick = () => startWalk(RT[+sel.value]); go.disabled = !RT.length; row.append(sel, go); R.appendChild(row);
  }
  H('4', 'Show or hide', 'Each switch adds or takes away one layer of the drawing.');
  const tog = (ic, lab, hint, k, after) => { const row = el('div', 'row chk'), c = el('input'), l = el('label'); c.type = 'checkbox'; c.checked = !!LOOK[k]; c.onchange = () => { LOOK[k] = c.checked; saveL(); after(); };
    l.appendChild(c); if (ic) { const s = el('span'); s.innerHTML = ic; l.appendChild(s); } l.appendChild(document.createTextNode(lab)); row.appendChild(l); if (hint) row.appendChild(el('div', 'th', hint)); R.appendChild(row); };
  tog(icon('walkin', 15), 'Circulation: walks, ramps and cores', 'Orange is where people move: solid bands indoors, dashed outdoors. Click a walk to walk along it.', 'walks', () => { paintLattice(); buildLayout(); });
  tog(icon('ramp', 15), 'Circulation diagram', 'Everything that is not circulation turns grey; over the whole sample too.', 'circ', () => { setClip(); paintLattice(); buildLayout(); buildRight(); });
  tog('', 'How far to a ramp or a core', 'Colours each floor: green, a ramp within a 45 m walk (ground: a way out); sand, a core within 45 m; red, further.', 'cov', () => { paintLattice(); buildLayout(); });
  tog(icon('racksS', 15), 'Plants up close', 'Zoom in or walk: the racks fill with plants, the low-poly trees become real ones. Double-click a rack to open it on its own.', 'plants', () => plantsUpdate(true));
  tog('', 'Where the systems meet', 'Numbered markers at one example of each meeting, explained in the key.', 'meet', buildLayout);
  tog('', 'Enclosures: glass and walls', 'Off: see inside the rooms and behind the glass.', 'encl', buildLayout);
  { const row = el('div', 'row'), sl = el('select'), th = el('div', 'th'); for (const [k_, v_] of Object.entries(FAC)) { const o = el('option'); o.value = k_; o.textContent = v_[0]; sl.appendChild(o); }
    sl.value = LOOK.fac || 'A'; th.textContent = FAC[sl.value][1]; sl.onchange = () => { LOOK.fac = sl.value; th.textContent = FAC[sl.value][1]; saveL(); buildLayout(); };
    row.appendChild(el('div', 'th', 'The glass frame, between the sill and head bands (up close):')); row.appendChild(sl); row.appendChild(th); R.appendChild(row); }
  tog(icon('core', 15), 'Cores and vents', null, 'cores', buildLayout);
  tog(icon('strip', 15), 'The roof: the high line', 'Meadow beds, lawn rooms, orchards, the cycle lane; up close, seats, people and bikes.', 'land', buildLayout);
  tog('', 'Solid decks', 'Off: inside a part the decks go see-through.', 'solid', paintLattice);
  tog('', 'Labels', null, 'names', buildNames);
  tog('', 'Soft daylight when the view rests', 'Sun, open sky and contact shadows, a moment after you stop moving.', 'soft', () => { need = true; });
  tog('', 'Buildings as ghosts', null, 'ghost', () => { gGhost.visible = LOOK.ghost && !STATE.sec && STATE.floor === 'all'; need = true; });
  tog('', 'Ground uses: fields, parks, plots in the loops', null, 'ground', buildGround);
  tog('', 'Funnel columns', null, 'columns', () => columnsShown(LOOK.columns));
  R.appendChild(el('div', 'hint', 'Outside a part, show the rows:'));
  const seg = (opts, k, after) => { const s = el('div', 'seg'); opts.forEach(([v, t]) => { const b = el('button', LOOK[k] === v ? 'on' : '', t); b.onclick = () => { LOOK[k] = v; saveL(); buildRight(); after(); }; s.appendChild(b); }); R.appendChild(s); };
  seg([['part', 'In the chosen part'], ['all', 'Everywhere'], ['none', 'Nowhere']], 'fill', buildLayout);
  H('5', 'Look');
  seg([['axo', 'Axonometric'], ['persp', 'Perspective']], 'proj', placeCam);
  const sh = el('button', 'btn', 'Save a picture (PNG)'); sh.onclick = () => savePic('Lattice ' + (PBY[STATE.sel] ? PBY[STATE.sel].name : 'sample') + (STATE.sec ? ' section' : STATE.plan != null ? ' plan' : '') + '.png'); R.appendChild(sh);
  const rl = el('button', 'btn', 'Reset the look'); rl.onclick = () => { LOOK = clone(LOOK0); saveL(); document.body.dataset.mode = uiMode(); lightFor(); tintHubs(); useHubs(); buildRight(); buildGround(); paintLattice(); buildLayout(); columnsShown(true); }; R.appendChild(rl);
  H('6', 'The numbers'); const N = el('div'); N.id = 'nums'; R.appendChild(N); numbers();
}
function floorBar() {
  const B = $('#floors'); if (!B) return; B.innerHTML = ''; if (WK.on || TW.on || (root.ISO && ISO.isOpen())) { B.style.display = 'none'; return; } B.style.display = 'flex';
  B.appendChild(el('span', 'flt', 'Floor by floor'));
  const s = el('div', 'seg'); [['all', 'All'], ['B', 'Basement −9'], ['G', 'Ground ±0'], ['F1', 'Floor 1 +7.2'], ['F2', 'Floor 2 +14.4'], ['TOP', 'Roof']].forEach(([v, t]) => { if (v === 'B' && !hasB()) return; const b = el('button', STATE.floor === v ? 'on' : '', t); b.onclick = () => setFloor(v); s.appendChild(b); }); B.appendChild(s);
  const l = el('label', 'flo'), c = el('input'); c.type = 'checkbox'; c.checked = STATE.only; c.disabled = ['all', 'G', 'B'].includes(STATE.floor); c.onchange = () => { STATE.only = c.checked; setFloor(STATE.floor); };
  l.append(c, document.createTextNode(STATE.floor === 'TOP' ? ' the roof only' : ' this floor only')); B.appendChild(l);
}
function setFloor(f) { offStop(); if (TW.on) closeTower(); STATE.floor = f; if (['all', 'G', 'B'].includes(f)) STATE.only = false; STATE.plan = null; if (f === 'B' && (V.tz > -5 && STATE.inPart)) V.tz = -9; setClip(); paintLattice(); buildLayout(); buildRight(); }
let LEGOPEN = false;
function buildLegend() {
  const G_ = $('#legend'); if (!G_) return; G_.innerHTML = ''; if (WK.on) { G_.style.display = 'none'; return; } G_.style.display = 'block';
  const P = pal(), hx = c => '#' + c.toString(16).padStart(6, '0'), swc = c => `<span class="sw" style="background:${hx(c)}"></span>`;
  const hd = el('div', 'lgt', LEGOPEN ? 'Key  (click to fold)' : 'Key  (click to open)'); hd.onclick = () => { LEGOPEN = !LEGOPEN; buildLegend(); }; G_.appendChild(hd); if (!LEGOPEN) return;
  const sec = t => G_.appendChild(el('div', 'lgh', t));
  const row = (ic, t) => { const r = el('div', 'lgr'); r.innerHTML = ic; r.appendChild(el('span', null, t)); G_.appendChild(r); };
  if (hubKey(sec, row, swc)) return; if (hubsOn().length && LOOK.mode !== 'clay' && STATE.floor === 'all' && !STATE.sec) { sec('The towers'); const c = k => HS ? HS[k].color.getHex() : 0; row(swc(c('band')), 'Bands of homes'); row(swc(c('bed')), 'Planting beds'); }
  const f = STATE.floor, roofOn = LOOK.land && (f === 'all' || f === 'TOP'), indoorOn = !(f === 'TOP' && STATE.only);
  if (FZ[f] != null || f === 'TOP') G_.appendChild(el('div', 'lgr', 'Showing: ' + (f === 'TOP' ? 'the roof' + (STATE.only ? ' only' : '') : FLNAME[FI[f]] + (STATE.only ? ' only' : ' and below'))));
  if (LOOK.meet && STATE.inPart && MEETP.length) { sec('Where the systems meet'); MEETP.forEach(i => row(`<span class="num">${i + 1}</span>`, MEET[i][0] + ': ' + MEET[i][1])); }
  if (STATE.inPart || LOOK.circ) { sec('Where people move (orange)'); row(icon('walkin'), 'Indoor walks: the central walk, the cross-aisles, round the room'); row(icon('walkout'), 'Outdoor walks: the covered edge walk, the high line promenade'); row(swc(P.bike), 'The cycle lane, on the high line only'); row(icon('ramp'), 'Ramps: the public way up'); row(icon('core'), 'Cores: enclosed, a stair, a lift, a goods lift; never in a room'); }
  if (indoorOn && !LOOK.circ) { const ks = ENT.filter(e => DRAWN[e.k] && e.col != null); if (ks.length) { sec('What grows here'); ks.forEach(e => row(icon(e.k), e.name)); } }
  if (STATE.inPart && indoorOn && !LOOK.circ) { sec('Inside and outside'); row(swc(P.indoor), 'Indoor farm floor, behind the glass'); row(swc(P.deck), 'Outdoors: the deck'); row(swc(P.room), 'The enclosed room: fish, insects, mushrooms'); row(swc(P.hub), 'The hub: packing and the line out, round the core\'s lobby'); row(swc(P.glass), 'Glass'); row(swc(P.wall), 'Light-tight and room walls'); }
  if (roofOn && STATE.inPart && !LOOK.circ) { sec('On the roof: the high line'); row(swc(P.deck), 'The promenade, 4 to 6 m clear'); row(swc(P.meadow), 'Meadow beds, kerbed'); row(swc(P.lawn), 'Lawn rooms'); row(icon('tree'), 'Orchards and fruit trees'); row(swc(P.bike), 'The cycle lane'); row(swc(P.cross), 'Where the walk crosses the lane'); row(swc(P.slow), 'Slow zone: shared, round the cores'); row(icon('vent'), 'Vents from the rooms below'); }
  if (LOOK.cov) { sec('How far to a ramp or a core'); [['A ramp within a 45 m walk (ground: a way out)', 0x90A470], ['A core within 45 m', 0xF2D99E], ['Further', 0xE8684A]].forEach(([t, c]) => row(swc(c), t)); }
  if (!STATE.inPart && !LOOK.circ && !LOOK.cov) { sec('The sample'); row(swc(P.jA), 'Junctions: the light plates'); row(swc(P.cA), 'Corridor pieces: the darker plates'); row(icon('core'), 'Cores'); G_.appendChild(el('div', 'lgr', 'Double-click a part to go into it.')); }
}
function shut() { if (WEDGE) { WEDGE = null; allDefs(); } }
function axo(b) { shut(); STATE.plan = null; STATE.sec = null; setClip(); paintLattice(); buildNames(); V.az = -35; V.el = 38; fitBox(b || STATE.box || [0, 0, 2400, 1800], 24); }
function sectionFit(dir) { shut(); const b = STATE.box || [0, 0, 2400, 1800]; V.az = dir === 'x' ? 0 : -90; V.el = 0.5; V.tx = (b[0] + b[2]) / 2; V.ty = (b[1] + b[3]) / 2; V.tz = 14; const w = dir === 'x' ? b[2] - b[0] : b[3] - b[1], a = ASPECT || canvas.clientWidth / canvas.clientHeight; V.span = Math.max(46, w * 1.08 / a); placeCam(); }
function sectionAt(dir, t) { const b = STATE.box || [0, 0, 2400, 1800]; STATE.sec = { dir, at: dir === 'x' ? b[1] + (b[3] - b[1]) * t : b[0] + (b[2] - b[0]) * t }; if (STATE.plan != null) { STATE.plan = null; paintLattice(); } setClip(); buildNames(); sectionFit(dir); }
function planAt(z) { shut(); STATE.sec = null; STATE.floor = z < 1 ? 'G' : z < 8 ? 'F1' : z < 15 ? 'F2' : 'TOP'; STATE.only = false; STATE.plan = z + 3.6; setClip(); paintLattice(); buildNames(); V.az = 0; V.el = 89.9; fitBox(STATE.box || [0, 0, 2400, 1800], 0); }
async function savePic(name) {               // the picture as it stands, with the soft daylight if that is on
  if (LOOK.soft && !SOFT.dead) await SOFT.run(120); else { renderer.setClearColor(pal().bg, 1); renderer.render(scene, cam()); } const b = await new Promise(r => canvas.toBlob(r, 'image/png')), l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 4000);
}
function shot(name, opt = {}) {
  if (opt.w) { ASPECT = opt.w / opt.h; renderer.setPixelRatio(1); renderer.setSize(opt.w, opt.h, false); placeCam(); }
  if (opt.before) opt.before();
  renderer.setClearColor(pal().bg, 1); renderer.render(scene, cam()); const data = canvas.toDataURL('image/png');
  if (opt.w) { ASPECT = null; renderer.setPixelRatio(Math.min(1.5, root.devicePixelRatio || 1)); resize(); }
  if (location.protocol.startsWith('http')) return fetch('/save', { method: 'POST', body: JSON.stringify({ name, data, check: !!opt.check, key: opt.key ? keyRows() : null }) }).then(r => r.text());
  return Promise.resolve('Pictures are saved when the app runs from its local server.');
}
let tPrev = performance.now();
const KEYC = { racksG: '#AFC194', racksS: '#E8684A', racksW: '#F2D99E', columns: '#CFDCBC', rootbox: '#EFA65C', highwire: '#647741', algae: '#445428', aqua: '#D6E4EE', insects: '#7C7C7C', mushroom: '#F0F0F0',
  walk: '#7C7C7C', core: '#EFA65C', ramp: '#EFA65C', walkin: '#EFA65C', walkout: '#EFA65C', vent: '#6E6E6E', tree: '#A9B57F', strip: '#647741', beds: '#F2D99E', sun: '#F2D99E', moon: '#7C7C7C', room: '#CBCBC6' };
function keyRows() {                         // the key on the drawing, as rows for c02_key.py to draw onto the saved picture
  const rows = [], G_ = $('#legend'), hex = v => { const m = String(v).match(/\d+/g); return m ? '#' + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('') : null; };
  const out = { rows, plan: V.el > 80 && !WK.on, span: V.span, az: V.az };
  if (!G_ || G_.style.display === 'none') return out;
  for (const c of G_.children) {
    if (c.classList.contains('lgh')) { rows.push({ h: c.textContent }); continue; } if (!c.classList.contains('lgr')) continue;
    if (/click/i.test(c.textContent)) continue;
    const r = { t: c.lastChild.textContent }, n = c.querySelector('.num'), sw_ = c.querySelector('.sw'), ic = c.querySelector('svg.ic');
    if (n) r.num = +n.textContent; else if (sw_) r.c = hex(sw_.style.background); else if (ic) { const k = [...ic.classList].find(x => x.startsWith('ic-')); r.c = KEYC[k && k.slice(3)] || null; r.dash = k === 'ic-walkout'; }
    rows.push(r);
  }
  return out;
}
function loop() {
  const t = performance.now(), dt = Math.min(0.1, (t - tPrev) / 1000); tPrev = t;
  if (WK.on && WK.play) { WK.s += WK.speed * dt; if (WK.s >= WK.len) { WK.s = WK.len; WK.play = false; walkBar(); } walkCam(); walkTick(false); need = true; }
  if (TUR.on) TUR.frame(); if (need && !SOFT.busy) { renderer.setClearColor(pal().bg, 1); renderer.render(scene, cam()); need = false; SOFT.rest(t); } else if (SOFT.on(t)) SOFT.step(); requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- v26: the introduction, drawn live by the app's own model (no film file). About 56 s, eight steps: the site, three decks, one piece of it pulled apart,
// the rows, the ways, the glass, the high line, the three hubs. A front of light passes over what each step makes. It ends on the app's opening view.
// Skip or Esc closes it at any time, Enter goes in; "Introduction" at the top right plays it again. Off with #nointro, ?embed=1 or the system's "reduce motion".
const TUR = (() => {
  const Q = { on: false, t: 0, film: false }, C1 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), SG = (t, a, b) => C1((t - a) / (b - a)), EZ = x => x * x * (3 - 2 * x), E5 = x => x * x * x * (x * (6 * x - 15) + 10), F1 = v => v.toFixed(1);
  Object.assign(Q, { C1, SG, EZ, E5 });
  let L = 'en'; try { L = /^zh/.test(localStorage.getItem('l2100.lang') || '') ? 'zh' : 'en'; } catch (e) { }
  const TX = (e, z) => L === 'zh' && z ? z : e, D = document.getElementById('tour'), q = s => D.querySelector(s), still = q('.still'), sx = still.getContext('2d'), svg = q('svg');
  // ---- what every drawn thing is, so a step can show it
  function tag() {
    const set = (o, es, st) => { for (const m of [].concat(o.material)) { const u = tuOf(m); u.tEs.value = es; m.userData.st = st; } };
    if (gGround) gGround.children.forEach((o, i) => set(o, 0, i ? 'ground' : 'base')); if (gGhost) { set(gGhost, 0, 'ghost'); gGhost.children.forEach(o => set(o, 0, 'ghost')); }
    for (const o of scene.children) { if (o.material === lmat || o.material === fillMat) set(o, 2, 'deck'); else if (parMat && o.material === parMat) { set(o, 2, 'par'); Q.par = o; } }
    if (gHub) gHub.traverse(o => { if (o.material) set(o, 0, 'hub'); });
    for (const g of [gLay, gNear, gTr, gPl, Q.ways]) if (g) g.traverse(o => { if (!o.material) return; const u = o.userData, k = u.key || '', li = u.list && u.list[0], mk = [].concat(o.material)[0].userData.kind;
      if (g === Q.ways) return set(o, 2, 'ways'); if (mk === 'plug' || (li && li.b) || (g === gLay && u.t === 'tree' && li && li.b)) return set(o, 0, 'hub');
      if (u.t === 'core' || u.t === 'vent') return set(o, 2, 'cores'); if (mk === 'tree' || u.folk || g === gTr) return set(o, 1, 'land'); if (g === gPl) return set(o, 1, 'rows');
      if (u.items && u.items[0] && /land|seat/.test(u.items[0][2].t)) return set(o, 1, 'land'); if (/^(walk|bike)\|/.test(k)) return set(o, 2, 'ways'); if (/^(glass|deck|mesh|strip)\|/.test(k)) return set(o, 1, 'glass'); if (/^(indoor|ring|room|hub|wall)\|/.test(k)) return set(o, 1, 'floor');
      set(o, 1, k ? 'rows' : 'land'); });
  }
  const mats = f => scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m.userData.st) f(m, m.userData.st, o); });
  const hide = H => mats((m, st) => { const v = H[st]; tuOf(m).tRv.value = v === undefined ? 0 : v <= 0 ? 0 : st === 'hub' ? 10 + Math.min(1, v) : v; });
  Q.tag = tag; Q.hide = hide;
  // pulled apart, the ramps' own undersides would stretch: they are left out while the levels are apart
  let idxX = null, isX = false; const mid = z => { const r = z - 7.2 * Math.floor(z / 7.2); return r > 1.35 && r < 6.2; };
  function thin(on) { if (on === isX) return; isX = on; if (on && !idxX) { const P_ = lgeo.attributes.position.array, a = []; for (let k = 0; k < idxAll.length; k += 3) { const i = idxAll[k], j = idxAll[k + 1], l = idxAll[k + 2]; if (vKind[i] !== 3 && Math.min(vKind[i], vKind[j], vKind[l]) !== 1 && Math.max(vKind[i], vKind[j], vKind[l]) === 2 && (mid(P_[3 * i + 2]) || mid(P_[3 * j + 2]) || mid(P_[3 * l + 2]))) continue; a.push(i, j, l); } idxX = new Uint32Array(a); }
    if (on) lgeo.setIndex(new T.BufferAttribute(idxX, 1)); else columnsShown(LOOK.columns); }
  const apart = E => { TU.tZ.value.set(0, E, 2 * E, 3 * E); thin(Math.abs(E) > .4); if (Q.par) Q.par.visible = Math.abs(E) < .4; }; Q.apart = apart; Q.vis = (a, b, c, d) => TU.tVis.value.set(a, b, c, d); Q.from = (x, y, R, lag) => TU.tRg.value.set(x, y, R, lag || 0);
  function plain() { TU.tZ.value.set(0, 0, 0, 0); TU.tVis.value.set(1, 1, 1, 1); TU.tRg.value.set(1226, 957, 1500, 0); TU.tRim.value = 1; thin(false); if (Q.par) Q.par.visible = true; hide({}); mats(m => { tuOf(m).tEs.value = 0; tuOf(m).tDm.value = 0; }); }
  Q.plain = plain;
  // ---- the camera along its keys, without a stop at each: monotone cubic, the span on a log scale
  function path(K) {
    const ch = ['az', 'el', 'tx', 'ty', 'tz', 'span'], T_ = K.map(k => k[0]), val = (k, c) => c === 'span' ? Math.log(k[1][c]) : k[1][c], n = K.length, M_ = {};
    for (const c of ch) { const y = K.map(k => val(k, c)), d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (T_[i + 1] - T_[i])); m[0] = 0; m[n - 1] = 0; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]); M_[c] = { y, m }; }
    return t => { let i = 0; while (i < n - 2 && t > T_[i + 1]) i++; const h = T_[i + 1] - T_[i], u = C1((t - T_[i]) / h), u2 = u * u, u3 = u2 * u, o = {}; for (const c of ch) { const { y, m } = M_[c], v = (2 * u3 - 3 * u2 + 1) * y[i] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * y[i + 1] + (u3 - u2) * h * m[i + 1]; o[c] = c === 'span' ? Math.exp(v) : v; } return o; };
  } Q.path = path;
  const view = o => { Object.assign(V, o); placeCam(); }; Q.view = view;
  // ---- words on the picture: white (ink in the light look), a straight leader from the thing to its name at the right
  // where a leader starts: on each deck, the point furthest to the right as seen from az
  Q.rim = (az, ok) => { const c = Math.cos(az * Math.PI / 180), d = Math.sin(az * Math.PI / 180), P_ = lgeo.attributes.position.array; return [7.2, 14.4, 21.6].map(z => { let best = null; for (let i = 0; i < n; i++) { if (vKind[i] === 3 || Math.abs(P_[3 * i + 2] - z) > .3) continue; const x = P_[3 * i], y = P_[3 * i + 1]; if (!ok(x, y)) continue; const s = x * c + y * d; if (!best || s > best[2]) best = [x, y, s]; } return best; }); };
  const v3 = new T.Vector3(), at = p => { const c_ = cam(); c_.updateMatrixWorld(); v3.set(p[0], p[1], p[2]).project(c_); const r = canvas.getBoundingClientRect(); return [(v3.x + 1) / 2 * r.width, (1 - v3.y) / 2 * r.height]; }; Q.at = at;
  Q.labels = A => { if (innerWidth < 700) A = null;                            // [[name, [x, y, z], how visible 0..1, side]]: names in one column, kept apart from each other
    const w = innerWidth, h = innerHeight; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); let s = ''; const S = (A || []).filter(a => a[2] > .01).map(a => ({ n: a[0], sub: a[4], p: at(a[1]), o: a[2], l: a[3] === 'l' }));
    for (const side of [false, true]) { const P = S.filter(a => a.l === side).sort((a, b) => a.p[1] - b.p[1]), gap = P.some(a => a.sub) ? 44 : 30; P.forEach((a, i) => { a.y = i ? Math.max(a.p[1], P[i - 1].y + gap) : a.p[1]; }); for (let i = P.length - 1; i >= 0; i--) P[i].y = Math.min(P[i].y, i + 1 < P.length ? P[i + 1].y - gap : h - 150); }
    for (const a of S) { const X = a.l ? w * .165 : w * .835, x1 = X + (a.l ? 8 : -8), tx = X + (a.l ? 0 : 0); s += `<g opacity="${a.o.toFixed(3)}"><path d="M${F1(a.p[0])} ${F1(a.p[1])}L${F1(x1)} ${F1(a.y)}" /><circle cx="${F1(a.p[0])}" cy="${F1(a.p[1])}" r="2.6"/><text x="${F1(tx)}" y="${F1(a.y + 5)}" text-anchor="${a.l ? 'end' : 'start'}">${a.n}</text>${a.sub ? `<text class="s" x="${F1(tx)}" y="${F1(a.y + 21)}" text-anchor="${a.l ? 'end' : 'start'}">${a.sub}</text>` : ''}</g>`; }
    if (s !== Q.ls) { svg.innerHTML = s; Q.ls = s; } };
  let ck = '';
  Q.cap = (n, t, s, o) => { const k = n + t + s; if (k !== ck) { ck = k; q('.cap i').textContent = n || ''; q('.cap b').textContent = t || ''; q('.cap span').textContent = s || ''; } q('.cap').style.opacity = o === undefined ? 1 : o; };
  Q.pips = (k, u) => { const P = [...D.querySelectorAll('.pips i')]; P.forEach((e, i) => { e.style.setProperty('--u', i < k ? 1 : i === k ? u.toFixed(3) : 0); }); };
  // ---- the eight steps
  const E0 = 86, PC = [2230, 1096], PR = 196, T_ = [0, 5.5, 12, 19, 26.5, 33.5, 40, 47], END = 56; Q.END = END;
  const CAP = [
    [TX('The site', '场地'), TX('Streets, water and blocks of one quarter, 2.4 by 1.8 km: the site the other studios use.', '一片 2.4 × 1.8 公里的城区：街道、水面和街块，与其他工作室是同一片场地。')],
    [TX('Three decks and their ramps', '三层平台与坡道'), TX('The raised structure from Structure Studio, on its columns, 7.2 m from deck to deck.', '来自结构工作室的架空结构，立在柱上，层高 7.2 米。')],
    [TX('The levels, pulled apart', '把各层拉开'), TX('Open ground, two farm floors, and the roof as a public high line. Ramps and cores tie them together.', '开放的地面、两层农场和作为公共高线公园的屋顶；坡道和核心筒把它们连起来。')],
    [TX('Rows that follow the edges', '沿边缘排布的种植行'), TX('Every row is an offset of the deck edge: crops that want daylight by the glass, dark ones inside, rooms at the junctions.', '每一行都是平台边缘的偏移线：需要日光的作物靠玻璃，暗处的在内侧，封闭房间在节点。')],
    [TX('Ways through', '动线'), TX('One walk down the middle of each arm, one round every room, a covered walk along the edge. No column stands in a walk.', '每条走廊中间一条主路，每个房间外一圈，边缘一条有顶的步道；路上没有柱子。')],
    [TX('Closed again, behind glass', '合拢，装上玻璃'), TX('A band at the sill and one at the head, slim glass between them, doors where a walk arrives.', '上下各一条实带，中间是细框玻璃，步道到达处开门。')],
    [TX('The high line', '高线公园'), TX('Meadow beds, lawns and orchards on the roof, with a promenade and a cycle lane.', '屋顶上的草甸、草坪和果园，配有散步道和自行车道。')],
    [TX('Three hubs, nine towers', '三个枢纽，九座塔'), TX('The base joins the farm floors: a food hub below ground, a market hall, and towers of farming floors and homes.', '塔基与农场层相接：地下食品中心、市集大厅，以及由农场和住宅组成的塔楼。')]];
  Q.CAP = CAP; Q.T = T_;
    function prepare() {                          // everything the steps show is built before the first frame, behind the title card
    if (Q.ways) wipe(Q.ways); const P = pal(), a = [], b = []; for (const w of WALKS) if (w.wk !== 8 || LOOK.land) ribbon(w.wk === 8 ? b : a, w, null, [2.8, 4.4, 2.4, 5.2, 3.2, 3.2, 2.4, 3.2, 4][w.wk], null, .3); Q.ways = new T.Group(); for (const [arr, c] of [[a, P.walk], [b, P.bike]]) if (arr.length) Q.ways.add(meshOf(arr, c, 1)); scene.add(Q.ways); if (gNames) gNames.visible = false; tag();
    Q.edge = Q.rim(-40, (x, y) => Math.hypot(x - PC[0], y - PC[1]) < PR * .93 && x < 2392) .map(p => p || PC);
    const home = { az: -35, el: 32, tx: 1200, ty: 900, tz: 15 }, a_ = ASPECT || (canvas.clientWidth || 1600) / (canvas.clientHeight || 900); home.span = Math.max(40, 2400 * .95 / Math.min(1, a_) + 20); Q.home = home;
    const wide = Math.max(1, 1.45 / a_), at_ = (az, el, tz, span, r = .05) => { span *= wide; const q = az * Math.PI / 180, o = span * r; return { az, el, tx: PC[0] - o * Math.cos(q), ty: PC[1] - o * Math.sin(q), tz, span }; };      // the piece a little right of the middle, clear of the words
    Q.cam = path([[0, { az: -8, el: 62, tx: 1200, ty: 900, tz: 0, span: 2050 * wide }], [6, { az: -16, el: 46, tx: 1210, ty: 905, tz: 0, span: 1640 * wide }], [11.5, { az: -24, el: 32, tx: 1330, ty: 935, tz: 10, span: 1330 * wide }], [16, at_(-31, 23, 95, 640)], [19, at_(-35, 20, 134, 500)], [26.5, at_(-46, 19, 134, 478)], [33.5, at_(-57, 21, 126, 470)], [38, at_(-64, 25, 22, 300)], [41.5, at_(-60, 30, 14, 292)], [47, { az: -48, el: 28, tx: 1480, ty: 960, tz: 20, span: 1240 * wide }], [52.5, { az: -40, el: 29, tx: 1215, ty: 905, tz: 40, span: 1980 * wide }], [END, home]]);
  } Q.prepare = prepare;
  function steps(t) {                           // the picture at t seconds
    const E = t < 11 ? -7.2 * (1 - E5(SG(t, 5.8, 11))) : E0 * (E5(SG(t, 13.6, 18.4)) - E5(SG(t, 33.4, 37.8)));
    const inP = t > 12 && t < 46.6, sm = E5(SG(t, 12, 14.8)), bg = E5(SG(t, 43.2, 46.6)), far = 2420, R = t < 5.2 ? 1540 : t < 12 ? far : inP ? Math.exp(Math.log(far) + (Math.log(PR) - Math.log(far)) * (sm - bg)) : far;
    if (t < 5.2) Q.from(1200, 900, R, 0); else Q.from(PC[0], PC[1], R, t > 19 && t < 27.5 ? .3 : 0); TU.tRim.value = t < 12 ? 1 : Math.max(1 - EZ(SG(t, 14, 14.9)), EZ(SG(t, 43.2, 43.6))) * (t < 46.6 ? 1 : 0); apart(Math.abs(E) < .02 ? 0 : E); if (inP) Q.vis(.926, .926, .926, .926); else Q.vis(1, 1, 1, 1);
    hide({ ground: 1 - EZ(SG(t, .4, 4.8)), ghost: 1 - EZ(SG(t, 51.5, 55)), deck: 1 - EZ(SG(t, 5.2, 10)), par: 1 - EZ(SG(t, 6.4, 10.6)), cores: 1 - EZ(SG(t, 15.5, 18.4)), floor: 1 - EZ(SG(t, 18.6, 22)), rows: 1 - EZ(SG(t, 19.6, 26)), ways: t > 32 ? EZ(SG(t, 32.6, 34.4)) : 1 - EZ(SG(t, 26.5, 31)), glass: 1 - EZ(SG(t, 36, 39.6)), land: 1 - EZ(SG(t, 40, 43)), hub: 1 - EZ(SG(t, 46.6, 52)) });
    { const d = .8 * (EZ(SG(t, 13, 16)) - EZ(SG(t, 43, 45))); TU.tBg.value.set(pal().bg); mats((m, st) => { if (st === 'ground' || st === 'base') tuOf(m).tDm.value = d; }); }
    if (Q.ways) Q.ways.visible = t > 26 && t < 34.5; if (gHub) gHub.visible = t > 46.4; view(Q.cam(t));
    let k = 0; while (k < 7 && t >= T_[k + 1]) k++; const t1 = k < 7 ? T_[k + 1] : END; Q.cap((k + 1) + ' / 8', CAP[k][0], CAP[k][1], Math.min(EZ(SG(t, T_[k], T_[k] + .5)), 1 - EZ(SG(t, t1 - .4, t1)))); Q.pips(k, SG(t, T_[k], t1));
    const lo = EZ(SG(t, 17, 18.4)) * (1 - EZ(SG(t, 32.8, 33.6))), z = TU.tZ.value, P = Q.edge; Q.labels(lo > .01 ? [[TX('High line', '高线公园'), [P[2][0], P[2][1], 21.6 + z.w], lo], [TX('Farm floor 2', '农场二层'), [P[1][0], P[1][1], 14.4 + z.z], lo], [TX('Farm floor 1', '农场一层'), [P[0][0], P[0][1], 7.2 + z.y], lo], [TX('Open ground', '开放地面'), [P[0][0], P[0][1], 0], lo]] : null);
  } Q.steps = steps;
  // ---- start, play, end
  const grab = () => { const w = canvas.width, h = canvas.height; if (still.width !== w || still.height !== h) { still.width = w; still.height = h; } renderer.setClearColor(pal().bg, 1); renderer.render(scene, cam()); sx.drawImage(canvas, 0, 0, w, h); }; Q.grab = grab;
  Q.frame = () => { if (Q.film || Q.wait) return; const now = performance.now(); if (Q.last !== undefined) Q.t += Math.min(.1, (now - Q.last) / 1000); Q.last = now; steps(Math.min(Q.t, END)); need = true; if (Q.t >= END + .3) Q.close(); };
  Q.open = again => {
    if (Q.on) return; if (again) { goStop(0); } Q.on = true; Q.t = 0; Q.last = undefined; document.body.classList.add('touring'); D.classList.remove('out', 'gone'); resize(); prepare(); steps(0); need = true;
    if (again) D.classList.add('play'); else { const go = () => setTimeout(() => { Q.last = undefined; Q.t = 0; D.classList.add('play'); }, Math.max(0, 1600 - performance.now() + (root.TOUR0 || 0))); Q.wait = true; (LOOK.soft ? SOFT.prep() : Promise.resolve()).then(() => { Q.wait = false; go(); }); }
  };
  Q.close = () => {
    if (!Q.on) { D.classList.add('out'); Q.skip = true; setTimeout(() => D.classList.add('gone'), 700); return; } Q.on = false; grab(); still.style.opacity = 1; Q.labels(null); D.classList.add('out'); if (Q.ways) { wipe(Q.ways); Q.ways = null; } plain(); if (gNames) gNames.visible = true; document.body.classList.remove('touring');
    resize(); fitBox([0, 0, 2400, 1800], 30); hubLod(); renderer.setClearColor(pal().bg, 1); renderer.render(scene, cam()); need = true; setTimeout(() => { D.classList.add('gone'); D.classList.remove('play'); still.style.opacity = 0; }, 750);
  };
  q('.skip').onclick = q('.enter').onclick = () => Q.close(); D.addEventListener('dblclick', e => e.stopPropagation());
  root.addEventListener('keydown', e => { if (D.classList.contains('gone') || D.classList.contains('out')) return; if (e.key === 'Escape' || (e.key === 'Enter' && Q.on)) { e.preventDefault(); Q.close(); } e.stopImmediatePropagation(); }, true);
  let calm = false; try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { } Q.off = calm || /[#&]nointro\b/.test(location.hash) || /[?&]embed=1\b/.test(location.search);
  Q.ready = () => { if (Q.skip) return; if (Q.off) { D.classList.add('gone'); return; } Q.open(false); };
  return Q;
})();

// ---------------------------------------------------------------- start
document.body.dataset.mode = uiMode(); lightFor();
{ const ic = document.getElementById('isoclose'); if (ic) ic.onclick = () => ISO && ISO.close(); }
resize(); say('Setting up the towers...'); await buildHubs(); say(''); useHubs(); buildGround(); paintLattice(); columnsShown(LOOK.columns); buildLeft(); buildRight(); buildLayout(); setClip(); fitBox([0, 0, 2400, 1800], 30); requestAnimationFrame(loop);
TUR.ready(); { const go = () => { if (TUR.on) { setTimeout(go, 500); return; } loadNear().catch(e => { say('The detailed towers did not load: ' + e.message); }); }; setTimeout(go, 400); }     // the full towers unpack once the introduction is over, so it never stutters
root.LF = { goStop, STOPS, saveView, openView, applyMode, select, goInto, leave, planAt, sectionAt, sectionFit, axo, shot, PBY, pickAt, cam, V, placeCam, fitBox, STATE, LOOK, MIX, buildLayout, buildRight, buildLeft, renderer, ENT, SEGS, setClip, LAY,
  WALKS, WK, paintLattice, buildGround, buildNames, floorBar, saveL, setFloor, routesIn, startWalk, stopWalk, walkCam, openIso, hitsAt, infoCard, highlight, plantsUpdate, sysOf, PLATES, LAND, WALLS, gPl: () => gPl, MEETP: () => MEETP,
  X: { TUR, TU, walkTick, partNamed, partAtXY, hubBy, clearAll, hubLod, trees: () => LAY.trees, TW, T, V, scene, HUBS, SOFT, openTower, closeTower, showLevel, hubSection, hubView, hubHit, hubClick, hubCard, setHub, loadNear, near: () => NEARY, LV, GRP, TOWN, TALL, wholeFarm, toW, hubAt, treesNear, nearUpdate, gNear: () => gNear, gTr: () => gTr, gHub: () => gHub, wedge: () => WEDGE, WALKS, FULL }, HUBS, FULL, useHubs, scene, look(o) { Object.assign(LOOK, o); document.body.dataset.mode = uiMode(); lightFor(); tintHubs(); useHubs(); buildGround(); paintLattice(); buildLayout(); buildRight(); columnsShown(LOOK.columns); } };
})(window).catch(e => { if (window.BADFILE) return; const m = document.getElementById('msg'); m.textContent = 'Something stopped the app: ' + e.message; m.style.display = 'block'; console.error(e); });
