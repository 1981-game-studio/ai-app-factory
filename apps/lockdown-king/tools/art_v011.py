from PIL import Image, ImageDraw
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'assets/art'
old=Image.open(p/'agents-directional.png').convert('RGBA').crop((0,0,512,256)); out=Image.new('RGBA',(768,256));out.paste(old,(0,0))
for direction in range(4):
 for frame in range(2):
  # original procedural crawler and giant, 3x supersampling
  for typ in (4,5):
   im=Image.new('RGBA',(192,192));d=ImageDraw.Draw(im)
   def e(b,f,o=None,w=1):d.ellipse(tuple(round(x*3) for x in b),fill=f,outline=o,width=3*w)
   def l(b,f,w=1):d.line([(round(x*3),round(y*3)) for x,y in b],fill=f,width=3*w)
   def r(b,f,o=None,w=1):d.rounded_rectangle(tuple(round(x*3) for x in b),radius=9,fill=f,outline=o,width=w*3)
   o='#192331'; skin='#91b8d9' if typ==4 else '#ae7dbb'; armor='#43596a' if typ==4 else '#75445f'; step=3 if frame else -3
   e((5,44,59,62),'#0c162080')
   if typ==4:
    for sign in (-1,1):
     x=32+sign*14;l([(32+sign*6,29),(x+sign*8,37+step*sign),(x+sign*10,49+step*sign)],o,8);l([(32+sign*6,29),(x+sign*8,37+step*sign),(x+sign*10,49+step*sign)],skin,4)
    e((14,24,50,55),armor,o,2);e((15,10,49,40),skin,o,2)
   else:
    r((13,39+step,29,58+step),'#363844',o,2);r((35,39-step,51,58-step),'#363844',o,2);r((8,22,56,49),armor,o,2);e((2,24,20,48),skin,o,2);e((44,24,62,48),skin,o,2);e((13,3,51,35),skin,o,2);l([(15,34),(31,43),(49,34)],'#e8b46d',3)
   if direction!=3:
    eyes=[23,41] if direction==0 else [22] if direction==1 else [42]
    for x in eyes:e((x-4,20,x+4,27),'#fbe9c5',o);e((x-1,22,x+2,25),'#cf465b')
    l([(25,30),(32,32),(39,30)],o,2)
   else:l([(24,12),(32,8),(40,12)],o,2)
   out.alpha_composite(im.resize((64,64),Image.Resampling.LANCZOS),((typ*2+frame)*64,direction*64))
out.save(p/'agents-directional.png')
