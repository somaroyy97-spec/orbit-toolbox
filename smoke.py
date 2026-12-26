"""Run after npm run build with Playwright and Chromium installed."""
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from serve import OrbitHandler, ThreadingHTTPServer

class Handler(OrbitHandler):
    def log_message(self, *args):
        pass

def run(browser, url):
    for app, motion in [(False, "no-preference"), (True, "no-preference"), (False, "reduce")]:
        page = browser.new_page(reduced_motion=motion, viewport={"width": 360 if app else 1280,"height": 800})
        page.set_default_timeout(6000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("localStorage.orbitLater='9999999999999'; localStorage['orbit.intro.seen']='1'; Object.defineProperty(navigator,'standalone',{value:"+str(app).lower()+"})")
        page.goto(url, wait_until='domcontentloaded')
        for n in range(2):
            if n:
                page.reload(wait_until="domcontentloaded")
            if motion != "reduce":
                expect(page.locator("#launch.playing")).to_be_visible(timeout=1700)
            expect(page.locator("#launch")).to_be_hidden()
            expect(page.locator("article")).to_have_count(65)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if app:
                expect(page.locator("#install")).to_be_hidden()
        if motion == "reduce":
            search = page.locator("#search input")
            search.fill("nothing here 123")
            page.locator(".empty button").click()
            page.locator("#fav").click()
            expect(page.locator(".empty h2")).to_have_text("No favorites yet")
            page.locator(".empty button").click()
            def tool(name):
                search.fill(name)
                page.locator("article .open").filter(has_text=name).first.click()
            tool("Compress image")
            page.locator("#pick").set_input_files(str(Path("public/orbit-192.png").resolve()))
            expect(page.locator("#type")).to_have_value("WebP")
            with page.expect_download() as event:
                page.locator("#run").click()
            assert event.value.path().read_bytes()[8:12]==b'WEBP'
            page.keyboard.press("Escape")
            tool("Expense Tracker")
            page.fill("#name","Lunch")
            page.fill("#cost","75")
            page.click("#go")
            expect(page.locator("#out")).to_contain_text("75.00")
            page.click("#undo")
            expect(page.locator("#out")).to_contain_text("0.00")
            page.keyboard.press("Escape")
            tool("Weather")
            def forecast(route):
                n=route.request.post_data_json["page"]
                route.fulfill(json={"place":{"name":"Example","country":"IN"},"current":{},"daily":{"time":["Day "+str(n)],"temperature_2m_min":[23],"temperature_2m_max":[32],"precipitation_probability_max":[10]},"pages":3})
            page.route("**/api/weather",forecast)
            page.fill("#city","Example")
            page.click("#go")
            page.get_by_role("button",name="Next").click()
            expect(page.locator("#out")).to_contain_text("Day 2")
        assert not errors,errors
        print("Passed",app,motion,flush=True)
        page.close()

with ThreadingHTTPServer(("127.0.0.1",0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    run(browser,f"http://127.0.0.1:{server.server_port}/")
    browser.close()
    server.shutdown()
