# 픽셀 표(id x y q r [note])를 정규화 주석 JSON으로 바꾼다. 사용: python3 -I ti4_mkann.py <imageId> <img> <table.txt> <out.json> "<caption>"
import sys, json
from PIL import Image
iid,img,tab,out,cap=sys.argv[1:6]
W,H=Image.open(img).size
tiles=[]
for line in open(tab):
    line=line.split('#')[0].strip()
    if not line: continue
    p=line.split(None,5)
    tiles.append({'id':p[0],'x':round(float(p[1])/W,4),'y':round(float(p[2])/H,4),'trueQ':int(p[3]),'trueR':int(p[4]),'note':p[5] if len(p)>5 else ''})
json.dump({'imageId':iid,'caption':cap,'width':W,'height':H,'axial':'flat-top hex: up=(0,-1) down=(0,1) upper-right=(1,-1) lower-right=(1,0) upper-left=(-1,0) lower-left=(-1,1)','tiles':tiles},open(out,'w'),indent=1)
print(len(tiles),'tiles',W,H)
