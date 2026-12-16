from PIL import Image,ImageDraw
from pathlib import Path
import base64
p=Path('assets/art');p.mkdir(exist_ok=True)
# 4 character types, 2 walking frames; original programmatic art, 64px source frames
sheet=Image.new('RGBA',(512,64));
for typ in range(4):
 for frame in range(2):
  im=Image.new('RGBA',(192,192));d=ImageDraw.Draw(im)
  def el(b,f,o=None,w=2):d.ellipse(tuple(int(v*3) for v in b),fill=f,outline=o,width=w*3)
  def rr(b,r,f,o=None,w=1):d.rounded_rectangle(tuple(int(v*3) for v in b),r*3,fill=f,outline=o,width=w*3)
  def ln(points,f,w):d.line([(int(x*3),int(y*3)) for x,y in points],fill=f,width=w*3)
  outline='#192b35'; body=['#3195c8','#6e7062','#b38c37','#934e39'][typ]; skin=['#f5cb9f','#a3c475','#d5ce75','#dba074'][typ]
  el((9,48,55,61),'#15233180'); step=4 if frame else -4
  rr((19,41+step,30,54+step),4,'#34495e',outline);rr((34,41-step,45,54-step),4,'#34495e',outline)
  rr((14,28,50,48),8,body,outline,2);rr((8,29+step/2,19,42+step/2),4,skin,outline);rr((45,29-step/2,56,42-step/2),4,skin,outline)
  rr((20,33,44,45),4,body);ln([(32,34),(32,45)],'#263b4c',2)
  el((13,5,51,38),skin,outline,2);el((17,9,37,22),'#ffffff30');
  if typ==0:
   rr((12,3,52,19),7,'#f1c65c',outline,2);rr((15,15,51,20),2,'#eaa341',outline);rr((28,4,36,15),2,'#ffe5a1');rr((23,35,28,43),2,'#e9f3f5');rr((36,35,41,43),2,'#e9f3f5')
  else:
   ln([(17,11),(23,7),(30,11),(40,7),(47,13)],'#43513d',3);ln([(22,29),(26,32),(36,32),(42,28)],'#4b443d',2)
   if typ==2:ln([(18,18),(28,15)],'#815b35',3);ln([(37,15),(47,18)],'#815b35',3)
   if typ==3:ln([(16,15),(28,20)],'#66412f',4);ln([(36,20),(48,15)],'#66412f',4)
  el((22,20,29,26),'#f6f6df');el((35,20,42,26),'#f6f6df');el((25,21,28,25),outline);el((37,21,40,25),outline)
  sheet.alpha_composite(im.resize((64,64),Image.Resampling.LANCZOS),((typ*2+frame)*64,0))
sheet.save(p/'agents.png')
# textured industrial lab panels with bevels; seamless tiles
for name in ['floor','wall']:
 im=Image.new('RGB',(50,50),'#344a57' if name=='floor' else '#172b38');d=ImageDraw.Draw(im)
 if name=='floor':
  d.rectangle((0,0,49,49),outline='#273c48');d.line((2,2,47,2),fill='#455e69');d.line((2,2,2,47),fill='#455e69');d.line((2,47,47,47),fill='#293e49');
  for x,y in [(5,5),(44,5),(5,44),(44,44)]:d.point((x,y),fill='#617782')
 else:
  d.rectangle((1,1,48,48),fill='#243b49',outline='#12222e');d.rectangle((3,3,46,29),fill='#3b515f',outline='#526b78');d.rectangle((4,30,45,46),fill='#1c303e');d.line((5,32,44,32),fill='#657680',width=2);d.rectangle((8,35,41,43),fill='#263e4d');
  for x in [8,41]:d.ellipse((x-1,7,x+1,9),fill='#a5b2b7')
 im.save(p/(name+'.png'))
# Directional atlas: down, left, right, up; 4 types x 2 walking frames.
from PIL import ImageOps
front=sheet.copy()
atlas=Image.new('RGBA',(512,256))
atlas.paste(front,(0,0))
for typ in range(4):
 for frame in range(2):
  x=(typ*2+frame)*64
  base=front.crop((x,0,x+64,64))
  skin=['#f5cb9f','#a3c475','#d5ce75','#dba074'][typ]
  side=base.copy();d=ImageDraw.Draw(side)
  d.ellipse((13,5,51,38),fill=skin,outline='#192b35',width=2)
  d.ellipse((16,19,24,26),fill='#f6f6df');d.ellipse((16,21,20,25),fill='#192b35')
  d.line((16,30,24,32),fill='#4b443d',width=2)
  d.ellipse((40,20,46,27),fill=skin,outline='#59604b')
  if typ==0: d.rounded_rectangle((10,3,51,19),radius=6,fill='#f1c65c',outline='#192b35',width=2);d.rectangle((9,15,28,19),fill='#eaa341')
  else: d.line((17,11,25,7,34,11,44,8,47,13),fill='#43513d',width=3)
  atlas.paste(side,(x,64));atlas.paste(ImageOps.mirror(side),(x,128))
  back=base.copy();d=ImageDraw.Draw(back)
  d.ellipse((13,5,51,38),fill=skin,outline='#192b35',width=2)
  if typ==0: d.rounded_rectangle((12,3,52,25),radius=7,fill='#f1c65c',outline='#192b35',width=2);d.rectangle((27,7,36,22),fill='#ffe5a1');d.rounded_rectangle((23,37,41,46),radius=3,fill='#d5a654',outline='#192b35')
  else: d.arc((16,8,48,31),190,345,fill='#43513d',width=4);d.line((32,10,31,23),fill='#68774d',width=2)
  atlas.paste(back,(x,192))
atlas.save(p/'agents-directional.png')
