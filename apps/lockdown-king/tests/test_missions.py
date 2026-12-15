"""v0.8: rating, one-time optional bonus, emergency and generator, migration."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
root=Path(__file__).resolve().parents[1]; key='lockdown-king.progress.v1'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);errors=[]
    def page_for(saved=None):
        page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1);page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate('''saved=>{let data=saved||{};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v),snapshot:()=>({...data})},configurable:true})}''',saved)
        page.set_content((root/'preview.html').read_text());page.wait_for_timeout(100);return page
    page=page_for()
    def run(js):return page.evaluate(js)
    def click(x,y):
        r=page.locator('canvas').bounding_box();page.mouse.click(r['x']+x*r['width']/720,r['y']+y*r['height']/1280)
    def progress():return run('prototypeTest.progress()')
    def win(emergency=False):return page.evaluate('''e=>{let t=prototypeTest;t.load(0);t.start();for(let i=0;i<240;i++)t.tick();if(e)t.emergency();else t.toggle(1);t.tick();t.toggle(0);t.toggle(2);for(let i=0;i<800&&t.screen()==='RUNNING';i++)t.tick();return t.get()}''',emergency)
    def shot(name):
        if os.environ.get('SHOT_DIR'):page.wait_for_timeout(80);page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/name))
    a=win(True);assert a['state']=='WON' and a['resultStars']==3 and not a['resultMission'],a
    assert not run('prototypeTest.claimMission()') and progress()['coins']==100
    a=win();assert a['state']=='WON' and a['resultMission'] and progress()['stars']['0']==3,a;shot('lockdown-v0.8-result.png')
    click(360,1125);assert progress()['coins']==170 and progress()['claimed']['0'];click(360,1125);assert progress()['coins']==170
    saved=run('localStorage.snapshot()');page.close();page=page_for(saved);assert progress()['claimed']['0'] and progress()['coins']==170
    assert win()['state']=='WON';assert not run('prototypeTest.claimMission()') and progress()['coins']==190
    click(360,895);shot('lockdown-v0.8-stages.png');click(360,1150);click(360,1120);click(360,1050);assert progress()['upgrades']['power']==1 and progress()['coins']==90;shot('lockdown-v0.8-shop.png')
    a=run('''()=>{let t=prototypeTest;t.load(3);t.start();for(let i=0;i<120;i++)t.tick();let before=t.get();let blocked=t.emergency();t.support();let after=t.get();return {before,blocked,after}}''');assert abs(a['before']['powerLeft']-2.5)<.06 and not a['blocked'] and a['after']['manualPower']==1,a
    a=run('''()=>{let t=prototypeTest;t.load(6);t.start();for(let i=0;i<260;i++)t.tick();let first=t.emergency();let second=t.emergency();let after=t.get();t.load(6);return {first,second,after,reset:t.get()}}''');assert a['first'] and not a['second'] and a['after']['doors'][:2]==[2,2] and a['reset']['emergencyUsed']==0,a
    print('PASS: three stars, mission failure, one-time 50 C claim, reload and replay, generator remaining 2.5 s, outage block, dual trap close, reset')
    page.close();page=page_for({key:json.dumps({'version':2,'scores':{'0':30},'coins':123,'upgrades':{'gate':1,'lure':2}})});d=progress();assert d['version']==3 and d['coins']==123 and d['stars']=={'0':1} and d['missions']=={} and d['upgrades']=={'gate':1,'lure':2,'power':0},d
    # Malformed and forged orphan completion records are discarded.
    page.close();page=page_for({key:json.dumps({'version':3,'scores':{'0':30},'stars':{'0':9,'1':3},'missions':{'0':False,'1':True},'claimed':{'0':True,'1':True},'coins':1000,'upgrades':{}})});d=progress();assert d['stars']=={'0':1} and d['missions']=={} and d['claimed']=={},d
    click(360,1120)
    for _ in range(4):click(360,1050)
    assert progress()['upgrades']['power']==3 and progress()['coins']==460
    for w,h in [(360,640),(390,844),(412,915),(540,720)]:
        page.set_viewport_size({'width':w,'height':h});assert run('''()=>{let r=document.querySelector('canvas').getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&document.documentElement.scrollHeight<=innerHeight}''')
    assert not errors,errors;print('PASS: v2 migration, malformed/orphan data, power max level, four viewports, no JS errors');browser.close()
