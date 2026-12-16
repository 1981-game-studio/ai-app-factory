from tempfile import gettempdir
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import base64,re,os
root=Path(__file__).resolve().parents[1]; art=root/'assets/art'; s=(root/'preview.html').read_text()
for name,size in [('control-room',(650,410)),('app-icon',(512,512)),('app-icon-1024',(1024,1024))]:
    assert Image.open(art/f'{name}.png').size==size
assert base64.b64decode(re.search(r'art\.hero\.src="data:image/png;base64,([^\"]+)"',s)[1])==(art/'control-room.png').read_bytes()
assert base64.b64decode(re.search(r'rel="icon" type="image/png" href="data:image/png;base64,([^\"]+)"',s)[1])==(art/'app-icon.png').read_bytes()
assert 'config/icon="res://assets/art/app-icon.png"' in (root/'project.godot').read_text()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for w,h in [(360,640),(390,844),(412,915),(768,1024)]:
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=2); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(s);page.wait_for_function('art.hero.complete && art.hero.naturalWidth === 650')
        assert page.evaluate('prototypeTest.get().state')=='HOME'
        assert page.evaluate('document.documentElement.scrollHeight<=innerHeight && document.documentElement.scrollWidth<=innerWidth')
        if w==390: page.locator('canvas').screenshot(path=Path(gettempdir()) / 'lockdown-v0.12-lobby-home.png')
        page.evaluate('prototypeTest.press(360,910)');assert page.evaluate('prototypeTest.get().state')=='READY'
        assert not errors,errors;page.close()
    browser.close()
print('PASS: lobby and icon sizes; embedded image byte equality; icon configuration; 4 screen sizes; home/start routing')
