"""Exercise two independent dashboards with an in-memory sync API."""
import os
import threading
from playwright.sync_api import sync_playwright, expect
from serve import OrbitHandler, ThreadingHTTPServer

class QuietHandler(OrbitHandler):
    def log_message(self,*args):
        pass

def check(browser,url):
    store={}
    def handle(route):
        req=route.request.post_data_json
        key=req["token"]
        assert "expenses" not in route.request.post_data
        assert "favorites" not in route.request.post_data
        if req["action"]=="read":
            if key not in store:
                return route.fulfill(status=404,json={})
        elif req["action"]=="delete":
            del store[key]
            return route.fulfill(json={})
        else:
            store[key]={"data":req["data"],"version":str(len(store)+1)}
        route.fulfill(json=store[key])
    def device():
        p=browser.new_page(reduced_motion="reduce")
        p.add_init_script('localStorage.orbitLater="9999999999999"')
        p.route("**/api/sync",handle)
        p.on("dialog",lambda dialog:dialog.accept())
        p.goto(url,wait_until="domcontentloaded")
        p.click("#customize")
        p.locator(".cloud summary").click()
        return p
    a=device()
    a.select_option("#accent","Forest")
    a.evaluate("localStorage.expenses='[]'")
    a.get_by_text("Enable cloud sync",exact=True).click()
    expect(a.locator("#syncStatus")).to_contain_text("Sync on")
    secret=a.evaluate("JSON.parse(localStorage['orbit.link.v1']).code")
    b=device()
    b.locator(".cloud input").fill(secret)
    b.get_by_text("Connect this device",exact=True).click()
    expect(b.locator("html")).to_have_attribute("data-accent","Forest")
    assert b.evaluate('localStorage.getItem("expenses")') is None
    b.select_option("#accent","Berry")
    b.wait_for_function("JSON.parse(localStorage['orbit.link.v1']).base['orbit.accent']==='Berry'",timeout=15000)
    a.get_by_text("Sync now",exact=True).click()
    expect(a.locator("html")).to_have_attribute("data-accent","Berry")
    a.get_by_text("Delete cloud copy",exact=True).click()
    expect(a.locator(".cloud input")).to_be_visible()
    assert not store
    print("Pair, auto-save, pull, isolation and deletion passed")

with ThreadingHTTPServer(("127.0.0.1",0),QuietHandler) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    check(browser,f"http://127.0.0.1:{server.server_port}/")
    browser.close()
    server.shutdown()
