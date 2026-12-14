"""Original procedural audio, no third-party samples. Rebuild WAV assets."""
from pathlib import Path
import math, wave, array, random
ROOT=Path(__file__).resolve().parents[1]/'assets/audio'; ROOT.mkdir(exist_ok=True)
SR=16000
def write(name, samples):
    with wave.open(str(ROOT/name),'wb') as f:
        f.setparams((1,2,SR,0,'NONE','not compressed'))
        f.writeframes(array.array('h',(int(max(-1,min(1,x))*32767) for x in samples)).tobytes())
# Eight seconds, seamless ambient pulse; integer harmonics align at loop boundaries.
notes=[55,65.5,49,73.5]
def music(t):
    seg=int(t//2)%4; u=t%2; env=math.sin(math.pi*u/2)**2
    f=notes[seg]; pulse=(.5+.5*math.cos(2*math.pi*2*t))**6
    return .085*env*(math.sin(2*math.pi*f*u)+.35*math.sin(2*math.pi*2*f*u))+.025*pulse*math.sin(2*math.pi*110*t)+.035*math.sin(2*math.pi*55*t)
write('ambient.wav',(music(i/SR) for i in range(SR*8)))
for name,duration in [('door.wav',.17),('alert.wav',.42)]:
    rng=random.Random(18)
    def sample(t):
        env=min(1,t/.008)*max(0,1-t/duration)**2
        if name=='door.wav':return env*(.22*math.sin(2*math.pi*(170*t-230*t*t))+.11*rng.uniform(-1,1))
        return env*.22*(math.sin(2*math.pi*440*t)+.45*math.sin(2*math.pi*660*t))*(.4+.6*math.sin(2*math.pi*5*t)**2)
    write(name,(sample(i/SR) for i in range(int(SR*duration))))
