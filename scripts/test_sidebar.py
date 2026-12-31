"""Docs sidebar persistence checks.

    pip install playwright && playwright install chromium
    python scripts/test_sidebar.py
"""
import functools
import http.server
import json
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def top(page):
    return page.eval_on_selector("#side", "s => s.scrollTop")


def stored(page):
    return json.loads(page.evaluate("sessionStorage.getItem('serumui.nav')"))


def scroll_to(page, y):
    page.eval_on_selector("#side", "(s, y) => { s.scrollTop = y }", y)
    page.wait_for_timeout(100)


def set_filter(page, text):
    # Not page.fill(): that scrolls up to the box first, which is a real scroll worth saving.
    page.eval_on_selector("#sideFilter", "(i, v) => { i.value = v; i.dispatchEvent(new Event('input')) }", text)
    page.wait_for_timeout(100)


def test_filtering_keeps_saved_position(page, url):
    page.goto(url + "#/components/button")
    scroll_to(page, 800)
    # "a" leaves a long list, "toast" a very short one; both used to overwrite the position.
    for text in ("a", "toast"):
        set_filter(page, text)
        assert stored(page) == {"top": 800, "filter": text}, stored(page)
    set_filter(page, "")
    # Clearing the filter must restore the original unfiltered position (800), not merely
    # keep stored and shown equal to each other (a reset-to-0 regression would pass that).
    page.wait_for_timeout(120)
    shown = top(page)
    assert shown == 800, shown
    assert stored(page) == {"top": 800, "filter": ""}, (shown, stored(page))
    page.eval_on_selector('.nav-item[data-h="#/components/toast"] >> nth=-1', "b => b.click()")
    page.wait_for_timeout(100)
    assert top(page) == 800, (800, top(page))


def test_reload_while_filtered(page, url):
    page.goto(url + "#/components/button")
    scroll_to(page, 800)
    set_filter(page, "a")
    page.reload()
    page.wait_for_timeout(100)
    assert top(page) == 0 and stored(page) == {"top": 800, "filter": "a"}, (top(page), stored(page))
    set_filter(page, "")
    page.wait_for_timeout(120)
    assert top(page) == 800, top(page)
    assert stored(page) == {"top": 800, "filter": ""}, (top(page), stored(page))


def test_junk_storage_does_not_stop_init(page, url):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url + "#/components/button")
    for junk in ("{oops", "null", "7", '{"top":"x","filter":5}'):
        page.evaluate("v => sessionStorage.setItem('serumui.nav', v)", junk)
        page.reload()
        assert page.locator(".nav-item.on").count() > 0, (junk, errors)
        assert page.input_value("#sideFilter") == "", junk
        assert not errors, (junk, errors)


if __name__ == "__main__":
    handler = functools.partial(Quiet, directory=str(Path(__file__).resolve().parents[1]))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/site/index.html"
    failed = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, test in list(globals().items()):
            if not name.startswith("test_"):
                continue
            context = browser.new_context(viewport={"width": 1440, "height": 800})
            try:
                test(context.new_page(), url)
                print("PASS", name)
            except Exception as e:
                failed += 1
                print("FAIL", name, str(e).splitlines()[0][:300])
            context.close()
        browser.close()
    server.shutdown()
    raise SystemExit(1 if failed else 0)
