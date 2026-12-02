# 사진 위에 픽셀 격자(또는 주석 점)를 그려 work/ 에 저장한다. 사용: python3 -I ti4_grid.py <img> <out> [step] [x0 y0 x1 y1 scale]
#   또는 python3 -I ti4_grid.py --ann <ann.json> <img> <out>
import sys, json
from PIL import Image, ImageDraw
a=sys.argv[1:]
if a[0]=='--ann':
    ann=json.load(open(a[1])); im=Image.open(a[2]).convert('RGB'); d=ImageDraw.Draw(im); W,H=im.size
    for t in ann['tiles']:
        x,y=t['x']*W,t['y']*H; c=(255,255,0) if t['trueQ']==0 and t['trueR']==0 else (0,255,255)
        d.ellipse([x-4,y-4,x+4,y+4],fill=c,outline='black')
        d.text((x+5,y-6),f"{t['trueQ']},{t['trueR']}",fill='white',stroke_width=2,stroke_fill='black')
    im.save(a[3]); sys.exit()
im=Image.open(a[0]).convert('RGB'); W,H=im.size
step=int(a[2]) if len(a)>2 else 50
x0,y0,x1,y1,s=(int(a[3]),int(a[4]),int(a[5]),int(a[6]),float(a[7])) if len(a)>7 else (0,0,W,H,1)
im=im.crop((x0,y0,x1,y1)).resize((int((x1-x0)*s),int((y1-y0)*s)))
d=ImageDraw.Draw(im)
for gx in range((x0//step)*step,x1,step):
    if gx<x0: continue
    X=(gx-x0)*s; d.line([X,0,X,im.size[1]],fill=(255,255,255),width=1); d.text((X+2,2),str(gx),fill='yellow',stroke_width=2,stroke_fill='black')
for gy in range((y0//step)*step,y1,step):
    if gy<y0: continue
    Y=(gy-y0)*s; d.line([0,Y,im.size[0],Y],fill=(255,255,255),width=1); d.text((2,Y+2),str(gy),fill='yellow',stroke_width=2,stroke_fill='black')
im.save(a[1])
