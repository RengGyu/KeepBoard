import json,hashlib,pathlib
root=pathlib.Path(__file__).parent
src=pathlib.Path('docs/observation-first-card-lanes-20261115/supervisor/live-mechanism/mechanism-six-nimmt.decoded.json')
d=json.load(open(src))['raw'];vals={o['ref']:o['properties']['number']['value'] for o in d['observations']};raw=[[vals[r] for r in s['memberRefs']] for s in d['stateTemplate']['structures']]
assert len(raw)==4 and all(len(r)==5 for r in raw)
def asc(a): return all(x<y for x,y in zip(a,a[1:]))
rows=[{'nativeNumbers':r,'reverseReadingDirection':list(reversed(r)),'forwardAscending':asc(r),'reverseAscending':asc(list(reversed(r)))} for r in raw]
horiz=[list(r) for r in zip(*raw)]
assert all(not asc(r) and not asc(r[::-1]) for r in horiz)
assert all(not r['forwardAscending'] and r['reverseAscending'] for r in rows)
oldreport=pathlib.Path('docs/observation-first-card-lanes-20261115/supervisor/six-nimmt-comparison.json')
out={'kind':'separate-adjudication-not-a-frozen-note-edit','authority':'user 2026-11-16: horizontal lines violate ascending; four vertical lines all ascend','frozenOriginalComparisonSHA':hashlib.sha256(oldreport.read_bytes()).hexdigest(),'inputSHA':hashlib.sha256(src.read_bytes()).hexdigest(),'oldBoundedDenominator':5,'oldReportedCorrect':0,'correctedStructureDenominator':4,'correctedStructureMatches':4,'comparisonWarning':'0/5 to 4/4 corrects the evaluation unit; it is not an accuracy improvement from new recognition. Raw values, memberships, receipt and frozen memo remain unchanged.','rawColumns':rows,'rejectedHorizontalInterpretation':horiz,'ascendingVerticalDirections':4,'providerCalls':0}
(root/'six-nimmt-adjudication.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out,ensure_ascii=False))
