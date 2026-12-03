import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width':1200,'height':800}, device_scale_factor=2)
        logs=[]; pg.on('console', lambda m: logs.append(m.type+': '+m.text[:160]))
        pg.on('pageerror', lambda e: logs.append('ERR '+str(e)[:200]))
        await pg.goto(sys.argv[1], wait_until='load', timeout=120000)
        await pg.wait_for_timeout(int(sys.argv[3]) if len(sys.argv)>3 else 20000)
        await pg.screenshot(path=sys.argv[2])
        print('\n'.join(logs[-15:]))
        await b.close()
asyncio.run(main())
