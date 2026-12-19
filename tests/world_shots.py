import asyncio,sys,time
from playwright.async_api import async_playwright
COURSES=sys.argv[1].split(',')
STEPS=int(sys.argv[2]) if len(sys.argv)>2 else 60
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':1180,'height':760})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    logs=[]; pg.on('console',lambda m:logs.append(m.text) if m.type in('error','log') else None)
    await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(500)
    await pg.click('nav button[data-v=setup]')
    await pg.click('button.wo[data-wo=free]')
    for c in COURSES:
      cat=await pg.evaluate(f"(()=>{{const b=[...document.querySelectorAll('#c-cat button')];return null}})()")
      for cc in ['coast','alps','city','hill']:
        await pg.click(f'button[data-cc={cc}]')
        if await pg.query_selector(f'button[data-co={c}]'): break
      await pg.click(f'button[data-co={c}]'); await pg.click('button[data-s=world]')
      t=time.time()
      await pg.click('#b-go'); await pg.click('#dlg-b button:has-text("시뮬레이션")')
      await pg.evaluate("document.querySelector('#r-cad').value=88")
      try:
        await pg.wait_for_function("!document.querySelector('#worldc').classList.contains('hide')&&document.querySelector('#worldc canvas')",timeout=60000)
      except Exception as e:
        print('FAIL',c,errs[-3:],[l for l in logs][-6:]);await pg.screenshot(path=f'/tmp/wt/{c}_fail.png');continue
      bt=time.time()-t
      await pg.evaluate(f"__t.run({STEPS})"); await pg.wait_for_timeout(2500)
      await pg.click('#r-hud'); await pg.click('#r-hud'); await pg.wait_for_timeout(1200)
      await pg.screenshot(path=f'/tmp/wt/{c}.png')
      await pg.click('#r-hudshow'); 
      await pg.click('#r-end'); await pg.click('#dlg-b button:has-text("종료")'); await pg.wait_for_timeout(300)
      print(c,'build',round(bt,1),'s',flush=True)
    pass
    await b.close()
asyncio.run(main())
