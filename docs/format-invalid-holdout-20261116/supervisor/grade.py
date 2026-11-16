"""Frozen deterministic bounded grader; no manual override interface and no photograph reads."""
from pathlib import Path
import json,sys,hashlib,collections,re,unicodedata
BASE=Path('/Users/jeonggyuju/KeepBoard-private/format-invalid-holdout-20261116')
OLD=Path('/Users/jeonggyuju/KeepBoard-private/observation-first-card-lanes-20261115')
HERE=Path(__file__).resolve().parent
pins=json.loads((HERE/'criteria-pins.json').read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(BASE/'grading-criteria.json')==pins['criteriaSHA256']
assert sha(BASE/'value-checks.json')==pins['valueChecksSHA256']
assert sha(OLD/'photo-reference.json')==pins['memoSHA256']
criteria=json.loads((BASE/'grading-criteria.json').read_text())
values=json.loads((BASE/'value-checks.json').read_text())
run,out=map(Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
T=criteria['matching'];M=T['memberCenterMargin'];EPS=T['monotonicTolerance']
def rect(b):
    return b if isinstance(b,dict) else dict(zip(['x','y','width','height'],b))
def center(b):return (b['x']+b['width']/2,b['y']+b['height']/2)
def inside(b,r):
    if not b:return False
    x,y=center(b);r=rect(r)
    return r['x']-M<=x<=r['x']+r['width']+M and r['y']-M<=y<=r['y']+r['height']+M
def overlap(b,r):
    if not b or not b['width'] or not b['height']:return 0
    r=rect(r)
    return max(0,min(b['x']+b['width'],r['x']+r['width'])-max(b['x'],r['x']))*max(0,min(b['y']+b['height'],r['y']+r['height'])-max(b['y'],r['y']))/(b['width']*b['height'])
def allm(s):return s.get('allMembers',s['members'])
def refs(s):return [m['observationRef'] for m in allm(s)]
def key(s):return s['structure']['id']
def region(s):return s['structure'].get('sourceRegion') or s['structure'].get('inputRegion')
def candidates(case,row,kinds=None):
    spec=row['predicate'];good=[];border=[]
    for s in case['projection'].get('observedStructures',[]):
        if kinds and s['structure']['kind'] not in kinds:continue
        members=allm(s)
        if not members or not all(m['componentId'] in spec['components'] for m in members):continue
        ratio=overlap(region(s),row['box'])
        if abs(ratio-T['structureRegionOverlapFraction'])<=T['borderlineTolerance']:border.append(key(s));continue
        if ratio<T['structureRegionOverlapFraction']:continue
        good.append(s)
    ids={key(s) for s in good}
    good=[s for s in good if s.get('parentStructureId') not in ids]
    axis=spec.get('axis','x');idx=0 if axis=='x' else 1
    good.sort(key=lambda s:(center(region(s))[idx],key(s)))
    return good,border
def conflict(ss):
    rr=[r for s in ss for r in refs(s)]
    return len(rr)!=len(set(rr)) or any(any(i.get('reason')=='observed-membership-conflict' for i in s.get('issues',[])) for s in ss)
def order_state(s,obs,byid):
    if s['structure']['order']!='observed':return 'unknown'
    points=[];children=[]
    if any(p['kind']=='structure' for p in s.get('parts',[])):
        for p in s['parts']:
            if p['kind']=='member':rr=[p['member']['observationRef']]
            else:
                child=byid.get(p['structureId'])
                if not child:return 'unknown'
                rr=refs(child);children.append(child)
            bb=[obs.get(r,{}).get('bbox') for r in rr]
            if not bb or not all(bb):return 'unknown'
            centers=[center(b) for b in bb]
            points.append((sum(x for x,y in centers)/len(centers),sum(y for x,y in centers)/len(centers)))
    else:
        bb=[obs.get(r,{}).get('bbox') for r in s['structure']['memberRefs']]
        if not bb or not all(bb):return 'unknown'
        points=[center(b) for b in bb]
    axis=1 if s['structure']['kind']=='column' else 0
    if s['structure']['kind']=='pile':
        spans=[max(p[k] for p in points)-min(p[k] for p in points) for k in [0,1]]
        axis=1 if spans[1]>spans[0] else 0
    v=[p[axis] for p in points]
    own='correct' if all(b>=a-EPS for a,b in zip(v,v[1:])) or all(b<=a+EPS for a,b in zip(v,v[1:])) else 'wrong'
    child_states=[order_state(c,obs,byid) for c in children]
    if own=='wrong' or 'wrong' in child_states:return 'wrong'
    return 'unknown' if 'unknown' in child_states else own
def grade(case,row):
    spec=row['predicate'];kind=spec['kind'];obs={o['ref']:o for o in case['raw']['observations']}
    ss,border=candidates(case,row,spec.get('kinds'))
    ids=[key(s) for s in ss]
    def answer(cat,why):return dict(category=cat,reason=why,evidenceStructureIds=ids,borderline=border)
    if border:return answer('deferred','Region correspondence is threshold-borderline; no manual selection.')
    if not ss:return answer('unknown','No source-qualified required structure in frozen region.')
    if conflict(ss):return answer('unknown','Unresolved or crossing membership; no first-match allocation.')
    if kind=='groups':
        expected=spec.get('count')
        if expected and len(ss)>expected:return answer('deferred','More candidate groups than exact frozen count; correspondence ambiguous.')
        if expected and len(ss)<expected or len(ss)<spec.get('minCount',1):return answer('unknown','Required distinct groups missing.')
        lengths=[len(refs(s)) for s in ss]
        if spec.get('memberCounts') and lengths!=spec['memberCounts']:return answer('unknown','Frozen visible member counts not fully supported.')
        if any(n<spec.get('minMembers',1) for n in lengths):return answer('unknown','Too few explicitly linked members.')
        if spec.get('orderRequired'):
            states=[order_state(s,obs,{key(v):v for v in case['projection'].get('observedStructures',[])}) for s in ss]
            if 'wrong' in states:return answer('wrong','Asserted observed order contradicts the input bbox chain.')
            if 'unknown' in states:return answer('unknown','Required observed order not supported.')
        if spec.get('face'):
            f=[obs[r]['face'] for s in ss for r in refs(s)]
            if any(x=='unknown' for x in f):return answer('unknown','Required visible front/back state unknown.')
            if any(x!=spec['face'] for x in f):return answer('wrong','Explicit face contradicts the frozen face requirement.')
        return answer('correct','Frozen group/count/source/order predicates supported.')
    if kind=='row-parts':
        rows=[s for s in ss if s['structure']['kind']=='row' and len(refs(s))==spec['memberCount']]
        if len(rows)>1:return answer('deferred','Several rows match the exact target membership size.')
        if not rows:return answer('unknown','No observed row with every required member.')
        s=rows[0];byid={key(v):v for v in case['projection'].get('observedStructures',[])};sizes=[]
        for p in s.get('parts',[]):
            if p['kind']=='member':sizes.append(1)
            elif p.get('structureId') in byid:sizes.append(len(refs(byid[p['structureId']])))
        if sizes!=spec['partCounts']:return answer('unknown','Required overlapped subgroup/direct-member parts not preserved.')
        o=order_state(s,obs,byid)
        return answer(o,'Observed nested row order checked against input coordinates.')
    if kind=='supply':
        if len(ss)<spec['minGroups']:return answer('unknown','Separate supply groups missing.')
        components={m['componentId'] for s in ss for m in allm(s)}
        if spec['requires']==['cards','pieces']:
            if not {'cards','pieces'}<=components:return answer('unknown','Card/deck and token supply components not both linked.')
            return answer('correct','Outside-map card and token groups explicitly separated.')
        tags=[]
        for s in ss:
            text=' '.join(str(p['value']).lower() for r in refs(s) for p in obs[r]['properties'].values() if p['state']=='observed')
            tags.append({name for name in ['dice','token'] if any(v in text for v in spec[name+'Values'])})
        if not any('dice' in a for a in tags) or not any('token' in a for a in tags):return answer('unknown','Required dice/token identities unread or unassigned.')
        if not any('dice' in a and 'token' not in a for a in tags):return answer('unknown','Dice and token groups not separately supported.')
        return answer('correct','Required dice and token supply groups explicitly separated.')
    if kind=='separate-edge':
        edge=set(r for s in ss for r in refs(s));other=[s for s in case['projection'].get('observedStructures',[]) if key(s) not in ids and s['structure']['kind']=='cluster' and len(refs(s))>1]
        if not other:return answer('unknown','Main map cluster not explicitly separated from edge cluster.')
        if any(edge.intersection(refs(s)) for s in other):return answer('unknown','Edge/main cluster membership overlaps.')
        return answer('correct','Cropped edge cluster and main cluster have distinct explicit members.')
    # Notes do not enumerate every exact link endpoint or local coordinate.
    # Missing relation is unknown; a rich relation needs independent GT and is deferred.
    spatial=case['raw'].get('spatial') or {}
    rel=case['projection'].get('relativePlacements') or []
    explicit=bool(rel or spatial.get('relations') or spatial.get('placements'))
    if kind=='local-grid':explicit=explicit and any(s['structure'].get('grid') for s in ss)
    if kind=='card-supply-attachment':explicit=any(s.get('childStructureIds') for s in ss)
    if kind=='multi-cell':explicit=any(len(r.get('occupiedCells') or [])==3 for r in rel)
    return answer('deferred' if explicit else 'unknown','Exact relation targets absent from sealed memo.' if explicit else 'Required local-cell, attachment or topology evidence missing.')
def normalize(v):
    t=''.join(c for c in unicodedata.normalize('NFKD',str(v)).lower() if not unicodedata.combining(c))
    return re.sub(r'\s+',' ',re.sub(r'[^\w\s]',' ',t)).strip()
cases={p.stem:json.loads(p.read_text()) for p in run.glob('holdout-*.json')}
assert set(cases)=={'holdout-'+str(i) for i in range(1,7)}
scores=[]
for row in criteria['rows']:
    case=cases[row['photoId']]
    assert case['summary']['sourceSHA']==next(n['imageSHA'] for n in json.loads((OLD/'photo-reference.json').read_text())['notes'] if n['id']==row['photoId'])
    scores.append({**row,**grade(case,row)})
checked=[]
for check in values['checks']:
    row=next(r for r in criteria['rows'] if r['photoId']==check['photoId'] and r['regionId']==check['regionId'])
    case=cases[check['photoId']];obs={o['ref']:o for o in case['raw']['observations']};ss,border=candidates(case,row,['pile','column'] if check.get('groupCounts') else ['row'])
    groups=[]
    if not border:
        if check.get('groupCounts') and [len(refs(s)) for s in ss]==check['groupCounts']:
            groups=[refs(s) for s in ss]
        elif check.get('rowCount') and len(ss)==1 and len(refs(ss[0]))==check['rowCount']:
            rr=refs(ss[0]);bb=[obs[r].get('bbox') for r in rr]
            if all(bb):groups=[[r] for r in sorted(rr,key=lambda r:center(obs[r]['bbox'])[0])]
    if not groups:
        checked.append(dict(photoId=check['photoId'],regionId=check['regionId'],property=check['property'],category='deferred',reason='No unique exact frozen structure correspondence.'))
        continue
    aliases={normalize(a):k for k,aa in check['aliases'].items() for a in aa}
    for group,expected in zip(groups,check['expected']):
        for ref in group:
            p=obs[ref]['properties'].get(check['property']);cat='unknown'
            if p and p['state']=='observed':
                label=aliases.get(normalize(p['value']));cat='correct' if label==expected else 'wrong' if label is not None else 'deferred'
            checked.append(dict(photoId=check['photoId'],regionId=check['regionId'],ref=ref,property=check['property'],expected=expected,actual=p,category=cat))
tot=collections.Counter(s['category'] for s in scores)
bycase=[]
for cid,case in cases.items():
    ss=[s for s in scores if s['photoId']==cid];vv=[s for s in checked if s['photoId']==cid]
    bycase.append({**case['summary'],'structureCounts':dict(collections.Counter(s['category'] for s in ss)), 'boundedValueCounts':dict(collections.Counter(s['category'] for s in vv))})
literal={k:sum(c['summary'][k] for c in cases.values()) for k in ['known','unknown','formatInvalidProperties','formatInvalidWireProperties']}
report=dict(methodVersion=criteria['version'],criteriaSHA256=pins['criteriaSHA256'],legacyStructuralBaseline={'correct':11,'wrong':0,'unknown':7},legacyLiteralBaseline={'known':537,'unknown':371},
    structuralCounts={k:tot[k] for k in ['correct','wrong','unknown','deferred']},literalCounts=literal,boundedValueCounts=dict(collections.Counter(x['category'] for x in checked)),
    valueLimit='Known includes checked misreads; wrong applies only to frozen identifiable subset. All other known values have no ground truth and are not certified correct.',byCase=bycase,rows=scores,valueRows=checked,manualOverrides=0)
(out/'assessment.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:report[k] for k in ['structuralCounts','literalCounts','boundedValueCounts','manualOverrides']},ensure_ascii=False))
