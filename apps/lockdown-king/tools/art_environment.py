from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]/"assets/art"
im=Image.open(root/"source/laboratory-tiles.png").convert("RGB").resize((1248,1248),Image.Resampling.LANCZOS)
for name,bounds,size in [('floor',(150,148,470,470),(128,128)),('wall',(624,0,1248,624),(128,128)),('console',(624,624,1248,1248),(128,128)),('door',(3,625,621,1246),(192,96))]:
    im.crop(bounds).resize(size,Image.Resampling.LANCZOS).save(root/f"{name}.png",optimize=True)
