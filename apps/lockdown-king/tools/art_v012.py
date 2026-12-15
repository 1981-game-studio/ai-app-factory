"""Build a transparent runtime atlas from original generated 4-view art.
Requires Pillow, numpy, opencv-python. The alternate frame is a subtle bob/squash, not a new drawing.
"""
from pathlib import Path
from PIL import Image
import cv2
import numpy as np
root=Path(__file__).resolve().parents[1]
art=root/'assets/art'
source=np.array(Image.open(art/'source/character-turnarounds.png').convert('RGBA'))
alpha=source[:,:,3]
_, labels, stats, centers=cv2.connectedComponentsWithStats((alpha>24).astype('uint8'))
rows=[[] for _ in range(4)]
for i,(x,y,w,h,area) in enumerate(stats[1:],1):
    if area<1500: continue
    row=min(3,int(centers[i][1]//256))
    mask=cv2.dilate((labels==i).astype('uint8'),np.ones((5,5),np.uint8))
    crop=source[max(y-2,0):y+h+2,max(x-2,0):x+w+2].copy()
    crop[:,:,3]*=mask[max(y-2,0):y+h+2,max(x-2,0):x+w+2]
    crop[:,:,3][crop[:,:,3]<8]=0
    rows[row].append((centers[i][0],Image.fromarray(crop)))
assert [len(r) for r in rows]==[6]*4
rows=[[im for _,im in sorted(r,key=lambda v:v[0])] for r in rows]
# Keep one scale per character across all directions; bottom-center anchor.
atlas=Image.new('RGBA',(1536,512))
for typ in range(6):
    scale=min(112/max(rows[d][typ].width for d in range(4)),112/max(rows[d][typ].height for d in range(4)))
    for direction in range(4):
        im=rows[direction][typ]; w=round(im.width*scale);h=round(im.height*scale)
        for frame in range(2):
            # A moving frame has a modest compression and a 2px lift.
            fw=round(w*(1.025 if frame else 1));fh=round(h*(.96 if frame else 1))
            pose=im.resize((fw,fh),Image.Resampling.LANCZOS)
            cell=Image.new('RGBA',(128,128));cell.alpha_composite(pose,((128-fw)//2,120-fh-2*frame))
            atlas.alpha_composite(cell,((typ*2+frame)*128,direction*128))
atlas.save(art/'agents-directional.png',optimize=True)
# Keep legacy static sheet coherent (first four types, front poses).
legacy=Image.new('RGBA',(256,64))
for typ in range(4):
    legacy.alpha_composite(atlas.crop((typ*256,0,typ*256+128,128)).resize((64,64),Image.Resampling.LANCZOS),(typ*64,0))
legacy.save(art/'agents.png')
