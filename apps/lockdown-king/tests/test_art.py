from tempfile import gettempdir
"""Validate runtime atlas cell bounds and browser image loading."""
from pathlib import Path
from PIL import Image
import re,base64,io
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
raw=(root/'assets/art/agents-directional.png').read_bytes()
im=Image.open(io.BytesIO(raw)).convert('RGBA')
assert im.size==(1536,512)
for d in range(4):
    for i in range(12):
        a=im.crop((i*128,d*128,(i+1)*128,(d+1)*128)).getchannel('A')
        box=a.getbbox();assert box and box[0]>0 and box[1]>0 and box[2]<128 and box[3]<128,(d,i,box)
        assert sum(n>128 for n in a.getdata())>1000,(d,i)
    for t in range(6):
        assert im.crop((t*256,d*128,t*256+128,(d+1)*128)).tobytes()!=im.crop((t*256+128,d*128,(t+1)*256,(d+1)*128)).tobytes()
s=(root/'preview.html').read_text();assert base64.b64decode(re.search(r'art\.agents\.src="data:image/png;base64,([^\"]+)"',s)[1])==raw
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(s);page.wait_for_function('art.agents.complete && art.agents.naturalWidth === 1536')
    page.evaluate('prototypeTest.load(9);prototypeTest.start();for(let i=0;i<100;i++)prototypeTest.tick();draw()')
    page.locator('canvas').screenshot(path=Path(gettempdir()) / 'lockdown-v0.12-env-agents-check.png')
    assert not errors,errors
    b.close()
print('PASS: 48 cells, alpha padding, nonempty images, two distinct frames, embedded PNG equality, browser rendering')
