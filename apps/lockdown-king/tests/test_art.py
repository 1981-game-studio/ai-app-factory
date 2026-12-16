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
    # Render each pose at source resolution to isolate the two support phases.
    page.evaluate("""() => {
      // Record the two foot pivots before rotation, excluding the torso.
      const translate=ctx.translate.bind(ctx);
      const pivots=[];
      ctx.translate=(x,y)=>{
        if(x!==16) pivots.push(y);
        translate(x,y);
      };
      const pose = (type, direction, progress) => {
        ctx.clearRect(0,0,160,160);
        drawWalker(80,16+128*.65,128,type,direction,progress);
        return ctx.getImageData(0,0,160,160).data;
      };
      const equal = (a,b) => a.every((v,i)=>v===b[i]);
      for(let d=0;d<4;d++) for(let t=0;t<6;t++){
        pivots.length=0;
        const idle=pose(t,d,0), first=pose(t,d,.25), second=pose(t,d,.75);
        if(!equal(idle,pose(t,d,1))) throw Error('Idle mismatch '+t+'/'+d);
        const [leftA,rightA,leftB,rightB]=pivots;
        if(pivots.length!==4 || !(leftA<rightA && rightB<leftB && rightA===leftB))
          throw Error('Foot support did not alternate '+t+'/'+d);
        const cut=115*160*4;
        if(equal(first.slice(cut),second.slice(cut))) throw Error('Static feet '+t+'/'+d);
        if(!first.some(v=>v)||!second.some(v=>v)) throw Error('Missing pose '+t+'/'+d);
      }
      delete ctx.translate;
    }""")
    assert not errors,errors
    b.close()
print('PASS: 48 cells, alpha padding, nonempty images, two distinct frames, embedded PNG equality, browser rendering')
