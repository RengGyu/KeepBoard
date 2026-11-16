"""Order evidence admission only. The old axis/center/monotonic/child comparisons stay unchanged."""
def center(b):return (b['x']+b['width']/2,b['y']+b['height']/2)
def allm(s):return s.get('allMembers',s['members'])
def refs(s):return [m['observationRef'] for m in allm(s)]
def order_state(s,obs,byid,EPS=1e-8):
    geometry=s['structure']['order']=='unknown' and s.get('displayOrder',{}).get('basis')=='input-geometry' and s.get('displayOrder',{}).get('status')=='derived' and s['structure']['kind'] in ['row','column']
    if s['structure']['order']!='observed' and not geometry:return 'unknown'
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
        rr=[m.get('observationRef') for m in s.get('displayMembers',[])] if geometry else s['structure']['memberRefs']
        if geometry and (len(rr)!=len(s['structure']['memberRefs']) or set(rr)!=set(s['structure']['memberRefs'])):return 'unknown'
        bb=[obs.get(r,{}).get('bbox') for r in rr]
        if not bb or not all(bb):return 'unknown'
        points=[center(b) for b in bb]
    axis=1 if s['structure']['kind']=='column' else 0
    if s['structure']['kind']=='pile':
        spans=[max(p[k] for p in points)-min(p[k] for p in points) for k in [0,1]]
        axis=1 if spans[1]>spans[0] else 0
    v=[p[axis] for p in points]
    own='correct' if all(b>=a-EPS for a,b in zip(v,v[1:])) or all(b<=a+EPS for a,b in zip(v,v[1:])) else 'wrong'
    child_states=[order_state(c,obs,byid,EPS) for c in children]
    if own=='wrong' or 'wrong' in child_states:return 'wrong'
    return 'unknown' if 'unknown' in child_states else own

def nested_order_reason(state):
    return {'correct':'Nested row parts satisfy the unchanged input-coordinate order check.',
            'unknown':'Nested row part order is not established for all required nodes.',
            'wrong':'Nested row part order contradicts the input coordinates.'}[state]
