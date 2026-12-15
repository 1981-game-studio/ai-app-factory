from PIL import Image, ImageDraw
from pathlib import Path
p=Path('assets/art')
for name in ['floor','wall']:
 im=Image.new('RGB',(100,100));d=ImageDraw.Draw(im)
 for y in range(100):
  a=(46,64,74) if name=='floor' else (25,41,50);d.line((0,y,100,y),fill=tuple(v+int((1-y/100)*12) for v in a))
 if name=='floor':
  d.rectangle((0,0,99,99),outline='#172a33',width=2);d.line((3,3,96,3),fill='#637a82',width=2);d.line((3,3,3,96),fill='#536b75',width=2);d.line((3,96,96,96),fill='#21313a',width=2)
  for x,y in [(9,9),(90,9),(9,90),(90,90)]:d.ellipse((x-2,y-2,x+2,y+2),fill='#75868b')
 else:
  d.rounded_rectangle((2,2,97,96),4,fill='#14252f',outline='#0b1720',width=3);d.polygon([(4,4),(96,4),(87,14),(13,14)],fill='#71858a');d.rectangle((7,14,92,60),fill='#465d65',outline='#889a9d',width=2);d.rectangle((9,62,90,91),fill='#213742');d.line((10,63,89,63),fill='#a8b5ad',width=3);d.line((16,78,83,78),fill='#43606a',width=2)
  for x in [15,84]:d.ellipse((x-3,21,x+3,27),fill='#c2c7b8')
 im.save(p/(name+'.png'))
im=Image.new('RGB',(650,410));d=ImageDraw.Draw(im)
for y in range(410):d.line((0,y,650,y),fill=(18+y//80,38+y//40,51+y//34))
for x in range(0,650,24):d.line((x,0,x,410),fill='#203c49')
for y in range(0,410,24):d.line((0,y,650,y),fill='#203c49')
iso=lambda x,y,z=0:(325+(x-y)*23,103+(x+y)*12-z)
for y in range(10):
 for x in range(10):
  col='#42616a' if (x+y)%2==0 else '#39535e'
  if 1<=x<=3 and 1<=y<=3:col='#765442'
  if 6<=x<=8 and 6<=y<=8:col='#35675e'
  d.polygon([iso(x,y),iso(x+1,y),iso(x+1,y+1),iso(x,y+1)],col,'#29424d')
def wall(x,y,axis=0,z=25):
 a=iso(x,y);b=iso(x+1,y) if not axis else iso(x,y+1);A=(a[0],a[1]-z);B=(b[0],b[1]-z);d.polygon([a,b,B,A],fill='#4e6872' if not axis else '#304955',outline='#182d38');d.line([A,B],fill='#9bb3b7',width=3)
for i in range(10):wall(i,0);wall(0,i,1)
for i in range(1,9):
 if i not in (4,5):wall(i,4,z=20);wall(5,i,1,20)
for x,y in [(2,2),(3,2),(2,3),(3,3),(1,2),(2,1),(3,1),(1,3),(4,3),(3,4),(4,4),(7,7),(8,7),(7,8),(8,8),(6,7)]:
 X,Y=iso(x+.5,y+.5);human=x>=6;d.ellipse((X-6,Y-3,X+6,Y+4),fill='#172c35');d.rounded_rectangle((X-4,Y-11,X+4,Y),3,fill='#4ac2d7' if human else '#a28e50');d.ellipse((X-5,Y-17,X+5,Y-7),fill='#ead0a3' if human else '#a6c879',outline='#26333a')
for x,y in [(4,4),(5,5),(5,4)]:
 X,Y=iso(x,y);d.line((X-14,Y-6,X+14,Y+7),fill='#f4c45e',width=5)
im.save(p/'control-room.png')
