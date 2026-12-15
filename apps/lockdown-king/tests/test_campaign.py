"""Campaign UI / mock storage regression (navigation restricted in sandbox)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
html=(root/'preview.html').read_text()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
        errors=[]
        def new_page(saved=None):
            page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.evaluate("""saved=>{let data=saved||{};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v),snapshot:()=>({...data})},configurable:true})}""",saved)
            page.set_content(html)
            page.wait_for_timeout(100)
            return page
        page=new_page()
        def reload_mock():
            global page
            saved=page.evaluate('localStorage.snapshot()');page.close();page=new_page(saved)
        def run(js): return page.evaluate(js)
        def click(x,y):
            r=page.locator('canvas').bounding_box();page.mouse.click(r['x']+x*r['width']/720,r['y']+y*r['height']/1280)
        def screen(): return run('prototypeTest.screen()')
        def win():
            return run('''()=>{let t=prototypeTest;t.start();for(let i=0;i<240;i++)t.tick();t.toggle(1);t.tick();t.toggle(0);t.toggle(2);for(let i=0;i<800&&t.screen()==='RUNNING';i++)t.tick();return t.get()}''')
        def shot(name):
            if os.environ.get('SHOT_DIR'): page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/name))
        assert screen()=='HOME'; shot('lockdown-v0.6-home.png')
        click(360,1020); assert screen()=='SELECT';click(500,300);assert screen()=='SELECT';shot('lockdown-v0.6-stages.png')
        click(175,300);assert screen()=='READY';click(245,1065);assert screen()=='RUNNING'
        run('for(let i=0;i<1400;i++)prototypeTest.tick()');assert screen()=='LOST';assert run('prototypeTest.progress().scores')=={}
        click(360,995);assert screen()=='HOME';click(360,910);assert screen()=='READY'
        assert win()['state']=='WON';assert run('Object.keys(prototypeTest.progress().scores).length')==1
        score=run('prototypeTest.progress().scores[0]');shot('lockdown-v0.6-result.png')
        # result does not auto-advance
        run('for(let i=0;i<500;i++)prototypeTest.tick()');assert screen()=='WON'
        click(360,712);assert screen()=='READY' and run('prototypeTest.get().stage')==1
        reload_mock();assert screen()=='HOME' and run('prototypeTest.progress().scores[0]')==score
        click(360,1020);click(170,465);assert screen()=='SELECT' # stage 3 locked
        click(500,300);assert screen()=='READY' and run('prototypeTest.get().stage')==1
        # replay and preserve best, abandon pause without clearing progress
        run('prototypeTest.load(0)');assert win()['state']=='WON';assert run('prototypeTest.progress().scores[0]')>=score
        click(360,995);click(360,910);click(245,1065);click(644,58);assert screen()=='PAUSED';click(360,895);assert screen()=='HOME'
        assert run('Object.keys(prototypeTest.progress().scores).length')==1
        for w,h in [(360,640),(390,844),(412,915),(540,720)]:
            page.set_viewport_size({'width':w,'height':h})
            assert run('''()=>{let r=document.querySelector('canvas').getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&document.documentElement.scrollHeight<=innerHeight}''')
        run("localStorage.setItem('lockdown-king.progress.v1','{bad')");reload_mock();assert screen()=='HOME' and run('prototypeTest.progress().scores')=={}
        run("localStorage.setItem('lockdown-king.progress.v1',JSON.stringify({scores:{0:30,2:50}}))");reload_mock();assert run('prototypeTest.progress().scores')=={'0':30}
        assert not errors,errors
        print('PASS: home, stage lock, loss does not unlock, victory unlocks next, stable result, mock save reload, replay best, abandon, 4 viewports, malformed and noncontiguous save, zero JS errors')
        browser.close()
finally: pass
