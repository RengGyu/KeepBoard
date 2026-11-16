"""Seeded sample from new raw unknown properties; private diagnostic crops only, no redraw."""
from pathlib import Path
import json,sys,random,hashlib,math
from PIL import Image,ImageDraw,ImageFont
BASE=Path('/Users/jeonggyuju/KeepBoard-private/format-invalid-holdout-20261116')
HERE=Path(__file__).resolve().parent
run,out=map(Path,sys.argv[1:3]);assert str(out).startswith(str(BASE))
assert not (out/'sample.json').exists(),'Never redraw or overwrite a selected sample'
pins=json.loads((HERE/'criteria-pins.json').read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(BASE/'grading-criteria.json')==pins['criteriaSHA256']
policy=json.loads((BASE/'grading-criteria.json').read_text())['sampling']
inputs={p['id']:p for p in json.loads((BASE/'reader-inputs.json').read_text())['photos']}
population=[]
for i in range(1,7):
    cid=f'holdout-{i}';c=json.loads((run/(cid+'.json')).read_text());definition={x['id']:x for x in c['definition']['components']}
    for o in c['raw']['observations']:
        for prop,p in sorted(o['properties'].items()):
            if p['state']!='unknown':continue
            spec=next(x for x in definition[o['componentId']]['properties'] if x['id']==prop)
            population.append(dict(id=f'{cid}:{o["ref"]}:{prop}',photoId=cid,gameId=c['summary']['gameId'],
                observationRef=o['ref'],componentId=o['componentId'],propertyId=prop,propertyLabel=spec.get('label'),
                bbox=o['bbox'],faceOnly=spec.get('faceOnly',False),originalUnknown=p,sourceSHA=inputs[cid]['sourceSHA'],sourcePath=inputs[cid]['path']))
population.sort(key=lambda r:(int(r['photoId'].split('-')[-1]),int(r['observationRef'].split('-')[-1]),r['propertyId']))
assert len({r['id'] for r in population})==len(population)
assert len(population)>=policy['size']
chosen=random.Random(int(policy['seedHex'],16)).sample(population,policy['size'])
out.mkdir(parents=True,exist_ok=True);crops=out/'crops';crops.mkdir()
try:font=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',17)
except OSError:font=ImageFont.load_default()
pages=[]
for i,r in enumerate(chosen,1):
    src=Path(r['sourcePath']);assert sha(src)==r['sourceSHA'];im=Image.open(src).convert('RGB');w,h=im.size;b=r['bbox']
    if b:
        margin=max(25,round(min(w,h)*0.025));x0=max(0,math.floor(b['x']*w)-margin);y0=max(0,math.floor(b['y']*h)-margin)
        x1=min(w,math.ceil((b['x']+b['width'])*w)+margin);y1=min(h,math.ceil((b['y']+b['height'])*h)+margin)
        crop=im.crop((x0,y0,x1,y1));r['cropPixels']=[x0,y0,x1,y1]
    else:crop=im.copy();r['cropPixels']=None
    cp=crops/f'{i:02d}.png';crop.save(cp);r['reviewIndex']=i;r['cropPath']=str(cp);r['cropSHA256']=sha(cp)
    # Contact sheet omits reason/returned literal to keep visibility review focused on the photograph.
    tile=Image.new('RGB',(760,530),'white');draw=ImageDraw.Draw(tile)
    label=f'{i:02d} {r["gameId"]}\n{r["observationRef"]} {r["componentId"]}.{r["propertyId"]}'
    draw.multiline_text((10,8),label,fill='black',font=font,spacing=3)
    preview=crop.copy();preview.thumbnail((740,460));tile.paste(preview,((760-preview.width)//2,65+(460-preview.height)//2));pages.append(tile)
for page in range(6):
    sheet=Image.new('RGB',(1520,1590),'#dddddd')
    for j,tile in enumerate(pages[page*5:page*5+5]):sheet.paste(tile,((j%2)*760,(j//2)*530))
    sheet.save(out/f'contact-{page+1}.jpg',quality=95)
summary=dict(seedHex=policy['seedHex'],populationSize=len(population),populationSHA256=hashlib.sha256(json.dumps([r['id'] for r in population]).encode()).hexdigest(),
    sampleSize=len(chosen),withoutReplacement=True,redraws=0,categories=policy['categories'],rows=chosen)
(out/'sample.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:summary[k] for k in ['seedHex','populationSize','populationSHA256','sampleSize','withoutReplacement','redraws']}))
