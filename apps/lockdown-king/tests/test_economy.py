"""Economy / v0.6 migration, mock storage, actual canvas clicks."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1]
key='lockdown-king.progress.v1'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    errors=[]
    def page_for(saved=None):
        page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate('''saved=>{let data=saved||{};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v),snapshot:()=>({...data})},configurable:true})}''',saved)
        page.set_content((root/'preview.html').read_text());page.wait_for_timeout(100);return page
    page=page_for()
    def run(js):return page.evaluate(js)
    def click(x,y):
        r=page.locator('canvas').bounding_box();page.mouse.click(r['x']+x*r['width']/720,r['y']+y*r['height']/1280)
    def progress():return run('prototypeTest.progress()')
    def win():return run('''()=>{let t=prototypeTest;t.load(0);t.start();for(let i=0;i<240;i++)t.tick();t.toggle(1);t.tick();t.toggle(0);t.toggle(2);for(let i=0;i<800&&t.screen()==='RUNNING';i++)t.tick();return t.get()}''')
    def shot(name):
        if os.environ.get('SHOT_DIR'):page.wait_for_timeout(80);page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/name))
    click(360,1120);assert run('prototypeTest.screen()')=='SHOP';click(360,500);assert progress()['coins']==0 and progress()['upgrades']['gate']==0
    click(360,1150);assert win()['state']=='WON';assert progress()['coins']==100;shot('lockdown-v0.7-result.png')
    run('for(let i=0;i<500;i++)prototypeTest.tick()');assert progress()['coins']==100
    click(360,995);click(360,1120);shot('lockdown-v0.7-shop.png');click(360,500);assert progress()['coins']==0 and progress()['upgrades']['gate']==1;click(360,500);assert progress()['upgrades']['gate']==1
    click(360,1150);run('prototypeTest.load(4)');assert run('prototypeTest.get().hp')==125
    # Existing stage 5 pressure / repair must restore upgraded maximum.
    result=run('''()=>{let t=prototypeTest;t.start();for(let i=0;i<270;i++){t.tick();if(t.get().powerLeft>0)t.support()}t.toggle(1);for(let i=0;i<30;i++)t.tick();let before=t.get();t.support();return {before,after:t.get()}}''');assert result['before']['hp']<125 and result['after']['hp']==125,result
    assert win()['state']=='WON' and progress()['coins']==20;run('prototypeTest.load(0);prototypeTest.start();for(let i=0;i<1400;i++)prototypeTest.tick()');assert run('prototypeTest.screen()')=='LOST' and progress()['coins']==20
    saved=run('localStorage.snapshot()');page.close();page=page_for(saved);assert progress()['coins']==20 and progress()['upgrades']['gate']==1
    print('PASS: first clear +100, replay +20, no loss or duplicate reward, insufficient funds, upgraded repair, mock reload')
    page.close();page=page_for({key:json.dumps({'scores':{'0':30,'1':40,'2':55}})});assert progress()['coins']==360;click(360,1120);click(360,850);assert progress()['coins']==260 and progress()['upgrades']['lure']==1;click(360,1150);assert run('()=>{prototypeTest.load(0);prototypeTest.start();return prototypeTest.get().lureLeft}')==16
    saved=run('localStorage.snapshot()');page.close();page=page_for(saved);assert progress()['coins']==260 and progress()['upgrades']['lure']==1;print('PASS: v0.6 migration once, lure duration 16s, reload preserves spent balance')
    page.close();page=page_for({key:json.dumps({'version':2,'scores':{},'coins':1000,'upgrades':{'gate':0,'lure':0,'power':0}})});click(360,1120)
    for _ in range(4):click(360,500)
    assert progress()['upgrades']['gate']==3 and progress()['coins']==460
    shot('lockdown-v0.7-upgraded.png')
    for w,h in [(360,640),(390,844),(412,915),(540,720)]:
        page.set_viewport_size({'width':w,'height':h});assert run('''()=>{let r=document.querySelector('canvas').getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&document.documentElement.scrollHeight<=innerHeight}''')
    page.close();page=page_for({key:json.dumps({'version':2,'scores':{},'coins':-1,'upgrades':{'gate':8,'lure':'1'}})});assert progress()['coins']==0 and progress()['upgrades']=={'gate':0,'lure':0,'power':0};assert not errors,errors
    print('PASS: level cap, cost 100/180/260, invalid data, four shop viewports, zero JS errors');browser.close()
