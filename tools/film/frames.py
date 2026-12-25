"""frames.py OUT [wide|phone] : draws the 750 pictures of the hero film (25 seconds, one lap of the property) with the scene in scene.js.
   Bundle the scene first (see README.md). Can be stopped and started again: pictures that exist are kept."""
import sys, asyncio, base64, time, os
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; WHICH = sys.argv[2] if len(sys.argv) > 2 else 'wide'; N = 750
W, H, PHONE = {'wide': (2560, 1066, False), 'phone': (1080, 1452, True)}[WHICH]
async def main():
    os.makedirs(OUT, exist_ok=True); left = lambda: [k for k in range(N) if not os.path.exists(f'{OUT}/{k:04d}.jpg')]
    async with async_playwright() as p:
        while left():  # a fresh browser every 120 pictures keeps the memory low
            b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); t = await b.new_page(viewport={'width': 800, 'height': 500})
            try:
                await t.goto('file://' + HERE + '/index.html'); await t.evaluate(f"window.F=FILM.build({W},{H},{{phone:{str(PHONE).lower()},passes:8,samples:0}});1")
                for k in left()[:120]:
                    t0 = time.time(); s = await t.evaluate(f"(()=>{{F.frame({k}/{N},8,{k});return F.jpeg(.97)}})()")
                    open(f'{OUT}/{k:04d}.tmp', 'wb').write(base64.b64decode(s.split(',')[1])); os.rename(f'{OUT}/{k:04d}.tmp', f'{OUT}/{k:04d}.jpg')
                    if k % 25 == 0: print(WHICH, k, round(time.time() - t0, 1), 's', flush=True)
            except Exception as e: print('again', str(e)[:120], flush=True)
            await b.close()
asyncio.run(main())
