# Lays the filmed clips over each other: at every landing the next version opens in a circle from his tip. Writes $OUT/seq/0000.jpg...  python3 growth/join.py [sheet]
import json,os,sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw
O=os.environ.get('OUT','/tmp/growth'); C=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/clips.json')); OPEN=26; S=2
START=[];n=0
for c in C: START.append(n); n+=c['to']-c['from']
PLAY=n; CARD=len(os.listdir(O+'/card')) if os.path.isdir(O+'/card') else 0
def feet(k): # where he lands at the start of clip k, in picture points
    c=C[k-1]; d=json.load(open(f"{O}/{c['v']}-{c['seed']}.json")); x,y=d['pos'][c['to']][:2]; return x*2,y*2+(20 if c['v']=='v1' else 0)
def pic(k,i): return Image.open(f"{O}/card/{i:04d}.jpg" if k==len(C) else f"{O}/{C[k]['v']}/{i:05d}.jpg").convert('RGB')
def frame(n):
    k=len(C) if n>=PLAY else max(i for i,s in enumerate(START) if s<=n); i=n-(PLAY if k==len(C) else START[k]); a=pic(k,i)
    if k and i<OPEN:
        u=(i+1)/OPEN; e=u*u*(3-2*u)*.55+.45*(1-(1-u)**2); r=40+2000*e; cx,cy=feet(k); b=pic(k-1,i+C[k-1]['to']-C[k-1]['from']); W,H=a.size
        m=Image.new('L',(W,H),0); ring=Image.new('L',(W,H),0); w=26*(1-u)+8
        def disc(im,r): # smooth edge
            q=4; x0,y0,x1,y1=[int(v) for v in(max(0,cx-r-2),max(0,cy-r-2),min(W,cx+r+2),min(H,cy+r+2))]; t=Image.new('L',((x1-x0)*q//2,(y1-y0)*q//2),0); ImageDraw.Draw(t).ellipse([(v)*q/2 for v in(cx-r-x0,cy-r-y0,cx+r-x0,cy+r-y0)],fill=255); im.paste(t.resize((x1-x0,y1-y0),Image.LANCZOS),(x0,y0))
        disc(ring,r+w); disc(m,r); b.paste((255,244,220),(0,0),ring); b.paste(a,(0,0),m); a=b
    a.save(f'{O}/seq/{n:04d}.jpg',quality=95,subsampling=0); return n
if __name__=='__main__':
    os.makedirs(O+'/seq',exist_ok=True)
    if 'sheet' in sys.argv:
        L=[s+j for s in START for j in(0,5,12,40,80)]; 
        with ProcessPoolExecutor(4) as p: list(p.map(frame,L))
        sh=Image.new('RGB',(216*18,384*2)); 
        for q,n in enumerate(L): sh.paste(Image.open(f'{O}/seq/{n:04d}.jpg').resize((216,384)),(216*(q%18),384*(q//18)))
        sh.save('/tmp/sheet.jpg'); print(START,PLAY)
    else:
        with ProcessPoolExecutor(4) as p: print(len(list(p.map(frame,range(PLAY+CARD),chunksize=8))),PLAY,CARD)
