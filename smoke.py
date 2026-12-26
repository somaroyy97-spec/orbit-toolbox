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
        page.set_default_timeout(18000)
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
            if os.getenv("BROWSER","chromium") == "chromium":
                page.locator("#jobs").click()
                page.locator("#pauseJobs").click()
                page.locator(".batchPanel input[type=file]").set_input_files(str(Path("public/orbit-192.png").resolve()))
                page.click("#queueAdd")
                expect(page.locator(".jobRow")).to_have_count(1)
                page.reload(wait_until="domcontentloaded")
                page.click("#jobs")
                expect(page.locator(".jobRow")).to_have_count(1)
                page.click("#pauseJobs")
                expect(page.locator(".jobRow")).to_contain_text("Ready",timeout=18000)
                page.locator(".jobRow button",has_text="Remove").click()
                page.click("#hubClose")
                page.evaluate("localStorage.setItem('orbit.expand','1')")
                page.click("#all")
                names=page.locator("article strong").all_text_contents()
                assert len(set(names))==65
                for name in names:
                    page.evaluate("""name=>[...document.querySelectorAll('article .open')].find(el=>el.querySelector('strong').textContent===name).click()""",name)
                    page.wait_for_function("""()=>document.querySelector('#body')?.children.length && !document.querySelector('#body .skeleton') && document.querySelector('#body').innerText.trim().length>0""")
                    assert "Close and reopen" not in page.locator("#body").inner_text(),name
                    page.evaluate("document.querySelector('#tool').close()")
                    page.wait_for_function("!document.querySelector('#body').children.length")
            search = page.locator("#search input")
            search.fill("nothing here 123")
            page.locator(".empty button").click()
            page.locator("#fav").click()
            expect(page.locator(".empty h2")).to_have_text("No favorites yet")
            page.locator(".empty button").click()
            def tool(name):
                search.fill(name)
                expect(page.locator("article .open").filter(has_text=name)).to_have_count(1)
                page.locator("article .open").filter(has_text=name).first.click()
            tool("Compress image")
            page.locator("#pick").set_input_files(str(Path("public/orbit-192.png").resolve()))
            expect(page.locator("#type")).to_have_value("WebP")
            with page.expect_download() as event:
                page.locator("#run").click()
            assert event.value.path().read_bytes()[8:12]==b'WEBP'
            page.locator(".next button",has_text="Convert to JPG").click()
            expect(page.locator("#queue")).to_contain_text("image-1.webp")
            with page.expect_download() as jpg:
                page.click("#run")
            assert jpg.value.path().read_bytes()[:2]==b'\xff\xd8'
            page.locator(".next button",has_text="Watermark image").click()
            expect(page.locator("#queue")).to_contain_text("image-1.jpg")
            page.keyboard.press("Escape")
            page.locator("#history").click()
            expect(page.locator(".log")).to_have_count(2)
            page.click("#hubClose")
            page.keyboard.press("Control+k")
            page.fill("#commands","Scientific calculator")
            page.keyboard.press("Enter")
            expect(page.locator("#head")).to_contain_text("Scientific calculator")
            page.keyboard.press("Escape")
            page.click("#customize")
            page.get_by_text("Private mode ·",exact=False).click()
            assert page.evaluate("localStorage.getItem('orbit.activity')===null")
            page.get_by_text("Compact cards").click()
            page.click("#hubClose")
            expect(page.locator("body")).to_have_class("compact")
            page.evaluate("""() => {
                const dt=new DataTransfer()
                dt.items.add(new File(["abc"],"demo.pdf",{type:"application/pdf"}))
                document.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))
            }""")
            page.fill("#commands","Merge PDF")
            page.keyboard.press("Enter")
            expect(page.locator("#queue")).to_contain_text("demo.pdf")
            page.keyboard.press("Escape")
            expect(page.locator("#recent")).to_be_empty()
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
            page.keyboard.press("Escape")
            for code,label in [("bn","ছবি ছোট করুন"),("hi","फ़ोटो छोटी करें")]:
                page.click("#customize")
                with page.expect_navigation(wait_until="domcontentloaded"):
                    page.select_option("#locale",code)
                page.fill("#search input",label)
                expect(page.locator("article .open strong")).to_have_count(1)
                expect(page.locator("article .open strong")).to_have_text(label)
            if os.getenv("BROWSER","chromium")=="chromium":
                page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
                page.evaluate("""() => {
                    const form=document.createElement('form'), input=document.createElement('input'), data=new DataTransfer()
                    data.items.add(new File(["data"],"shared.pdf",{type:"application/pdf"}))
                    input.type='file';input.name='files';input.files=data.files;form.method='post'
                    form.enctype='multipart/form-data';form.action='/receive';form.append(input);document.body.append(form);form.submit()
                }""")
                expect(page.locator("#hubBody p")).to_contain_text("1 file(s)")
        assert not errors,errors
        print("Passed",app,motion,flush=True)
        page.close()

with ThreadingHTTPServer(("127.0.0.1",0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=getattr(pw,os.getenv("BROWSER","chromium")).launch(executable_path=os.getenv("CHROMIUM_PATH"))
    run(browser,f"http://127.0.0.1:{server.server_port}/")
    browser.close()
    server.shutdown()
