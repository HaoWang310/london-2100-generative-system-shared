import asyncio
from playwright.async_api import async_playwright
B='http://localhost:8777/incubator/stepback-tower-studio/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width':1200,'height':800}, device_scale_factor=2)
        await pg.goto(B+'minimal-surfaces/', wait_until='load'); await pg.wait_for_timeout(8000)
        await pg.screenshot(path='ms-full.png', full_page=True)
        pg = await b.new_page(viewport={'width':1200,'height':800}, device_scale_factor=2)
        await pg.goto(B+'unit-tower/', wait_until='load'); await pg.wait_for_timeout(12000)
        await pg.screenshot(path='ut.png')
        await b.close()
asyncio.run(main())
