// The research line (shared copy, 4 Dec 2026): the five catalogue apps one after another, each run to its end and
// handed on to the next. Each step frames the incubator app itself, unchanged, as the catalogue does (appview.js);
// the line only carries what one app gives to the next (line-handover.js):
//
//   00 London map          look at the map, flood and terrain                    → Next
//   01 Mould and growth    run 2025–2100, double-click a cell (or several)      → 02 opens by itself with the cells
//   02 Wool                the 17 steps; at step 17 click the urban parcels      → Next takes them
//   03 Tensor Studio       streets grown on those parcels                        → Next takes the network
//   04 Structure Studio    the structure on those streets                        (the last step)
//
// 01 → 02 uses the mould page's own hand-over: it opens the wool with window.open and answers its "wool-ready" with
// the cell package. Here its window.open is answered by the line instead, and the package goes to the wool framed in
// step 02. 02 → 03 reads the wool's own parcel package (bpReady, bdParcelPackage, as its "Save the parcels" does).
// 03 → 04 is Structure Studio's own "take the result from Tensor Studio", pointed at the Tensor Studio of step 03.

import { pick, getLang, onLangChange } from '../shared/i18n/index.js?v=3583649';
import { prepareLanguage, embed, pushLanguage } from './appview.js?v=3583649';
import { isCellPackage, isParcelPackage, siteSize, tensorSiteInput } from './line-handover.js?v=3583649';

export const STEPS = [
  { id: 'google-map-live', num: '00', src: 'incubator/google-map-live/',
    name: { zh: '伦敦地图', en: 'London map' },
    hint: { zh: '看伦敦的地图、洪水和地形，看完点「下一步」。', en: 'Look at London’s map, flood and terrain, then press Next.' } },
  { id: 'loop-city-mould-growth', num: '01', src: 'incubator/loop-city-mould-growth/index.html',
    name: { zh: '黏菌与生长', en: 'Mould and growth' },
    hint: { zh: '运行 2025–2100 年，然后双击一个单元（或按住 Shift 选几个再送去毛线），会自动进入 02。', en: 'Run 2025–2100, then double-click a cell (or shift-click several and send them to the wool): 02 opens by itself.' } },
  { id: 'loop-city-wool', num: '02', src: 'incubator/loop-city-wool/index.html',
    name: { zh: '毛线带', en: 'Wool' },
    hint: { zh: '走完 17 步，在第 17 步点选城市地块（Shift 多选），再点「下一步」。', en: 'Go through the 17 steps; at step 17 click the urban parcels (shift-click for more), then press Next.' } },
  { id: 'tensor-studio', num: '03', src: 'incubator/tensor-studio/index.html',
    name: { zh: '张量场', en: 'Tensor Studio' },
    hint: { zh: '在地块上生成街道，长完后点「下一步」。', en: 'Grow the streets on the parcels; when they are grown, press Next.' } },
  { id: 'structure-studio', num: '04', src: 'incubator/structure-studio/index.html',
    name: { zh: '结构工作室', en: 'Structure Studio' },
    hint: { zh: '在街道上生成结构，可以导出。这是最后一步。', en: 'Grow the structure on the streets and export it. This is the last step.' } }
];

const TXT = {
  back: { zh: '目录', en: 'Catalogue' },
  next: { zh: '下一步', en: 'Next' },
  last: { zh: '最后一步', en: 'Last step' },
  loading: { zh: '正在打开…', en: 'Opening…' },
  gotCells: { zh: '收到 {n} 个单元，正在打开毛线带…', en: '{n} cell(s) received; opening the wool…' },
  needCells: { zh: '先在 01 里运行，再双击一个单元（或 Shift 多选后送去毛线）。', en: 'Run 01 first, then double-click a cell (or shift-click several and send them to the wool).' },
  needParcels: { zh: '先走到第 17 步，点选至少一个城市地块。', en: 'Go to step 17 first and click at least one urban parcel.' },
  tooBig: { zh: '选的地块跨 {km} km，张量场最多 3.6 km：少选几块再试。', en: 'The parcels are {km} km across; Tensor Studio takes up to 3.6 km. Take fewer and try again.' },
  tooSmall: { zh: '选的地块只有 {ha} ha，张量场至少要 2 ha：多选几块再试。', en: 'The parcels are {ha} ha; Tensor Studio needs at least 2 ha. Take more and try again.' },
  onePiece: { zh: '选的地块拼成 {k} 块，只有最大的一块（{ha} ha）交给张量场，另外 {left} ha 到不了下一步。要全部带上，就选连在一起的地块。', en: 'The parcels make {k} pieces: only the largest ({ha} ha) goes to Tensor Studio, and {left} ha is left behind. To take them all, choose parcels that join.' },
  gotParcels: { zh: '收到 {n} 个地块（{ha} ha），正在交给张量场…', en: '{n} parcel(s) ({ha} ha) taken; handing them to Tensor Studio…' },
  needNet: { zh: '张量场还没长出街道：在 03 里运行到街道长完，再点「下一步」。', en: 'Tensor Studio has no streets yet: run 03 until they are grown, then press Next.' },
  gotNet: { zh: '收到 {n} 条街道，正在交给结构工作室…', en: '{n} streets taken; handing them to Structure Studio…' },
  netIn: { zh: '结构工作室已收到张量场的街道网。', en: 'Structure Studio has the street network from Tensor Studio.' },
  noNet: { zh: '结构工作室没能读到街道网，打开的是它自己的示例。', en: 'Structure Studio could not read the network; it shows its own example.' },
  tensorFail: { zh: '张量场打不开这些地块：{msg}', en: 'Tensor Studio could not open these parcels: {msg}' },
  example: { zh: '没有上一步交来的内容，打开的是它自己的示例。', en: 'Nothing was handed on from the step before, so it opens its own example.' }
};
const tx = (k, vars = {}) => pick(TXT[k]).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');

const PHONE = () => document.documentElement.classList.contains('l2phone') || matchMedia('(max-width: 760px)').matches;

export function createLine(root, { items: loadItems, onBack } = {}) {
  const $ = sel => root.querySelector(sel);
  const stage = $('.line-frame'), list = $('.line-steps'), hint = $('.line-hint'), next = $('.line-next'), toastEl = $('.line-toast');
  const frames = new Map();                 // step index -> iframe
  const S = { cur: 0, cells: null, parcels: null, net: null, netGiven: null, done: [false, false, false, false, false], seen: new Set() };
  let items = [], toastT = 0;
  const itemOf = i => items.find(it => it.id === STEPS[i].id) || null;
  const win = i => { try { return frames.get(i)?.contentWindow || null; } catch { return null; } };

  const toast = (msg, ms = 4200) => {
    toastEl.textContent = msg; toastEl.hidden = false; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.classList.remove('on'); }, ms);
  };

  // ---- frames ------------------------------------------------------------------------------------------------
  function drop(i) { const f = frames.get(i); if (f) { f.remove(); frames.delete(i); } }

  function make(i, src) {
    drop(i);
    const item = itemOf(i);
    if (item) prepareLanguage(item);
    const f = document.createElement('iframe');
    f.title = pick(STEPS[i].name);
    f.dataset.step = String(i);
    f.setAttribute('allow', 'fullscreen; geolocation; clipboard-write');
    f.addEventListener('load', () => {
      f.classList.add('is-loaded');
      if (item) { embed(f, item); pushLanguage(f, item); setTimeout(() => pushLanguage(f, item), 1500); }
      onFrameLoad(i, f);
    });
    f.src = src;
    f.classList.toggle('is-current', i === S.cur);
    stage.append(f);
    frames.set(i, f);
    return f;
  }

  function onFrameLoad(i, f) {
    if (i === 1) patchMould(f);
    if (i === 2 && S.cells && f.dataset.post === '1') { try { f.contentWindow.postMessage({ type: 'loop-city-cell-package', pkg: S.cells }, '*'); } catch { /* gone */ } }
    if (i === 4) feedStructure(f);
  }

  // 01: the mould page opens the wool with window.open("../loop-city-wool/…") and answers the wool's "wool-ready"
  // with the cell package. Here the line is the window it opens: the line says "wool-ready" and gets the package.
  function patchMould(f) {
    let w; try { w = f.contentWindow; } catch { return; }
    if (!w || w.__l2lineOpen) return;
    const own = w.open.bind(w);
    w.__l2lineOpen = true;
    w.open = function (url, name, ...rest) {
      if (/loop-city-wool/.test(String(url || ''))) {
        setTimeout(() => { try { w.postMessage({ type: 'wool-ready' }, '*'); } catch { /* gone */ } }, 0);
        return window;
      }
      return own(url, name, ...rest);
    };
  }

  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.type !== 'loop-city-cell-package' || !isCellPackage(d.pkg)) return;
    if (e.source !== win(1)) return;
    S.cells = d.pkg; S.done[1] = true;
    S.parcels = null; S.net = null; S.netGiven = null; S.done[2] = S.done[3] = S.done[4] = false;
    drop(2); drop(3); drop(4);
    const n = d.pkg.cells?.length || (d.pkg.cell ? 1 : 0) || 1;
    toast(tx('gotCells', { n }));
    go(2);
  });

  // 02: the cells as the wool reads them from its opener: kept in sessionStorage under its own name, read once
  function openWool() {
    const base = STEPS[2].src;
    if (!S.cells) return make(2, base);
    let stored = false;
    try { sessionStorage.setItem('loopCity.wool.pkg', JSON.stringify(S.cells)); stored = true; } catch { /* too large */ }
    const f = make(2, base + '#nosample');
    if (!stored) f.dataset.post = '1';
    return f;
  }

  // 03: the site goes to Tensor Studio through its parent window, as the London map hands it over
  function openTensor() {
    if (S.parcels) {
      window.__TENSOR_SITE_INPUT__ = { ...tensorSiteInput(S.parcels), lang: getLang(),
        fail: err => toast(tx('tensorFail', { msg: err?.message || String(err) }), 8000) };
    } else {
      try { delete window.__TENSOR_SITE_INPUT__; } catch { window.__TENSOR_SITE_INPUT__ = undefined; }
    }
    return make(3, STEPS[3].src);
  }

  // 04: Structure Studio's own "use" of a Tensor Studio frame (snapshotFrom, then addInput), run in its own page
  function feedStructure(f) {
    const tw = win(3);
    if (!S.net || !tw) return;
    let tries = 0;
    const attempt = () => {
      let sw; try { sw = f.contentWindow; } catch { return; }
      if (!sw || !f.isConnected) return;
      let ok = null;
      try {
        ok = sw.eval(`(function (w) { if (typeof snapshotFrom !== 'function' || typeof addInput !== 'function') return null;
          const snap = snapshotFrom(w); if (!snap) return false;
          document.getElementById('busy').style.display = 'block'; SITE = null;
          setTimeout(() => addInput(snap, 'ts'), 30); return true; })`)(tw);
      } catch { ok = null; }
      if (ok === null && ++tries < 40) { setTimeout(attempt, 250); return; }
      if (ok) { S.netGiven = S.net; S.done[4] = true; toast(tx('netIn')); render(); }
      else toast(tx('noNet'), 6000);
    };
    attempt();
  }

  // ---- the steps ---------------------------------------------------------------------------------------------
  function ensure(i) {
    if (frames.has(i)) return;
    if (i === 2) openWool();
    else if (i === 3) openTensor();
    else make(i, STEPS[i].src);
    const handed = i === 2 ? S.cells : i === 3 ? S.parcels : i === 4 ? S.net : true;
    if (!handed && i > 1) toast(tx('example'));
  }

  function go(i) {
    if (i < 0 || i >= STEPS.length) return;
    const prev = S.cur;
    S.cur = i; S.seen.add(i);
    if (i === 0) S.done[0] = true;
    try { sessionStorage.setItem('l2100.line.step', String(i)); } catch { /* private mode */ }
    ensure(i);
    for (const [k, f] of frames) f.classList.toggle('is-current', k === i);
    // a phone keeps one app at a time (iOS reloads a tab that holds too much); Tensor Studio stays until 04 has its network
    if (PHONE() && prev !== i) for (const k of [...frames.keys()]) if (k !== i && !(k === 3 && i === 4 && !S.netGiven)) drop(k);
    render();
  }

  function onNext() {
    const i = S.cur;
    if (i === 0) { S.done[0] = true; go(1); return; }
    if (i === 1) { if (S.cells) go(2); else toast(tx('needCells')); return; }
    if (i === 2) {
      const w = win(2);
      let L = null, pkg = null;
      try { L = w?.bpReady?.() || null; if (L) pkg = w.bdParcelPackage(L); } catch { L = null; }
      if (!pkg || !isParcelPackage(pkg)) { toast(tx('needParcels')); return; }
      const size = siteSize(pkg);
      if (size.across > size.maxAcross) { toast(tx('tooBig', { km: (size.across / 1000).toFixed(1) }), 6000); return; }
      if (size.area < size.minArea) { toast(tx('tooSmall', { ha: (size.area / 1e4).toFixed(1) }), 6000); return; }
      S.parcels = pkg; S.done[2] = true; S.net = null; S.netGiven = null; S.done[3] = S.done[4] = false;
      drop(3); drop(4);
      if (size.pieces > 1) toast(tx('onePiece', { k: size.pieces, ha: (size.area / 1e4).toFixed(1), left: (size.left / 1e4).toFixed(1) }), 9000);
      else toast(tx('gotParcels', { n: pkg.parcels.length, ha: (size.area / 1e4).toFixed(1) }));
      go(3);
      return;
    }
    if (i === 3) {
      let net = null; try { net = win(3)?.__ts6?.roadNet?.() || null; } catch { net = null; }
      if (!net) { toast(tx('needNet')); return; }
      S.net = net; S.done[3] = true; S.done[4] = false;
      toast(tx('gotNet', { n: net.streets.length }));
      drop(4); go(4);
    }
  }

  // ---- drawing -----------------------------------------------------------------------------------------------
  function render() {
    $('.line-back-label').textContent = tx('back');
    list.replaceChildren(...STEPS.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'line-step';
      b.setAttribute('aria-current', i === S.cur ? 'step' : 'false');
      b.title = `${s.num} ${pick(s.name)}`;
      b.innerHTML = `<span class="n">${s.num}</span><span class="t"></span><i class="d${S.done[i] ? ' done' : ''}"></i>`;
      b.querySelector('.t').textContent = pick(s.name);
      b.onclick = () => go(i);
      const li = document.createElement('li'); li.append(b); return li;
    }));
    hint.textContent = pick(STEPS[S.cur].hint);
    hint.title = hint.textContent;
    const last = S.cur === STEPS.length - 1;
    next.disabled = last;
    next.querySelector('.l').textContent = last ? tx('last') : tx('next');
    next.querySelector('.to').textContent = last ? '' : `${STEPS[S.cur + 1].num} ${pick(STEPS[S.cur + 1].name)}`;
  }

  next.addEventListener('click', onNext);
  $('.line-back').addEventListener('click', () => onBack?.());
  onLangChange(() => {
    render();
    for (const [i, f] of frames) { const it = itemOf(i); if (it) pushLanguage(f, it); }
  });

  return {
    get open() { return !root.hidden; },
    async show() {
      try { items = (await loadItems?.()) || []; } catch { items = []; }
      root.hidden = false;
      document.documentElement.classList.add('l2-line');
      let i = S.cur;
      if (!S.seen.size) { try { const k = +sessionStorage.getItem('l2100.line.step'); if (k >= 0 && k < 2) i = k; } catch { /* none */ } }
      go(i);
    },
    hide() {
      root.hidden = true;
      document.documentElement.classList.remove('l2-line');
    },
    state: S,
    go,
    next: onNext
  };
}
