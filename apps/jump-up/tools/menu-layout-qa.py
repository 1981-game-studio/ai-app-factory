#!/usr/bin/env python3
"""Opt-in real Chromium layout checks for the packaged Jump Up assets.
Requires Python playwright and a Chromium executable; no production dependency.
Run in a checked-out repo. Screenshots and results are local only.
"""
import argparse
import functools
import http.server
import json
import os
from pathlib import Path
import shutil
import threading

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "app/src/main/assets"
CASES = [
    ("narrow-phone", 320, 480, 0),
    ("phone-banner", 390, 844, 146),
    ("fold-open-banner", 673, 841, 146),
    ("fold-split", 360, 555, 0),
    ("wide-short", 876, 555, 0),
]
PAGES = [
    ("shopBtn", "코인 상점"), ("collectionBtn", "하늘 발견 도감"),
    ("challengeBtn", "도전 과제"), ("recordBtn", "최고 기록"),
    ("settingsBtn", "설정"), ("helpBtn", "게임 방법"),
]

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def check(condition, message):
    if not condition:
        raise AssertionError(message)

def rect(page, selector):
    box = page.locator(selector).bounding_box()
    check(box is not None, f"Not rendered: {selector}")
    return box

def visible_bounds(page, selector, w, h):
    b = rect(page, selector)
    check(b["x"] >= -1 and b["y"] >= -1 and
          b["x"] + b["width"] <= w + 1 and
          b["y"] + b["height"] <= h + 1, f"Clipped: {selector} {b}")
    return b

def check_scene_input(page):
    # Chromium sends a separate pointerup for each contact.
    session = page.context.new_cdp_session(page)
    def touch(kind, *xs, y=410):
        points = [dict(x=x, y=y, id=i) for i, x in enumerate(xs)]
        session.send("Input.dispatchTouchEvent", {"type": "touch"+kind, "touchPoints": points})

    try:
        page.evaluate("start();gate.ready=0")
        touch("Start", 120, 240)
        touch("End")
        check(page.evaluate("g.impacts===1"), "Two contacts must count as one judgment")
        page.evaluate("start();gate.ready=0")
        touch("Start", 120)
        page.set_viewport_size({"width": 360, "height": 760})
        page.wait_for_function("W===360 && H===760")
        touch("End")
        touch("Start", 120)
        touch("Cancel")
        page.mouse.click(120, 410, button="right")
        button = rect(page, "#jump")
        jump_y = button["y"] + button["height"]/2
        for start_y, end_y in [(410, jump_y), (jump_y, 410)]:
            page.mouse.move(180, start_y)
            page.mouse.down()
            page.mouse.move(180, end_y)
            page.mouse.up()
        check(page.evaluate("g.impacts===0"), "Stale or secondary input judged")
        touch("Start", 120)
        touch("End")
        check(page.evaluate("g.impacts===1"), "Fresh touch after resize lost")
        page.evaluate("start();gate.ready=0")
        touch("Start", 120)
        page.evaluate("document.getElementById('pauseBtn').click();window.jumpUpBack();gate.ready=0")
        touch("End")
        check(page.evaluate("state==='play' && g.impacts===0"), "Pre-pause touch judged")
        page.keyboard.press("Space")
        check(page.evaluate("g.impacts===1"), "Space input lost")
        page.evaluate("start();gate.ready=0")
        page.locator("#jump").click()
        check(page.evaluate("g.impacts===1"), "Jump button must judge once")
        reset = "start();gate.ready=0;renderStartCue()"
        page.evaluate(reset)
        touch("Start", 180, y=jump_y)
        page.set_viewport_size({"width": 410, "height": 760})
        page.wait_for_function("W===410")
        touch("End")
        check(page.evaluate("g.impacts===0"), "Pre-resize button touch judged")
        # Prove the application rejected an actual click, even if the browser
        # itself suppressed the earlier touch click during resize.
        page.evaluate("""()=>{
            window.qaButtonClicks=0;
            document.getElementById('jump').addEventListener('click',()=>qaButtonClicks++);
        }""")
        page.mouse.move(180, jump_y)
        page.mouse.down()
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        page.mouse.up()
        check(page.evaluate("qaButtonClicks===1 && g.impacts===0"), "Expected a rejected click after blur")
        touch("Start", 180, y=jump_y)
        touch("End")
        page.wait_for_function("qaButtonClicks===2", timeout=750)
        check(page.evaluate("g.impacts===1"), "Fresh button touch must judge once")
        for key in ("Enter", "Space", None):
            page.evaluate(reset)
            page.locator("#jump").focus()
            if key:
                page.keyboard.press(key)
            else:
                page.evaluate("document.getElementById('jump').click()")
            check(page.evaluate("g.impacts===1"), f"Button activation failed: {key}")
    finally:
        session.detach()

def run_case(browser, base, name, width, total_height, footer, output):
    # Model the native reserved footer by reducing WebView height only.
    # This does not load Google ads or prove native banner layout.
    height = total_height - footer
    context = browser.new_context(viewport={"width": width, "height": height},
                                  device_scale_factor=1, reduced_motion="reduce")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda route: route.continue_() if
               route.request.url.startswith(base + "/") else route.abort())
    page.add_init_script("""
      localStorage.setItem('jump-up-v1', JSON.stringify({coins:249,sound:false,music:false,haptic:false}));
      window.qaScreens=[];
      window.JumpUpRewardAds={screen:n=>qaScreens.push(n),show:()=>{},cancel:()=>{},privacy:()=>{}};
    """)
    try:
        page.goto(base + "/index.html", wait_until="load")
        page.locator("#splash.hidden").wait_for(state="attached", timeout=20000)
        for button, title in PAGES:
            page.locator("#" + button).click()
            check(page.locator("#pageTitle").inner_text() == title, f"Wrong title: {title}")
            check(page.locator("#modal").is_hidden(), "Menu opened as modal")
            check(page.locator("#homeBackdrop").is_hidden(), "Home art visible behind page")
            check(page.evaluate("qaScreens.at(-1)") == "menuPage", "Wrong ad screen route")
            before = visible_bounds(page, "#pageBack", width, height)
            body = page.locator("#pageBody")
            check(body.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"), f"Horizontal overflow: {title}")
            if button == "shopBtn":
                page.locator("#tab-super").click()
                page.locator("#fx-pick-potburst").click()
                buy = page.locator("#fx-buy-potburst")
                check(buy.is_disabled(), "Insufficient balance allows purchase")
                check("2,951" in page.locator("#shopShort").inner_text(), "Incorrect price shortfall")
                check(page.locator("[id^='fx-buy-']").count() == 1, "Multiple buy controls")
                buy.scroll_into_view_if_needed()
                visible_bounds(page, "#fx-buy-potburst", width, height)
                check(page.evaluate("data.coins") == 249, "Preview changed balance")
                if output:
                    page.screenshot(path=str(output / (name + "-shop.png")))
                page.evaluate("data.coins=3200;effectShop('super','','potburst')")
                page.locator("#fx-buy-potburst").click()
                check(page.evaluate("data.coins===0&&data.cosmeticEquip.super==='potburst'"), "Purchase failed")
                page.locator("#fx-buy-potburst").click()
                check(page.evaluate("data.coins===0&&data.cosmeticEquip.super===''"), "Unequip charged coins")
            if button == "challengeBtn":
                page.locator("#lifetimeTab").click()
                check(page.locator(".challengeCard").count() > 0, "Lifetime tasks missing")
                page.locator("#dailyTab").click()
                check(page.locator(".challengeCard").count() >= 5, "Daily tasks missing")
            body.evaluate("(e)=>e.scrollTop=e.scrollHeight")
            after = visible_bounds(page, "#pageBack", width, height)
            check(abs(before["y"] - after["y"]) <= 1, "Back header scrolled")
            if output and button != "shopBtn":
                body.evaluate("(e)=>e.scrollTop=0")
                page.screenshot(path=str(output / (name + "-" + button + ".png")))
            if button == "helpBtn":
                check(page.evaluate("window.jumpUpBack()"), "Android Back not handled")
            else:
                page.locator("#pageBack").click()
            check(page.locator("#home").is_visible(), "Back did not restore home")
        page.locator("#skinBtn").click()
        check(page.evaluate("qaScreens.at(-1)") == "select", "Selection ad route missing")
        visible_bounds(page, "#selectClose", width, height)
        check(page.evaluate("window.jumpUpBack()"), "Selection Back not handled")
        if name == "fold-open-banner":
            check_scene_input(page)
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_function("([w,h])=>W===w && H===h", arg=[width,height])
        page.evaluate("start();gate.ready=0")
        check(page.evaluate("qaScreens.at(-1)") == "hud", "Gameplay ad route incorrect")
        visible_bounds(page, "#jump", width, height)
        page.locator("#pauseBtn").click()
        check(page.evaluate("qaScreens.at(-1)") == "modal", "Pause ad route incorrect")
        check(page.locator("#modal").is_visible(), "Pause overlay missing")
        if name == "fold-open-banner":
            page.set_viewport_size({"width": 740, "height": 360})
            page.wait_for_function("W===740 && H===360")
            check(page.evaluate("state==='modal' && playLayout.boardBase < H-24"),
                  "Paused board outside landscape canvas")
        page.evaluate("window.jumpUpBack()")
        if name == "fold-open-banner":
            page.evaluate("gate.ready=999;g.continued=true;refresh()")
            for w, h, minimum in [(720, 280, 24), (640, 320, 52), (740, 360, 80),
                                  (360, 555, 100), (width, height, 100)]:
                page.set_viewport_size({"width": w, "height": h})
                page.wait_for_function("([w,h])=>W===w && H===h", arg=[w,h])
                header = visible_bounds(page, "#hudHeader", w, h)
                jump = visible_bounds(page, "#jump", w, h)
                scale, safe, board = page.evaluate("[playLayout.scale,playLayout.hudSafe,playLayout.boardBase]")
                check(scale*104 >= minimum, f"Character too small at {w}x{h}")
                check(safe >= header["y"]+header["height"] and board+24 <= jump["y"],
                      f"Stale HUD or controls at {w}x{h}")
        check(page.evaluate("state==='play'"), "Pause resume failed")
        if name == "fold-open-banner":
            page.evaluate("g.done=true;g.last='miss';finish()")
            page.set_viewport_size({"width": 640, "height": 320})
            page.wait_for_function("W===640 && H===320")
            check(page.evaluate("state==='result' && playLayout.boardBase < H-24"),
                  "Result board outside landscape canvas")
        check(not errors, "Browser errors: " + "; ".join(errors))
        return {"case": name, "viewport": [width, height], "simulated_footer": footer, "pass": True}
    finally:
        context.close()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--chromium", default=os.environ.get("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome"))
    args = parser.parse_args()
    output = args.screenshots
    if output:
        output.mkdir(parents=True, exist_ok=True)
    check((ASSETS / "index.html").is_file(), "Packaged app assets not found")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0),
             functools.partial(QuietHandler, directory=str(ASSETS)))
    worker = threading.Thread(target=server.serve_forever, daemon=True)
    worker.start()
    base = f"http://127.0.0.1:{server.server_port}"
    results = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=args.chromium, headless=True)
            try:
                for case in CASES:
                    try:
                        result = run_case(browser, base, *case, output)
                    except Exception as e:
                        result = {"case": case[0], "pass": False, "error": str(e)}
                    results.append(result)
                    print(json.dumps(result, ensure_ascii=False), flush=True)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    if output:
        (output / "results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if all(x["pass"] for x in results) else 1

if __name__ == "__main__":
    raise SystemExit(main())
