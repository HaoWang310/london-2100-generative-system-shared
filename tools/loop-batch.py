# Loop City sites, made by the research line itself (12 Dec 2026), for Cluster Studio's loop view.
#
# For every station of the loop: the mould page runs the century (?embed=1) and gives the cell the station is in
# (its own HW.packageFor, as a double-click sends it); the main app's line takes it from there exactly as a person
# would: the wool runs all its steps, the urban parcels round the station are taken at step 17 (nearest first, while
# the group stays within --across metres), Next hands them to Tensor Studio, which places its attractors and grows
# its streets (its own placeAttractors and __ts6.start), and Structure Studio's own scripts/export-snapshot.js turns
# the result into a snapshot. Nothing in the apps is changed and no hand-over format is touched.
#
# The mould is the only step that draws random numbers (Math.random, 15 places): every page gets a fixed-seed
# Math.random before it loads, so the same --seed gives the same cells, the same parcels and the same streets
# (checked: two runs, the same snapshot). The seed and the parcels taken are written into each snapshot ("loop").
#
#   python3 -m http.server 8777                      (at the repository root)
#   python3 tools/loop-batch.py                      (Playwright for Python and Chrome; CHROME= for another path)
#   python3 tools/loop-batch.py --stations P2,S1 --across 2400 --seed 1
# Writes incubator/cluster-studio/assets/loop/<station>.snapshot.json and index.json. Without a network, give
# --polygon-clipping <file> (an ES module of polygon-clipping 0.15.7, which Tensor Studio loads from jsDelivr);
# three.js is served from the copy in incubator/stepback-tower-studio, as tools/line-e2e.py does.
import argparse, asyncio, json, os, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('--base', default='http://localhost:8777/')
ap.add_argument('--seed', type=int, default=1)
ap.add_argument('--across', type=float, default=2400, help='the most the parcels taken may span, metres (Tensor Studio takes up to 3600)')
ap.add_argument('--stations', default='', help='comma-separated station ids; all 17 when empty')
ap.add_argument('--out', default=os.path.join(ROOT, 'incubator/cluster-studio/assets/loop'))
ap.add_argument('--polygon-clipping', default='')
A = ap.parse_args()

RNG = ('(() => { let a = %d >>> 0; Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);'
       ' t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();') % A.seed
THREE = open(os.path.join(ROOT, 'incubator/stepback-tower-studio/three.min.js'), 'rb').read()
PC = open(A.polygon_clipping, 'rb').read() if A.polygon_clipping else None
SNAPJS = open(os.path.join(ROOT, 'incubator/structure-studio/scripts/export-snapshot.js')).read()
FR = lambda n: 'document.querySelector(\'.line-frame iframe[data-step="%d"]\').contentWindow' % n
T0 = time.time()
def say(*a): print('[%5.0fs]' % (time.time() - T0), *a, flush=True)

async def context(b):
    ctx = await b.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
    await ctx.add_init_script(RNG)
    await ctx.route('**/cdnjs.cloudflare.com/ajax/libs/three.js/**', lambda r: r.fulfill(body=THREE, content_type='application/javascript'))
    if PC: await ctx.route('**/cdn.jsdelivr.net/npm/polygon-clipping@0.15.7/**', lambda r: r.fulfill(body=PC, content_type='application/javascript'))
    return ctx

async def cells(b):
    """The century, once: the cell each station is in, as the mould page packs it."""
    ctx = await context(b); pg = await ctx.new_page()
    await pg.goto(A.base + 'incubator/loop-city-mould-growth/index.html?embed=1#nointro', wait_until='load')
    await pg.wait_for_function('window.LoopCityEngine && LoopCityEngine.ready', timeout=600000, polling=1000)
    await pg.evaluate('window.__done = false; LoopCityEngine.onYear((y, d) => { if (d) window.__done = true; }); LoopCityEngine.run()')
    await pg.wait_for_function('window.__done', timeout=1800000, polling=2000)
    await pg.evaluate('LoopCityEngine.extracted || LoopCityEngine.extract()')
    at = await pg.evaluate('HW.stations().map(s => ({ id: s.id, kind: s.kind, E: s.E, N: s.N, cell: HW.cellAt(s.E, s.N) }))')
    want = [s for s in A.stations.split(',') if s]
    out = {}
    for s in at:
        if want and s['id'] not in want: continue
        out[s['id']] = None if s['cell'] < 0 else await pg.evaluate('i => JSON.stringify(HW.packageFor(i))', s['cell'])
    say('century done:', len(at), 'stations,', await pg.evaluate('HW.cells.length'), 'cells')
    await ctx.close()
    return out

async def site(b, sid, pkg):
    """One station through the line: wool → parcels round the station → Tensor Studio → snapshot."""
    ctx = await context(b); pg = await ctx.new_page()
    try:
        await pg.goto(A.base + '#workspace', wait_until='load')
        await pg.evaluate('__l2line.go(1)')
        await pg.wait_for_function('(() => { try { return ' + FR(1) + '.eval("typeof LIVE !== \'undefined\' && !!window.__l2lineOpen"); } catch (e) { return false; } })()', timeout=300000, polling=500)
        await pg.evaluate('t => { const w = ' + FR(1) + '; w.__P = JSON.parse(t); w.eval("LIVE.last = window.__P; LIVE.win = window.open(LIVE.WOOL, LIVE.NAME)"); }', pkg)
        await pg.wait_for_function('(() => { const f = document.querySelector(\'.line-frame iframe[data-step="2"]\'); try { return f && f.contentDocument.body.dataset.live; } catch (e) { return false; } })()', timeout=600000, polling=1000)
        await pg.frame_locator('.line-frame iframe[data-step="2"]').get_by_text('立即完成').first.click()
        await pg.wait_for_function('(() => { try { return ' + FR(2) + '.eval("!!(BD.res && BD.res.blocks)"); } catch (e) { return false; } })()', timeout=900000, polling=2000)
        c = json.loads(pkg)['cell']; E, N = c['station_E'], c['station_N']
        sel = await pg.evaluate('''q => { const w = ''' + FR(2) + '''; w.__q = q; return w.eval(`(() => { bpFresh(); const BL = BD.res.blocks, o = DATA.origin, sx = __q[0] - o[0], sy = __q[1] - o[1], A = __q[2], C = [];
            for (let t = 1; t <= BL.n; t++) { if (BL.cls[t] !== 1) continue; const d = bpData(t); if (!d || !d.out || !d.out[0]) continue; const r = d.out[0]; let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18, cx = 0, cy = 0, k = 0;
              for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); cx += r[i]; cy += r[i + 1]; k++; }
              C.push({ t, d, box: [x0, y0, x1, y1], dist: Math.hypot(cx / k - sx, cy / k - sy) }); }
            C.sort((a, b) => a.dist - b.dist || a.t - b.t); let B = null; const got = [];
            for (const c of C) { if (c.dist > A) break; const nb = B ? [Math.min(B[0], c.box[0]), Math.min(B[1], c.box[1]), Math.max(B[2], c.box[2]), Math.max(B[3], c.box[3])] : c.box.slice();
              if (nb[2] - nb[0] > A || nb[3] - nb[1] > A) continue; B = nb; BP.sel.set(c.t, c.d); got.push([c.d.id, Math.round(c.d.ha * 10) / 10]); }
            return { urban: C.length, got }; })()`); }''', [E, N, A.across])
        if not sel['got']: raise RuntimeError('no urban parcel within %d m of the station' % A.across)
        await pg.evaluate('__l2line.next()')
        await pg.wait_for_function('(() => { try { return !!' + FR(3) + '.__ts6; } catch (e) { return false; } })()', timeout=900000, polling=2000)
        r = await pg.evaluate('(() => ' + FR(3) + '.eval("placeAttractors(); __ts6.start(false); [ATTR.length, __ts6.roadNet() ? __ts6.roadNet().streets.length : 0]"))()')
        if not r[1]: raise RuntimeError('Tensor Studio grew no streets')
        snap = await pg.evaluate('js => ' + FR(3) + '.eval(js)', SNAPJS)
        snap.pop('exported', None); snap.pop('context', None)          # as the London snapshots: what the engines need
        snap['site'] = 'loop-' + sid
        snap['loop'] = {'station': sid, 'kind': {'P': 'primary', 'A': 'airport', 'S': 'secondary'}[sid[0]],   # by the id, as loop-stations.json 'station_E': round(E, 1), 'station_N': round(N, 1), 'cell': c['id'],
                        'seed': A.seed, 'across': A.across, 'parcels': [g[0] for g in sel['got']], 'parcels_ha': round(sum(g[1] for g in sel['got']), 1),
                        'made_by': 'tools/loop-batch.py: the research line with each app\'s defaults (not a designed site)'}
        say(sid, ':', len(sel['got']), 'parcels', snap['loop']['parcels_ha'], 'ha,', r[0], 'attractors,', r[1], 'streets')
        return snap
    finally:
        await ctx.close()

async def main():
    os.makedirs(A.out, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),
                                    args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pk = await cells(b)
        idx = []
        for sid in sorted(pk, key=lambda s: ('PAS'.index(s[0]), int(s[1:]))):
            rec = {'station': sid, 'file': None}
            try:
                if not pk[sid]: raise RuntimeError('the station is in no cell')
                snap = await site(b, sid, pk[sid])
                fn = sid + '.snapshot.json'
                with open(os.path.join(A.out, fn), 'w') as f: json.dump(snap, f, separators=(',', ':'))
                rec.update(file=fn, kind=snap['loop']['kind'], parcels_ha=snap['loop']['parcels_ha'], origin=snap['origin'], w=round(snap['w'], 1), h=round(snap['h'], 1))
            except Exception as e:
                rec['error'] = str(e)[:300]; say(sid, 'failed:', rec['error'])
            idx.append(rec)
        with open(os.path.join(A.out, 'index.json'), 'w') as f:
            json.dump({'format': 'cluster-studio/loop-sites@1', 'seed': A.seed, 'across': A.across, 'sites': idx}, f, indent=1)
        await b.close()
        say('done:', sum(1 for r in idx if r['file']), 'of', len(idx), 'sites')

asyncio.run(main())
