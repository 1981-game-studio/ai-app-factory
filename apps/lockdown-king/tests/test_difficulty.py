"""Check v0.10 difficulty, immutable baseline and screenshot actual browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((root/'preview.html').read_text());page.wait_for_timeout(200)
 if os.environ.get('SHOT_DIR'):page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/'lockdown-v0.10-home.png'))
 # Directly set round for deterministic boundary testing; public input for ordinary campaign elsewhere.
 got=page.evaluate('''()=>{let out=[];for(let r of [1,10,11,21,51,61,101]){endlessRound=r;prototypeTest.load(4,'endless');out.push(prototypeTest.mode())}prototypeTest.load(4,'campaign');out.push(prototypeTest.mode());prototypeTest.load(4,'daily');out.push(prototypeTest.mode());return out}''')
 base=got[0];assert [x['tier'] for x in got[:7]]==[0,0,1,2,5,5,5],got
 for x in got[:7]:
  assert x['duration']==max(35,round(base['duration']*(1-x['tier']*.1))),x
  assert abs(x['pressureRate']-base['pressureRate']*(1+x['tier']*.15))<1e-8,x
 for x in got[-2:]:assert x['duration']==base['duration'] and x['pressureRate']==base['pressureRate'],x
 assert page.evaluate("()=>{endlessRound=61;prototypeTest.load(0,'endless');return prototypeTest.mode().duration}")==35
 result=page.evaluate('''()=>{endlessRound=11;let t=prototypeTest;t.load(0,'endless');t.start();for(let i=0;i<240;i++)t.tick();t.toggle(1);t.toggle(0);t.toggle(2);for(let i=0;i<800&&t.screen()==='RUNNING';i++)t.tick();return t.get()}''');assert result['state']=='WON',result
 page.evaluate("endlessRound=11;prototypeTest.load(0,'endless');prototypeTest.start();for(let i=0;i<110;i++)prototypeTest.tick()")
 page.wait_for_timeout(100)
 if os.environ.get('SHOT_DIR'):page.screenshot(path=str(Path(os.environ['SHOT_DIR'])/'lockdown-v0.10-game.png'))
 assert not errors,errors
 print('PASS: tier boundaries 1/10/11/21/51/61/101, duration floor, pressure multiplier cap, baseline isolation, round 11 clear, no JS errors')
 b.close()
