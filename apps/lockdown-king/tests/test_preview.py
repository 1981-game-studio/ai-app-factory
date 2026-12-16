"""Browser checks for the standalone prototype. Requires playwright + Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.set_content((Path(__file__).resolve().parents[1]/'preview.html').read_text())
    page.wait_for_timeout(100)
    assert page.evaluate('prototypeTest.get().state')=='HOME'
    page.evaluate('prototypeTest.press(360,910)')
    assert page.evaluate('prototypeTest.get().state')=='READY'
    r=page.locator('canvas').bounding_box()
    page.mouse.click(r['x']+245*r['width']/720,r['y']+1065*r['height']/1280)
    assert page.evaluate('prototypeTest.get().state')=='RUNNING'
    for n in range(3):
        result=page.evaluate('''n=>{let t=prototypeTest;t.load(n);t.start();for(let i=0;i<240;i++)t.tick();let trap=t.get();t.toggle(n===1?0:1);t.tick();t.toggle(n===1?1:0);t.toggle(2);if(n===2)t.toggle(4);for(let i=0;i<800&&t.get().state==='RUNNING';i++)t.tick();return {trap,end:t.get()}}''',n)
        assert result['trap']['isolated']==result['trap']['zombies'],result
        assert result['end']['state']=='WON' and result['end']['rescued']==result['end']['human'],result
        print(f"Stage {n+1}: PASS {result['end']}")
    # Two distinct maps, nearest reachable trap, special enemy types.
    for n in (5,6):
        result=page.evaluate("""n=>{let t=prototypeTest;t.load(n);t.start();for(let i=0;i<260;i++)t.tick();let trap=t.get();for(let j of (n===5?[1,4,0,2,3]:[0,1,2,3]))t.toggle(j);for(let i=0;i<900&&t.get().state==='RUNNING';i++){if(t.get().hp<40)t.support();t.tick()}return {trap,end:t.get()}}""",n)
        assert all(x>0 for x in result['trap']['trapCounts']) and sum(result['trap']['trapCounts'])==result['trap']['zombies'],result
        assert result['trap']['types'][1]>0 and (n==5 or result['trap']['types'][2]>0),result
        assert result['end']['state']=='WON' and result['end']['rescued']==result['end']['human'] and result['end']['infected']==0,result
        print(f"Stage {n+1}: PASS {result['end']}")
    result=page.evaluate("""()=>{let t=prototypeTest;t.load(6);t.start();for(let i=0;i<240;i++)t.tick();t.toggle(0);for(let i=0;i<25;i++)t.tick();let one=t.get();t.toggle(1);for(let i=0;i<50;i++)t.tick();let two=t.get();t.support();let repaired=t.get();for(let i=0;i<400&&t.get().state==='RUNNING';i++)t.tick();return {one,two,repaired,end:t.get()}}""")
    assert result['one']['gateHP'][0]<100 and result['one']['gateHP'][1]==100,result
    assert result['two']['gateHP'][0]<result['two']['gateHP'][1]<100,result
    assert result['repaired']['gateHP'][0]==100 and result['repaired']['gateHP'][1]==result['two']['gateHP'][1] and result['repaired']['repairs']==1,result
    assert result['end']['state']=='LOST' and result['end']['broken'],result
    print('PASS: independent gate HP, lowest-HP repair, irreversible breach')
    result=page.evaluate("""()=>{let t=prototypeTest;t.load(5);t.start();for(let i=0;i<240;i++)t.tick();t.toggle(1);t.toggle(0);t.toggle(2);t.toggle(3);for(let i=0;i<400&&t.get().state==='RUNNING';i++)t.tick();return t.get()}""")
    assert result['doors'][4]==1 and result['state']!='WON',result
    print('PASS: second gate must be sealed')
    # New stages: separate spawn locations, outage, gate pressure and support.
    for n in (3,4):
        result=page.evaluate("""n=>{let t=prototypeTest;t.load(n);t.start();let initial=t.get();for(let i=0;i<120;i++)t.tick();let outage=t.get();t.toggle(0);let blocked=t.get();t.press(578,1074);let restored=t.get();for(let i=0;i<150;i++)t.tick();let trap=t.get();t.toggle(1);t.toggle(0);t.toggle(4);for(let i=0;i<500&&t.get().state==='RUNNING';i++){if(t.get().hp<40)t.press(578,1074);t.tick()}return {initial,outage,blocked,restored,trap,end:t.get()}}""",n)
        assert result['initial']['activeZombies']==72 and result['outage']['activeZombies']==100,result
        assert result['outage']['powerLeft']>0 and result['blocked']['doors']==result['outage']['doors'],result
        assert result['restored']['powerLeft']==0 and result['trap']['isolated']==100,result
        assert result['end']['state']=='WON' and result['end']['rescued']==20 and result['end']['activeZombies']==100,result
        if n==4: assert result['end']['repairs']<2 and result['end']['hp']>0,result
        print(f"Stage {n+1}: PASS {result['end']}")
    result=page.evaluate("""()=>{let t=prototypeTest;t.load(4);t.start();for(let i=0;i<270;i++)t.tick();let auto=t.get();t.toggle(1);for(let i=0;i<120;i++)t.tick();let failed=t.get();t.support();let stable=t.get();t.load(4);return {auto,failed,stable,reset:t.get()}}""")
    assert result['auto']['powerLeft']==0 and result['auto']['activeZombies']==100,result
    assert result['failed']['state']=='LOST' and result['failed']['broken'] and result['failed']['hp']==0 and result['failed']['doors'][1]==1,result
    assert result['stable']==result['failed'] and result['reset']['hp']==100 and result['reset']['activeZombies']==72 and result['reset']['repairs']==2,result
    print('PASS: automatic power restoration, no repeated wave, irreversible breach, reset')
    result=page.evaluate("""()=>{let t=prototypeTest;t.load(4);t.start();for(let i=0;i<110;i++)t.tick();t.pause();let before=t.get();for(let i=0;i<100;i++)t.tick();return {before,after:t.get()}}""")
    assert result['before']==result['after'],result
    print('PASS: pause freezes outage timer and event state')
    # Evacuation alone must not win with the trap door still open.
    result=page.evaluate("""()=>{let t=prototypeTest;t.load(0);t.start();for(let i=0;i<240;i++)t.tick();t.toggle(0);t.toggle(2);for(let i=0;i<150;i++)t.tick();return t.get()}""")
    assert result['rescued']==result['human'] and result['state']=='RUNNING',result
    print('PASS: evacuation alone cannot win without sealing the trap')
    # v0.4: three new layouts and combined events.
    for n in range(7,10):
        result=page.evaluate("""n=>{let t=prototypeTest;t.load(n);t.start();for(let i=0;i<260;i++){t.tick();if(t.get().powerLeft>0)t.support()}let trap=t.get();for(let j of (n===7?[1,4,0,2,3]:[0,1,2,3]))t.toggle(j);for(let i=0;i<1000&&t.get().state==='RUNNING';i++){if(t.get().hp<40||t.get().powerLeft>0)t.support();t.tick()}return {trap,end:t.get()}}""",n)
        assert result['trap']['isolated']==result['trap']['zombies'] and all(x>0 for x in result['trap']['trapCounts']),result
        assert result['end']['state']=='WON' and result['end']['rescued']==result['end']['human'] and result['end']['infected']==0,result
        assert 0<result['trap']['visualSpread']<=.28,result
        print(f"Stage {n+1}: PASS {result['end']}")
    result=page.evaluate("""()=>{let t=prototypeTest;t.load(9);t.start();for(let i=0;i<161;i++)t.tick();let warn=t.get();for(let i=0;i<40;i++)t.tick();let outage=t.get();t.support();t.toggle(0);let pre=t.get();t.tick();let mid=t.get();for(let i=0;i<20;i++)t.tick();return {warn,outage,pre,mid,end:t.get()}}""")
    assert '정전 임박' in result['warn']['alertText'],result
    assert result['outage']['powerLeft']>0 and '정전 발생' in result['outage']['alertText'],result
    assert result['pre']['doorAnim'][0]==0 and 0<result['mid']['doorAnim'][0]<1 and result['end']['doorAnim'][0]==1,result
    print('PASS: advance warning, blackout banner, gate interpolation, bounded crowd offsets')
    for w,h in [(360,640),(390,844),(412,915),(540,720)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate('''()=>{let r=document.querySelector('canvas').getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&document.documentElement.scrollHeight<=innerHeight}'''),(w,h)
    page.set_viewport_size({'width':390,'height':844})
    print('PASS: canvas fits four portrait viewport sizes')
    # Congestion changes simulation, not just appearance; all characters remain accounted for.
    result=page.evaluate("""()=>{let t=prototypeTest;t.load(9);t.start();let samples=[];for(let i=0;i<260;i++){t.tick();if(t.get().powerLeft>0)t.support();samples.push(t.get().waiting)}let end=t.get();t.load(9);return {samples,end,reset:t.get()}}""")
    assert max(result['samples'])>0 and result['end']['waiting']==0 and result['end']['isolated']==160,result
    assert result['reset']['peakWaiting']==0 and result['reset']['waiting']==0,result
    print('PASS: actual movement waiting, queue clears, congestion reset; peak waiting =',max(result['samples']))
    # No time advance while paused, failure when time runs out, stable results.
    page.evaluate('prototypeTest.load(0);prototypeTest.start();prototypeTest.press(644,58)')
    before=page.evaluate('prototypeTest.get().remaining')
    page.evaluate('for(let i=0;i<30;i++)prototypeTest.tick()')
    assert page.evaluate('prototypeTest.get().remaining')==before
    page.evaluate('prototypeTest.press(360,712);for(let i=0;i<1400;i++)prototypeTest.tick()')
    assert page.evaluate('prototypeTest.get().state')=='LOST'
    page.evaluate('prototypeTest.load(9);prototypeTest.start();for(let i=0;i<202;i++)prototypeTest.tick()')
    page.wait_for_timeout(100)
    if os.environ.get('SCREENSHOT'): page.screenshot(path=os.environ['SCREENSHOT'])
    assert not errors,errors
    print('PASS: start, ten solvable stages, pause, timeout, no page errors')
    browser.close()
