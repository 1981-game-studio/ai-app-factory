"""Sector equipment uses real input routing and the fixed simulation clock."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
                                args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 360, "height": 640})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_content((Path(__file__).resolve().parents[1] / "preview.html").read_text())
    page.wait_for_function("art.agents.naturalWidth>0")
    page.evaluate("""() => {
        function check(ok, why){if(!ok) throw Error((stage+1)+' '+why)}
        const tap=()=>press(400,43);
        const devices=['lure','lure','rush','lure','shield','rush','shield','rush','shield','shield'];
        check(new Set(sectorColors).size===10 && new Set(sectorNames).size===10,'distinct themes');
        for(let i=0;i<10;i++){
            load(i); draw(); tap();
            check(!deviceUsed && deviceTicks===0 && sectorDevice()===devices[i],'reset');
            start();
            const before=lureLeft;
            tap(); tap(); draw();
            check(deviceUsed && state==='RUNNING','input');
            if(devices[i]==='lure'){
                check(lureLeft===before+4,'single extension');
                continue;
            }
            press(644,60); tick();
            check(state==='PAUSED' && deviceTicks===80,'pause');
            press(360,710);
            if(devices[i]==='rush'){
                const human=a.find(v=>v.kind===0);
                human.next=human.cell+1;
                tick();
                check(Math.abs(human.p-human.s*dt*1.5)<1e-6,'speed');
            }else{
                const z=a.find(v=>v.kind===1);
                z.type=2; z.cell=z.next=asId(traps[0].center);
                ds[traps[0].door]=0;
                const initial=gateHP[0];
                events();
                check(gateHP[0]===initial,'shield');
                deviceTicks=1; tick();
                check(gateHP[0]===initial && deviceTicks===0,'last protected tick');
                events();
                check(gateHP[0]<initial,'pressure resumed');
            }
        }
        load(0);start();lureLeft=0;tap();check(!deviceUsed,'inactive lure');
        load(2);start();tap();
        for(let i=0;i<80;i++)tick();
        tap();check(deviceTicks===0 && deviceUsed,'expired');
    }""")
    for width, height in [(360, 640), (390, 844), (412, 915), (768, 1024)]:
        page.set_viewport_size({"width": width, "height": height})
        page.evaluate("load(9); start(); draw()")
        box = page.locator("canvas").bounding_box()
        assert box["x"] >= -0.1 and box["x"] + box["width"] <= width + 0.1
        assert box["y"] >= -0.1 and box["y"] + box["height"] <= height + 0.1
        page.mouse.click(box["x"] + 400 * box["width"] / 720,
                         box["y"] + 43 * box["height"] / 1280)
        assert page.evaluate("deviceUsed && deviceTicks > 0 && state === 'RUNNING'")
    assert not errors, errors
    browser.close()
    print("PASS ten sector identities, single activation, pause, expiration and reset")
