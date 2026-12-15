from tempfile import gettempdir
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import base64,re,os
root=Path(__file__).resolve().parents[1]; s=(root/'preview.html').read_text(); a=root/'assets/art'
for name,size in [('floor',(128,128)),('wall',(128,128)),('console',(128,128)),('door',(192,96))]:
    f=a/f'{name}.png'; assert Image.open(f).size==size
    assert base64.b64decode(re.search(r'art\.'+name+r'\.src="data:image/png;base64,([^"]+)"',s)[1])==f.read_bytes()
    assert 'res://assets/art/'+name+'.png' in (root/'scripts/main.gd').read_text()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(s);page.wait_for_function("['agents','floor','wall','door','console'].every(k=>art[k].complete&&art[k].naturalWidth>0)")
    page.evaluate('prototypeTest.load(9);prototypeTest.start();for(let i=0;i<100;i++)prototypeTest.tick();draw()')
    page.locator('canvas').screenshot(path=Path(gettempdir()) / 'lockdown-v0.12-env-game.png')
    page.evaluate('prototypeTest.toggle(0);for(let i=0;i<12;i++)prototypeTest.tick();draw()')
    page.locator('canvas').screenshot(path=Path(gettempdir()) / 'lockdown-v0.12-env-door.png')
    assert not errors,errors
    b.close()
print('PASS: four texture dimensions, embedded assets byte equality, Godot asset paths, browser rendering and door toggle')
