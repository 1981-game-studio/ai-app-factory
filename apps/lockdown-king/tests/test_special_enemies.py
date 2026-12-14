from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import os
root=Path(__file__).resolve().parents[1]
assert Image.open(root/'assets/art/agents-directional.png').size==(1536,512)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']); page=b.new_page(viewport={'width':390,'height':844}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((root/'preview.html').read_text())
 for n in (3,4):
  got=page.evaluate('''n=>{let t=prototypeTest;t.load(n);t.start();for(let i=0;i<41;i++)t.tick();let warning=t.get();t.pause();for(let i=0;i<100;i++)t.tick();let paused=t.get();state='RUNNING';for(let i=0;i<40;i++)t.tick();let wave=t.get();for(let i=0;i<190;i++){t.tick();if(t.get().powerLeft>0)t.support()}let later=t.get();t.load(n);return {warning,paused,wave,later,reset:t.get()}}''',n)
  assert got['warning']['ventWarned'] and not got['warning']['waveDone'] and got['warning']['activeZombies']==72,got
  assert got['paused']['activeZombies']==72 and got['paused']['remaining']==got['warning']['remaining'],got
  assert got['wave']['types'][3]==28 and got['wave']['activeZombies']==100,got
  assert got['later']['types'][3]==28 and got['later']['activeZombies']==100,got
  assert not got['reset']['ventWarned'] and got['reset']['types'][3]==0,got
 print('PASS: vent warning, pause, 28 crawler spawn exactly once, reset (stages 4/5)')
 got=page.evaluate('''()=>{let t=prototypeTest;t.load(9);t.start();for(let i=0;i<260;i++){t.tick();if(t.get().powerLeft>0)t.support()}let initial=t.get();t.toggle(0);t.toggle(1);for(let i=0;i<30;i++)t.tick();let pre=t.get();t.tick();let after=t.get();return {initial,pre,after}}''')
 assert got['initial']['types'][4]==12 and got['initial']['isolated']==160,got
 assert all(abs(x-y-.5)<1e-6 for x,y in zip(got['pre']['gateHP'],got['after']['gateHP'])),got
 print('PASS: 12 giants, unchanged enemy total, +25% gate pressure (0.5 HP per tick vs 0.4)')
 page.evaluate('prototypeTest.load(3);prototypeTest.start();for(let i=0;i<41;i++)prototypeTest.tick()');page.wait_for_timeout(100)
 if os.environ.get('SHOT_DIR'): page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/'lockdown-v0.11-vent.png'))
 page.evaluate('prototypeTest.load(9);prototypeTest.start();for(let i=0;i<120;i++)prototypeTest.tick()');page.wait_for_timeout(100)
 if os.environ.get('SHOT_DIR'): page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/'lockdown-v0.11-giant.png'))
 assert not errors,errors
 print('PASS: 48 sprite frames atlas, no JS runtime errors')
 b.close()
