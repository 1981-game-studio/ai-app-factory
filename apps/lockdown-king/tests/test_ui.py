from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]; html=(root/'preview.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for w,h in [(360,640),(390,844),(412,915),(768,1024)]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html);page.wait_for_function('art.hero.complete && art.agents.complete')
  def snap(state):
   page.wait_for_timeout(60)
   assert page.evaluate('prototypeTest.screen()')==state
   assert page.evaluate('''()=>{let r=document.querySelector('canvas').getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1&&document.documentElement.scrollHeight<=innerHeight}''')
   if w==390 and os.environ.get('UI_SCREENSHOTS'): page.locator('canvas').screenshot(path=str(Path(os.environ['UI_SCREENSHOTS'])/f'lockdown-ui-{state.lower()}.png'))
  def tap(x,y):
   r=page.locator('canvas').bounding_box();page.mouse.click(r['x']+x*r['width']/720,r['y']+y*r['height']/1280)
  snap('HOME');tap(360,1025);snap('SELECT');tap(360,1150);tap(360,1120);snap('SHOP');tap(360,1150);tap(595,135);snap('SETTINGS');tap(560,310);tap(360,1150);snap('HOME');tap(360,695);snap('MODES');tap(360,1150);tap(360,910);snap('READY');tap(245,1065);snap('RUNNING');tap(644,60);snap('PAUSED');tap(360,710);snap('RUNNING')
  page.evaluate('''()=>{let t=prototypeTest;t.load(0);t.start();for(let i=0;i<240;i++)t.tick();t.toggle(1);t.toggle(0);t.toggle(2);for(let i=0;i<800&&t.screen()==='RUNNING';i++)t.tick()}''');snap('WON');tap(360,900);snap('SELECT');assert not errors,errors;page.close();print(f'PASS {w}x{h}: home, select, shop, settings, modes, ready, running, pause, result; touch routing and viewport bounds')
 # Sample the result effect separately from the animated game background.
 page=b.new_page()
 page.set_content(html)
 assert page.evaluate("""() => {
   function visible(result, breach, color) {
     load(0);
     state=result;
     broken=breach;
     burst(exit,color);
     const now=bursts[0].start;
     ctx.clearRect(0,0,720,1280);
     drawBursts(now);
     const pixels=ctx.getImageData(55,535,90,90).data;
     drawBursts(now+551);
     return bursts.length===0 && pixels.some(value=>value!==0);
   }
   return [visible('LOST',false,C.green), visible('WON',false,C.green),
           visible('LOST',true,C.red), visible('LOST',true,C.green)];
 }""")==[False,True,True,False]
 print('PASS result effect visibility and expiry')
 b.close()
