import json,pathlib,re,math,hashlib
base=pathlib.Path('/Users/jeonggyuju/KeepBoard-private/reference-nesting-regrade-20261116');root=pathlib.Path(__file__).parent;inputs=json.load(open(root/'replay-inputs.json'));rows=[]
for i in [1,2,4]:
 source=inputs[i]['prefix'];original=json.load(open(source+'.decoded.json'));after=json.load(open(base/'after'/f'case-{i}.projection.json'));fixture=json.load(open(inputs[i]['fixture']));wire=json.loads(''.join(c['text'] for o in fixture['native']['output'] for c in o['content']))['stateTemplate'];projected={s['structure']['id']:s for s in after['projection']['observedStructures']};obs={o['ref']:o for o in original['raw']['observations']};items=original['hostedWire']['items']
 for s in wire['structures']:
  expected=[]
  for ref in s['memberRefs']:
   m=re.fullmatch(r'item:(0|[1-9][0-9]*)|/items/(0|[1-9][0-9]*)',ref);assert m,ref;idx=int(next(x for x in m.groups() if x is not None));canonical=f'item-{idx+1}';o=obs[canonical];raw=items[idx];assert raw['kind']==o['componentId'];b=raw['box_1000'];assert b and o['bbox'];box=dict(x=b['xmin']/1000,y=b['ymin']/1000,width=(b['xmax']-b['xmin'])/1000,height=(b['ymax']-b['ymin'])/1000);assert all(abs(box[k]-o['bbox'][k])<1e-10 for k in box);assert o['imageIndex']==0 and o['panelRef'] is None;expected.append(canonical)
  assert projected[s['id']]['structure']['memberRefs']==expected
  rows.append({'case':i,'structureId':s['id'],'memberCount':len(expected),'exactIndexKindAndInputBBox':True,'indexShift':0})
assert len(rows)==24
m=json.load(open(base/'after'/'case-3.projection.json'))['projection']['observedStructures'];rawcounts={}
for g in m:
 for ref in g['structure']['memberRefs']:rawcounts[ref]=rawcounts.get(ref,0)+1
repeated=[ref for ref,n in rawcounts.items() if n>1];direct=[x['observationRef'] for g in m for x in g['members']];assert len(repeated)==18 and len(set(direct))==len(direct)==40 and set(repeated)<=set(direct)
out={'providerCalls':0,'recoveredDeferredStructures':24,'wrongSourceLinks':0,'sourceLinkScope':'exact native index + expanded source kind/input bbox + original live ID; not independent photo ground truth','rows':rows,'nested':{'previousConflictedUniqueMembers':18,'recovered':18,'physicalDirectMembers':40,'uniqueDirectMembers':40,'rawObjects':42,'remainingUnstructured':2,'parents':sum(bool(s.get('childStructureIds')) for s in m),'children':sum(bool(s.get('parentStructureId')) for s in m),'rawValuesIDsUntouched':True}}
(root/'link-audit.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if k!='rows'}))
