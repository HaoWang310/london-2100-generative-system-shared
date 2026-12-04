# The research line end to end, in headless Chrome (4 Dec 2026): 01 hands the wool's example cells over by the mould
# page's own window.open, the wool runs all its steps and takes one urban parcel at step 17, Next hands it to Tensor
# Studio, the streets are grown, Next hands them to Structure Studio. Prints each hand-over and saves s0–s4.png.
#   python3 -m http.server 8777        (at the repository root)
#   python3 tools/line-e2e.py          (Playwright for Python and Chrome; set CHROME= for another path)
# With no network the London map and Tensor Studio's clipping library do not load; three.js is served from the
# copy in incubator/stepback-tower-studio.
import asyncio, json, os, sys
from playwright.async_api import async_playwright
BASE = 'http://localhost:8777/'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THREE = open(os.path.join(ROOT, 'incubator/stepback-tower-studio/three.min.js'), 'rb').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        await ctx.route('**/cdnjs.cloudflare.com/ajax/libs/three.js/**', lambda r: r.fulfill(body=THREE, content_type='application/javascript'))
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('main: ' + str(e)[:200]))
        await pg.goto(BASE + '#workspace', wait_until='load'); await pg.wait_for_timeout(4000)
        await pg.screenshot(path='s0.png')
        print('step', await pg.evaluate('__l2line.state.cur'), 'frames', await pg.evaluate('document.querySelectorAll(".line-frame iframe").length'))
        await pg.evaluate('__l2line.go(1)'); await pg.wait_for_timeout(9000)
        await pg.screenshot(path='s1.png')
        pkg = await pg.evaluate('''async () => { const t = await (await fetch('incubator/loop-city-wool/sample-cells.js')).text(); const w = {}; new Function('window', t)(w); return Object.keys(w); }''')
        print('sample keys', pkg)
        r = await pg.evaluate('''async () => { const t = await (await fetch('incubator/loop-city-wool/sample-cells.js')).text(); const w = {}; new Function('window', t)(w);
            const k = Object.keys(w)[0]; const P = w[k];
            const mw = document.querySelector('.line-frame iframe[data-step="1"]').contentWindow;
            try { mw.__P = P; return mw.eval('LIVE.last = window.__P; LIVE.win = window.open(LIVE.WOOL, LIVE.NAME); typeof LIVE'); } catch (e) { return 'ERR ' + e.message; } }''')
        print('mould hand-over:', r)
        await pg.wait_for_timeout(2000)
        print('after 01: step', await pg.evaluate('__l2line.state.cur'), 'cells', await pg.evaluate('!!__l2line.state.cells'), 'toast', await pg.evaluate('document.querySelector(".line-toast").textContent'))
        await pg.wait_for_timeout(20000)
        print('wool live:', await pg.evaluate('''(() => { const w = document.querySelector('.line-frame iframe[data-step="2"]'); try { return w.contentDocument.body.dataset.live || w.contentDocument.body.dataset.err || 'none'; } catch (e) { return 'x ' + e.message; } })()'''))
        await pg.screenshot(path='s2.png')
        fr = pg.frame_locator('.line-frame iframe[data-step="2"]')
        await fr.get_by_text('立即完成').first.click()
        print('wool: pressed 立即完成')
        for k in range(80):
            await pg.wait_for_timeout(3000)
            ok = await pg.evaluate('''(() => { const w = document.querySelector('.line-frame iframe[data-step="2"]').contentWindow; try { return w.eval('!!(BD.res && BD.res.blocks)'); } catch (e) { return 'ERR ' + e.message; } })()''')
            if ok is True: break
        print('wool bands ready:', ok, 'after', (k+1)*3, 's')
        await pg.screenshot(path='s2a.png')
        r = await pg.evaluate('''(() => { const w = document.querySelector('.line-frame iframe[data-step="2"]').contentWindow; try { return w.eval(`(() => { bpFresh(); const BL = BD.res.blocks; const got = [];
            for (let t = 1; t <= BL.n && got.length < 1; t++) { if (BL.cls[t] !== 1) continue; const d = bpData(t); if (d && d.ha > 4 && d.ha < 60) { BP.sel.set(t, d); got.push(d.id + ' ' + d.ha.toFixed(1) + ' ha'); } }
            return got; })()`); } catch (e) { return 'ERR ' + e.message; } })()''')
        print('parcels taken in the wool:', r)
        await pg.screenshot(path='s2b.png')
        await pg.evaluate('__l2line.next()')
        await pg.wait_for_timeout(1000)
        print('after 02: step', await pg.evaluate('__l2line.state.cur'), 'toast', await pg.evaluate('document.querySelector(".line-toast").textContent'))
        await pg.wait_for_timeout(25000)
        st = await pg.evaluate('''(() => { const w = document.querySelector('.line-frame iframe[data-step="3"]').contentWindow; return { ts6: !!w.__ts6, site: w.__TS && w.__TS.D ? [w.__TS.D.w, w.__TS.D.h, !!w.__TS.host] : null, hud: (w.document.getElementById('hud')||{}).textContent }; })()''')
        print('tensor:', st)
        await pg.screenshot(path='s3a.png')
        g = await pg.evaluate('''(() => { const w = document.querySelector('.line-frame iframe[data-step="3"]').contentWindow; try { w.__ts6.start(false); const n = w.__ts6.roadNet(); return n ? n.streets.length : 'none'; } catch (e) { return 'ERR ' + e.message; } })()''')
        print('tensor grown streets:', g)
        await pg.wait_for_timeout(3000); await pg.screenshot(path='s3.png')
        await pg.evaluate('__l2line.next()'); await pg.wait_for_timeout(25000)
        print('after 03: step', await pg.evaluate('__l2line.state.cur'), 'done', await pg.evaluate('__l2line.state.done'), 'toast', await pg.evaluate('document.querySelector(".line-toast").textContent'))
        await pg.screenshot(path='s4.png')
        print('errors', errs[:5])
        await b.close()
asyncio.run(main())
