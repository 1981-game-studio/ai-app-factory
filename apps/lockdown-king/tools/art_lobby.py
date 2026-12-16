from pathlib import Path
from PIL import Image
art=Path(__file__).resolve().parents[1]/"assets/art"
im=Image.open(art/"source/lobby-poster.png").convert("RGB")
im.crop((0,550,1024,1196)).resize((650,410),Image.Resampling.LANCZOS).save(art/"control-room.png",optimize=True)
icon=im.crop((0,680,680,1360))
for n,name in [(512,"app-icon.png"),(1024,"app-icon-1024.png")]:
    icon.resize((n,n),Image.Resampling.LANCZOS).save(art/name,optimize=True)
