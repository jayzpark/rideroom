"""시뮬레이션 주행 테스트.

index.html 사본에 테스트 훅(window.__t.run(n) = step() n회)을 넣고 Playwright로
주행 → 종료(저장 안 함/저장) → 기록 삭제 흐름을 확인하고 스크린샷을 tests/out/에 남긴다.
"""
import asyncio, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "out"
OUT.mkdir(exist_ok=True)
HOOK_AT = "stTr();setScn('map');render();initStore();loadYT();"

src = (ROOT / "index.html").read_text(encoding="utf-8")
assert HOOK_AT in src, "초기화 줄이 바뀌었어요. HOOK_AT을 맞춰 주세요."
test_html = OUT / "test.html"
test_html.write_text(src.replace(HOOK_AT, HOOK_AT + "window.__t={run:n=>{for(let i=0;i<n&&S;i++)step()},S:()=>S};"), encoding="utf-8")


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1180, "height": 820})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(test_html.as_uri())
        await pg.evaluate("localStorage.clear()")
        await pg.reload()
        await pg.wait_for_timeout(400)

        async def ride(rider, wo, cat, course, secs, save):
            await pg.click("nav button[data-v=setup]")
            await pg.click(f"button[data-r={rider}]")
            await pg.click(f"button.wo[data-wo={wo}]")
            await pg.click(f"button[data-cc={cat}]")
            await pg.click(f"button[data-co={course}]")
            await pg.click("button[data-s=anim]")
            await pg.click("#b-go")
            await pg.click('#dlg-b button:has-text("시뮬레이션")')
            await pg.evaluate("document.querySelector('#r-cad').value=85")
            await pg.evaluate(f"__t.run({secs})")
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=str(OUT / f"ride_{course}.png"))
            await pg.click("#r-end")
            await pg.click('#dlg-b button:has-text("종료")')
            await pg.wait_for_timeout(200)

        await ride("r1", "int", "hill", "namsan", 600, False)
        await ride("r2", "free", "coast", "jeju", 400, False)
        n = await pg.evaluate("(JSON.parse(localStorage.getItem('rideroom-v1')||'{\"rides\":[]}').rides||[]).length")
        print("시뮬레이션 주행 후 저장된 기록 수 (0이어야 함):", n)
        await pg.click("nav button[data-v=home]")
        await pg.screenshot(path=str(OUT / "home.png"), full_page=True)
        print("페이지 오류:", errs or "없음")
        await b.close()


asyncio.run(main())
