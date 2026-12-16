"""Restart Chromium with a real, disposable localStorage profile."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

PREVIEW = (Path(__file__).resolve().parents[1] / "preview.html").read_text(encoding="utf-8")
WIN = """() => {
    const t = prototypeTest;
    t.load(0);
    t.start();
    for (let i = 0; i < 240; i++) t.tick();
    t.toggle(1);
    t.tick();
    t.toggle(0);
    t.toggle(2);
    for (let i = 0; i < 800 && t.screen() === 'RUNNING'; i++) t.tick();
    return t.screen();
}"""


def verify(page, phase):
    run = page.evaluate
    assert run("prototypeTest.screen()") == "HOME"
    if phase == "write":
        assert run("prototypeTest.progress().coins") == 0
        assert run(WIN) == "WON"
        assert run("prototypeTest.claimMission()")
        run("""() => {
            const tap = prototypeTest.press;
            tap(360,995); tap(360,1120); tap(360,500); tap(360,1150);
            tap(590,135); tap(560,305); tap(135,790);
        }""")
        assert run("prototypeTest.screen()") == "SETTINGS"
        progress = run("prototypeTest.progress()")
        assert progress["coins"] == 50 and progress["upgrades"]["gate"] == 1
        assert progress["claimed"]["0"] and progress["stars"]["0"] == 3
        return progress

    if phase == "read":
        settings = run("prototypeTest.settings()")
        assert not settings["music"] and settings["volume"] == 50
        assert run(WIN) == "WON"
        assert not run("prototypeTest.claimMission()")
        assert run("prototypeTest.progress().coins") == 70
        run("localStorage.setItem('lockdown-king.settings.v1', 'null')")
    else:
        settings = run("prototypeTest.settings()")
        assert settings["music"] and settings["volume"] == 60
    return run("prototypeTest.progress()")


with TemporaryDirectory(prefix="lk-browser-") as profile, sync_playwright() as playwright:
    expected = None
    for phase in ("write", "read", "defaults"):
        context = playwright.chromium.launch_persistent_context(
            profile, executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"),
            args=["--no-sandbox"],
        )
        try:
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            url = "http://127.0.0.1/lockdown-king/preview.html"
            page.route(url, lambda route: route.fulfill(content_type="text/html", body=PREVIEW))
            page.goto(url)
            if expected is not None:
                assert page.evaluate("prototypeTest.progress()") == expected
            expected = verify(page, phase)
            assert not errors, errors
            print("PASS Chromium restart", phase)
        finally:
            context.close()
