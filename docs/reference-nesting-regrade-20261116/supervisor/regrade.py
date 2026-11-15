import json,pathlib,hashlib,collections
old=pathlib.Path('/Users/jeonggyuju/KeepBoard-private/observation-first-card-lanes-20261115');new=pathlib.Path('/Users/jeonggyuju/KeepBoard-private/reference-nesting-regrade-20261116')
before=json.load(open(old/'assessment.json'));notes=json.load(open(old/'photo-reference.json'));policy=json.load(open(old/'bounded-policy.json'))
# Independent supervisor adjudication of the same 18 frozen checks. Product code/profiles never read this file.
decisions=[
('correct','reference','원응답의 위 세 더미가 item-1..8의 별도 회원·원순서로 복구됨', ['pile-1','pile-2','pile-3']),
('correct','reference','오른쪽 두 더미 item-9..13이 별도 source 영역으로 복구됨',['pile-4','pile-5']),
('correct','reference','아래 세 더미 item-14..21이 각각 분리되어 잘림/미상을 유지함',['pile-6','pile-7','pile-8']),
('unknown','nesting','앞쪽 두 띠는 복구됐지만 item-22를 bottom-row와 bottom-left-pile이 교차 주장하여 원회원 귀속 유보',['foreground-row','bottom-row','bottom-left-pile']),
('correct','reference','먼 타블로의 별도 행과 source bbox가 복구되며 가까운 행과 분리됨; 가린 회원은 채점하지 않음',['far-row','upper-row','middle-row','lower-middle-row']),
('correct','reference','가운데 뒷면 더미 item-27..28이 독립 pile로 복구되고 숨은 값은 미상 유지',['central-deck']),
('correct','nesting','앞 시설 8회원과 세 하위 더미를 포함 관계로 보존; parent 원순서와 child 원순서를 각각 유지',['foreground-establishments','foreground-wheat-pile','foreground-farm-pile','foreground-mini-pile']),
('correct','retained','네 랜드마크 item-22..25의 원 가로행 유지',['foreground-landmarks']),
('correct','nesting','시장 세 열 및 여섯 하위 더미 포함 관계와 원 회원 순서를 보존',['market-left-column','market-middle-column','market-right-column']),
('unknown','meaning','지도 타일 cluster는 복구됐으나 investigator/토큰 item-13..20의 지도구역 귀속·연결 구조는 없음',['map-tiles']),
('correct','reference','주사위 item-28..34와 지도 밖 토큰 cluster가 map-tiles와 별도로 복구됨',['dice-cluster','foreground-tokens','right-tokens']),
('unknown','meaning','upper-cards 일부만 구조화됐고 위쪽 다른 카드/덱/토큰 item-46..64,68..72 등의 공급 귀속은 없음',['upper-cards']),
('unknown','meaning','보드의 다섯 행만 있으며 육각 칸·목표·보드 위 토큰의 귀속을 연결하지 못함',['quilt-row-1','quilt-row-2','quilt-row-3','quilt-row-4','quilt-row-5']),
('correct','retained','시장 3타일 item-32..34 가로행 유지. 세 번째 타일 값 차이는 구조 점수와 별도로 유지',['market-row']),
('unknown','meaning','세 고양이 토큰 무리는 있으나 카드 item-36..38와 각각의 공급 귀속이 없음',['cat-cluster-1','cat-cluster-2','cat-cluster-3']),
('unknown','meaning','한 도시 cluster 회원은 있으나 frozen check의 보이는 인접/겹침 주소를 표현하지 않음',['city-cluster']),
('unknown','meaning','다칸 실물의 coveredAddresses/relative cells가 없어 보이는 세 칸 종류·위치를 연결하지 못함',['city-cluster']),
('correct','retained','잘린 왼쪽 item-1이 주 도시와 별도 cluster로 유지',['left-edge-cluster'])]
rows=[]
for j,(prev,dec) in enumerate(zip(before['rows'],decisions)):
 category,cause,reason,ids=dec;i=int(prev['photoId'].split('-')[-1]);v=json.load(open(new/'after'/f'case-{i}.projection.json'));struct={s['structure']['id']:s for s in v['projection']['observedStructures']}
 assert all(k in struct for k in ids)
 if category=='correct':
  assert all(not any(x['status']=='violated' or x['reason']=='observed-membership-conflict' for x in struct[k]['issues']) for k in ids)
  assert all(struct[k].get('allMembers',struct[k]['members']) for k in ids)
 note=next(n for n in notes['notes'] if n['id']==prev['photoId']);region=next(r for r in note['regions'] if r['id']==prev['regionId']);assert prev['check']==region['check']
 rows.append({**prev,'beforeCategory':prev['category'],'category':category,'primaryCause':cause,'reason':reason,'evidenceStructureIds':ids,'frozenCheck':region})
counts=lambda rs: {k:sum(r['category']==k for r in rs) for k in ['correct','wrong','unknown','rule-question']}
remaining=collections.Counter(r['primaryCause'] for r in rows if r['category']=='unknown');recovered=collections.Counter(r['primaryCause'] for r in rows if r['beforeCategory']=='unknown' and r['category']=='correct')
out={'method':policy,'providerCalls':0,'notesUnchanged':True,'referenceSHA256':hashlib.sha256((old/'photo-reference.json').read_bytes()).hexdigest(),'before':counts(before['rows']),'after':counts(rows),'remainingUnknownPrimaryCause':{k:remaining[k] for k in ['reference','nesting','unread','meaning']},'recoveredBoundedRegionsByCause':dict(recovered),'scopeWarning':'18 fixed structural checks; 24 decoded structures is a different unit. Kind/bbox source-link checks are not independent photographic accuracy certification. Unknown literal values still remain; no new recognition occurred.','rows':rows,'byCohort':{c:counts([r for r in rows if r['cohort']==c]) for c in ['pilot','other']}}
(new/'assessment.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if k not in ['rows','method']},ensure_ascii=False))
