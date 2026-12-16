from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
root=Path(__file__).resolve().parents[1]; key='lockdown-king.settings.v1'; progress='lockdown-king.progress.v1'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); errors=[]
    def open_page(saved):
        page=browser.new_page(viewport={'width':390,'height':844});page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate('''saved=>{let data=saved;Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v),snapshot:()=>({...data})},configurable:true});window.vibrations=[];Object.defineProperty(navigator,'vibrate',{value:n=>window.vibrations.push(n),configurable:true})}''',saved)
        page.set_content((root/'preview.html').read_text());page.wait_for_timeout(100);return page
    initial={progress:json.dumps({'version':3,'scores':{'0':32},'coins':200,'upgrades':{'gate':1}})}
    page=open_page(initial)
    def ev(js):return page.evaluate(js)
    def click(x,y):
        r=page.locator('canvas').bounding_box();page.mouse.click(r['x']+x*r['width']/720,r['y']+y*r['height']/1280)
    click(590,135);assert ev('prototypeTest.screen()')=='SETTINGS'
    click(560,305);click(560,450);click(560,595);click(135,790)
    assert ev('prototypeTest.settings()')=={'sound':False,'music':False,'haptic':False,'volume':50,'settingsOK':True}
    assert ev('bgm.paused') and ev('localStorage.snapshot()')[progress]==initial[progress]
    for _ in range(8):click(135,790)
    assert ev('prototypeTest.settings().volume')==0
    for _ in range(12):click(580,790)
    assert ev('prototypeTest.settings().volume')==100
    saved=ev('localStorage.snapshot()');page.close();page=open_page(saved);click(590,135)
    assert ev('prototypeTest.settings().volume')==100 and not ev('prototypeTest.settings().sound')
    assert ev('prototypeTest.progress().coins')==200
    click(360,940);assert ev('prototypeTest.settings().volume')==60 and ev('prototypeTest.settings().sound')
    page.wait_for_timeout(200);assert ev('bgm.loop') and not ev('bgm.paused')
    if os.environ.get('SHOT_DIR'):page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/'lockdown-v0.12-settings.png'))
    click(360,1155);assert ev('prototypeTest.screen()')=='HOME'
    click(360,910);click(245,1065);click(644,60);assert ev('prototypeTest.screen()')=='PAUSED'
    before=ev('prototypeTest.get().remaining');click(360,990);assert ev('prototypeTest.screen()')=='SETTINGS';page.wait_for_timeout(250)
    assert ev('prototypeTest.get().remaining')==before and ev('bgm.paused')
    click(360,1155);assert ev('prototypeTest.screen()')=='PAUSED';click(360,710);assert ev('prototypeTest.screen()')=='RUNNING'
    click(548,60);assert not ev('prototypeTest.settings().sound') and ev('prototypeTest.settings().haptic')
    ev("alert('test','test-haptic')");assert ev('window.vibrations.length')==1
    click(644,60);click(360,990);click(560,595);ev("alert('test2','test-haptic2')");assert ev('window.vibrations.length')==1
    for w,h in [(360,640),(390,844),(412,915),(540,720)]:
        page.set_viewport_size({'width':w,'height':h});assert ev('''(()=>{let r=document.querySelector('canvas').getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&document.documentElement.scrollHeight<=innerHeight})()''')
    page.close();page=open_page({key:'{"sound":"bad","music":null,"haptic":1,"volume":999}'})
    assert ev('prototypeTest.settings()')=={'sound':True,'music':True,'haptic':True,'volume':60,'settingsOK':True}
    assert not errors,errors
    print('PASS: settings buttons, independent toggles, bounded volume, BGM play/pause, defaults, mocked reload, malformed data, campaign preservation, pause return, haptic separation, four viewports; no JS errors')
    browser.close()
