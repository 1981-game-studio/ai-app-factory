"""Daily UTC rotation and endless run isolation, actual browser input and simulation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json
root=Path(__file__).resolve().parents[1]; KEY='lockdown-king.progress.v1'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']); errors=[]
    def page_for(saved=None):
        page=browser.new_page(viewport={'width':390,'height':844});page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate('''saved=>{let data=saved||{};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v),snapshot:()=>({...data})},configurable:true});window.day=20700;Date.now=()=>window.day*86400000}''',saved)
        page.set_content((root/'preview.html').read_text());page.wait_for_timeout(60);return page
    page=page_for({KEY:json.dumps({'version':3,'scores':{},'coins':80,'upgrades':{}})})
    def run(js):return page.evaluate(js)
    def click(x,y):
        r=page.locator('canvas').bounding_box();page.mouse.click(r['x']+x*r['width']/720,r['y']+y*r['height']/1280)
    def shot(name):
        if os.environ.get('SHOT_DIR'):page.wait_for_timeout(100);page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/name))
    def finish():
        result=run('''()=>{const t=prototypeTest;const n=t.get().stage;t.start();for(let i=0;i<(n>=3?270:240);i++){t.tick();if(t.get().powerLeft>0)t.support()}const gates=n===0?[1,0,2]:n===1?[0,1,2]:n===2?[1,0,2,4]:n<5?[1,0,4]:[5,7].includes(n)?[1,4,0,2,3]:[0,1,2,3];for(let j of gates)t.toggle(j);for(let i=0;i<1000&&t.screen()==='RUNNING';i++){if(t.get().hp<40||t.get().powerLeft>0)t.support();t.tick()}return t.get()}''')
        assert result['state']=='WON' and result['rescued']==result['human'],result;return result
    def progress():return run('prototypeTest.progress()')
    click(360,692);assert run('prototypeTest.screen()')=='MODES';shot('lockdown-v0.9-modes.png');click(360,500);assert run('prototypeTest.mode().gameMode')=='daily';assert run('prototypeTest.get().stage')==0
    run('window.day=20701');assert finish()['lastReward']==150;assert progress()['dailyClaim']==20700 and progress()['coins']==230 and progress()['scores']=={};shot('lockdown-v0.9-daily.png')
    click(360,711);assert run('prototypeTest.get().stage')==0;assert finish()['lastReward']==0;assert progress()['coins']==230
    click(360,895);click(360,500);assert run('prototypeTest.get().stage')==1;assert finish()['lastReward']==150;assert progress()['dailyClaim']==20701 and progress()['coins']==380
    assert not run('prototypeTest.claimMission()');saved=run('localStorage.snapshot()');page.close();page=page_for(saved)
    run('prototypeTest.beginDaily()');assert finish()['lastReward']==0 and progress()['coins']==380
    click(360,895);click(360,888);assert run('prototypeTest.mode().endlessRound')==1
    for i in range(10):
        assert run('prototypeTest.mode().endlessRound')==i+1 and run('prototypeTest.get().stage')==i
        assert finish()['lastReward']==0;assert progress()['endlessBest']==i+1 and progress()['coins']==380 and progress()['scores']=={}
        click(360,711)
    assert run('prototypeTest.get().stage')==0 and run('prototypeTest.mode().endlessRound')==11
    run('prototypeTest.start();for(let i=0;i<4000&&prototypeTest.screen()==="RUNNING";i++)prototypeTest.tick()');assert run('prototypeTest.screen()')=='LOST';shot('lockdown-v0.9-endless.png');assert progress()['endlessBest']==10
    click(360,711);assert run('prototypeTest.mode().endlessRound')==1;finish();click(360,711);run('prototypeTest.start();prototypeTest.pause()');click(360,800);assert run('prototypeTest.mode().endlessRound')==1
    assert progress()['endlessBest']==10 and progress()['coins']==380 and progress()['scores']=={}
    saved=run('localStorage.snapshot()');page.close();page=page_for(saved);assert progress()['endlessBest']==10 and progress()['dailyClaim']==20701
    click(360,692)
    for w,h in [(360,640),(390,844),(412,915),(540,720)]:
        page.set_viewport_size({'width':w,'height':h});assert run('''()=>{let r=document.querySelector('canvas').getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&document.documentElement.scrollHeight<=innerHeight}''')
    assert not errors,errors;print('PASS: UTC rotation, midnight pinning, 150 C once per day, next day reward, clock rollback block, mocked save reload, campaign isolation')
    print('PASS: 10 consecutive rounds and wrap to round 11, failure/reset, restart resets streak, saved best, four viewports, no JS errors');browser.close()
