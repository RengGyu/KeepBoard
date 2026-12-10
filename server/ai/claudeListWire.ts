import type {ObservationRequest,ClaudeReaderIdentity} from '../../shared/lightweightRecognition';
import {photoMapFor} from '../../shared/photoMapProjection';
import {BOX_SENTENCE,pixelBoxSentence,checkPixelBoxRequest} from './claudePixelBoxes';
import {VISIBLE_INSTANCE_CONTRACT} from './visibleUnitContract';
/**
 * 상자 전용 읽기의 답 양식(20회차, docs/goal-twentieth/PREREG.md): "빠짐없이, 하나씩"을 글이 아니라 양식으로 강제한다.
 * - 종류마다 필수 칸이 하나씩 있다. 건너뛸 수 없고, 없으면 빈 목록이다.
 * - 한 줄은 개수 q를 반드시 가진다(필수 정수). q=1은 낱개, q≥2는 닿거나 겹친 같은 조각의 묶음이다. 개수 없는 묶음은 양식에 없다.
 * - 양식의 either-or(anyOf, null 섞인 type)와 빠져도 되는 키는 0개다. 줄 모양은 $defs에 한 번만 두고 $ref로 가리킨다(양식 크기 한도).
 * 양식 버전(판독기 정보 listWire에 고정된다. 없으면 예전의 평평한 줄 목록이다):
 * - by-kind-v2:        {"v":4,"kinds":{"k0":[줄...],...}}
 * - by-kind-count-v1:  {"v":4,"kinds":{"k0":{"note":"...","n":3,"rows":[줄...]},...}} 줄을 적기 전에 어디에 몇 개인지 적고(note) 총수(n)를 적는다.
 * - by-kind-single-v1: v2와 같은 답 모양, 낱개 우선 규칙(보정 2). 따로 상자를 칠 수 있는 조각은 닿아 있어도 한 줄씩, 포개져 못 칠 때만 한 줄에 개수. 게임별 묶음 문장을 넣지 않는다.
 * - by-kind-single-v2: single-v1에 두 약속을 더한 것(21회차, docs/goal-twenty-first/PREREG.md). 셀 수 없이 쌓인 더미는 1개(q=1), 울타리는 칸의 한 변이 1개. 그 밖의 문장과 답 모양은 single-v1과 같다.
 * - by-kind-single-v3: single-v2에 한 문장을 더한 것(21회차 후속, 20회차 LOG 다음 과제 4). 조금씩 겹쳐 펼친 카드처럼 조각마다 가장자리가 보이면 따로 상자를 칠 수 있는 것이다(조각마다 한 줄, q=1). 그 밖의 문장과 답 모양은 single-v2와 같다.
 * - by-kind-v1:        v2와 같은 답 모양. 줄마다 개수 값 목록(1~99)을 되풀이한 첫 양식은 너무 커서 거절됐다(2026-12-04). 저장된 답은 그대로 읽고, 요청은 v2의 작은 양식으로 만든다.
 * 해석할 때는 예전의 평평한 줄 목록({"v":3,"items":[...]})으로 되돌려 뒤쪽 코드(해석기, 합치기, 핀 층)를 그대로 쓴다. 게임을 모른다.
 */
export type ListWire=NonNullable<ClaudeReaderIdentity['listWire']>;
export const LIST_WIRE_ROWS='by-kind-v2' as const,LIST_WIRE_COUNTED='by-kind-count-v1' as const,LIST_WIRE_SINGLES='by-kind-single-v1' as const,LIST_WIRE_SINGLES_PILES='by-kind-single-v2' as const,LIST_WIRE_SINGLES_SPREAD='by-kind-single-v3' as const,LIST_WIRE_RETIRED='by-kind-v1' as const;
const NO_AREA='?';
type Kind={k:number};
export interface ListWireViolation {ref:string;property:'listWire';reason:'row-count-missing'|'kind-list-missing'|'kind-list-unknown'|'row-malformed'|'kind-count-mismatch'}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);

export function usesListWire(request:ObservationRequest,identity:ClaudeReaderIdentity):boolean{
 return !!identity.listWire&&!!identity.boxWire&&request.readMode==='boxes'&&!request.spatial&&!request.scene&&!request.stateTemplate;
}
/** 요청을 만들 때의 양식. 거절된 첫 양식(v1)으로 고정된 기록은 답 모양과 해석이 같은 v2의 작은 양식으로 보낸다. */
const sendable=(wire:ListWire)=>wire===LIST_WIRE_COUNTED||wire===LIST_WIRE_SINGLES||wire===LIST_WIRE_SINGLES_PILES||wire===LIST_WIRE_SINGLES_SPREAD?wire:LIST_WIRE_ROWS;
/** 낱개 우선 양식들(single-v1·v2·v3). 묶음 칸 문장(타일 위 같은 색)을 넣지 않는다. */
const singles=(form:ListWire)=>form===LIST_WIRE_SINGLES||form===LIST_WIRE_SINGLES_PILES||form===LIST_WIRE_SINGLES_SPREAD;

/** 평평한 양식({"v":3,"items":[줄]})을 종류별 칸 양식으로 바꾼다. 줄의 k·u는 빠지고 q가 맨 앞의 필수 개수가 된다. */
export function byKindSchema(flat:any,kinds:readonly Kind[],wire:ListWire=LIST_WIRE_ROWS):unknown{
 const counted=sendable(wire)===LIST_WIRE_COUNTED,base=flat?.properties?.items?.items;
 if(!record(base))throw Error('종류별 답 양식 변환을 확인하세요.');
 const rowFor=(k:number)=>{
  // 값 목록이 선언된 요청은 종류마다 줄 모양이 다르다(anyOf). 그 종류의 모양을 고른다.
  const source:any=Array.isArray(base.anyOf)?base.anyOf.find((v:any)=>v?.properties?.k?.enum?.[0]===k):base;
  if(!record(source?.properties)||!record(source.properties.b))throw Error('종류별 답 양식 변환을 확인하세요.');
  const p:any=source.properties,properties:Record<string,unknown>={q:{type:'integer'},b:{type:'array',items:structuredClone(p.b.items)}};
  for(const key of Object.keys(p)){
   if(['k','b','q','u'].includes(key))continue;
   properties[key]=key==='ar'?{type:'string',enum:[...p.ar.enum.filter((v:unknown)=>v!==null),NO_AREA]}:structuredClone(p[key]);
  }
  return {type:'object',properties,required:Object.keys(properties),additionalProperties:false};
 };
 // 줄 모양은 한 번만 적는다. 종류마다 모양이 다를 때만 모양 수만큼 늘어난다.
 const defs:Record<string,unknown>={},names=new Map<string,string>();
 const ref=(k:number)=>{const row=rowFor(k),json=JSON.stringify(row);if(!names.has(json)){const name=names.size?'row'+names.size:'row';names.set(json,name);defs[name]=row;}return {$ref:'#/$defs/'+names.get(json)};};
 const lists=Object.fromEntries(kinds.map(kind=>{const rows={type:'array',items:ref(kind.k)};
  return ['k'+kind.k,counted?{type:'object',properties:{note:{type:'string'},n:{type:'integer'},rows},required:['note','n','rows'],additionalProperties:false}:rows];}));
 const {v:_v,items:_items,...others}=flat.properties;
 return {...flat,$defs:defs,properties:{v:{type:'integer',enum:[4]},kinds:{type:'object',properties:lists,required:Object.keys(lists),additionalProperties:false},...structuredClone(others)},required:['v','kinds',...flat.required.filter((k:string)=>k!=='v'&&k!=='items')]};
}

const ROW_RULE='One row is one physical piece: the box of a row surrounds exactly one piece. A structure made of several pieces (pieces joined end to end, a stacked pile, pieces laid out in a line) is as many objects as it has pieces, never one object. Write one row per piece, or write pieces of the same kind, the same colour and the same shape that touch each other as one row whose q is the number of pieces.';
const FIELDS=(area:boolean)=>'Each row has exactly q,b,f,a,x'+(area?',ar':'')+'. f is f=front/b=back/u=unknown. q is the number of physical pieces in the row, never a printed value. Write one row per piece with q=1 whenever you can box the piece by itself, even when it touches, overlaps or is partly covered by another piece. Use one row with q=2 or more only for pieces of the same kind, colour and shape that touch or overlap; then q is their exact visible count and b surrounds just those pieces. Every row has a count: there is no row for an uncounted pile and no row that counts a whole structure as 1. If you cannot count a cluster exactly, count the pieces you can tell apart.\n'
 +'Each box covers the visible extent of its piece or pieces, not an imagined hidden outline. Never put pieces of a different colour or shape in one row, and never join pieces that do not touch merely because they share a type, row or stack. Printed symbols or patterns are not additional physical objects. Do not invent hidden objects, quantities, values or expected inventory, and do not report the same pieces both in a counted row and as separate rows.';
const SINGLES_ROW_RULE='One row is one physical piece: the box of a row surrounds exactly one piece. A structure made of several pieces (pieces joined end to end, a stacked pile, pieces laid out in a line) is as many objects as it has pieces, never one object.';
const SINGLES_FIELDS=(area:boolean)=>'Each row has exactly q,b,f,a,x'+(area?',ar':'')+'. f is f=front/b=back/u=unknown. q is the number of physical pieces in the row, never a printed value. Every piece that can be boxed by itself gets its own row with q=1, also when pieces lie side by side or touch each other. Only when pieces are stacked or overlap so that they cannot be boxed one by one, write them as one row and put the number of visible pieces in q; b surrounds just those pieces. Every row has a count: there is no row for an uncounted pile and no row that counts a whole structure as 1.\n'
 +'Each box covers the visible extent of its piece or pieces, not an imagined hidden outline. Never put pieces of a different colour or shape in one row. Printed symbols or patterns are not additional physical objects. Do not invent hidden objects, quantities, values or expected inventory, and do not report the same pieces both in a counted row and as separate rows.';
/** 21회차 by-kind-single-v2: single-v1의 두 문장만 바꾼다(셀 수 없는 더미 1개, 울타리 한 변 1개). */
const SINGLES2_ROW_RULE='One row is one physical piece: the box of a row surrounds exactly one piece. A structure made of several pieces (pieces joined end to end, pieces laid out in a line, a stack whose pieces can be counted) is as many objects as it has pieces, never one object. Two exceptions: a stacked pile whose pieces cannot be counted from the photograph (such as a face-down deck) is one object, written as one row with q=1 and a box around the whole pile; and a fence is counted by sides: the fence along one side of one space is one piece, written as one row with q=1, however many rails or bars it shows.';
const SINGLES2_FIELDS=(area:boolean)=>{
 const from='Only when pieces are stacked or overlap so that they cannot be boxed one by one, write them as one row and put the number of visible pieces in q; b surrounds just those pieces. Every row has a count: there is no row for an uncounted pile and no row that counts a whole structure as 1.',s=SINGLES_FIELDS(area);
 if(!s.includes(from))throw Error('종류별 답 양식의 지시문 변환을 확인하세요.');
 return s.replace(from,'Only when pieces are stacked or overlap so that they cannot be boxed one by one, write them as one row and put the number of visible pieces in q; b surrounds just those pieces. If the pieces of such a stack cannot be counted, it is one row with q=1 (the pile exception above). Every row has a count: q is never missing, and apart from the two exceptions above no row counts a whole structure as 1.');
};
/** 21회차 후속 by-kind-single-v3: single-v2의 줄 규칙 뒤에 한 문장만 더한다. 조금씩 겹쳐 펼친 조각(카드 줄)은 조각마다 한 줄이다. */
const SPREAD_FROM='Every piece that can be boxed by itself gets its own row with q=1, also when pieces lie side by side or touch each other.';
const SPREAD_SENTENCE='Pieces spread out so that each one partly covers the next, such as a fanned or staggered row of cards in which an edge or corner of every card can be seen, can be boxed one by one: give each of them its own row with q=1 and a box around its visible part.';
const SINGLES3_FIELDS=(area:boolean)=>{const s=SINGLES2_FIELDS(area);if(!s.includes(SPREAD_FROM))throw Error('종류별 답 양식의 지시문 변환을 확인하세요.');return s.replace(SPREAD_FROM,SPREAD_FROM+' '+SPREAD_SENTENCE);};
const RETURN={
 [LIST_WIRE_ROWS]:'Return only JSON {"v":4,"kinds":{"k0":[...],"k1":[...],...}}: one key "k"+code for every allowed kind, in code order, each holding the rows of that kind. Every key is required; a kind with no visible object has an empty list [].',
get [LIST_WIRE_SINGLES](){return this[LIST_WIRE_ROWS];},
get [LIST_WIRE_SINGLES_PILES](){return this[LIST_WIRE_ROWS];},
get [LIST_WIRE_SINGLES_SPREAD](){return this[LIST_WIRE_ROWS];},
 [LIST_WIRE_COUNTED]:'Return only JSON {"v":4,"kinds":{"k0":{"note":"...","n":0,"rows":[...]},"k1":{...},...}}: one key "k"+code for every allowed kind, in code order, each holding note, n and the rows of that kind, in that order. Every key is required; a kind with no visible object has note "", n 0 and rows [].',
};
const ORDER={
 [LIST_WIRE_ROWS]:'Fill the keys one at a time in the order of their codes k. For each kind, list every visible object of that kind across the whole photograph, including edges, overlapped objects and small pieces. Many similar objects still get their own rows unless they touch and share one counted row. Before closing a list, look over the whole photograph once more for objects of that kind: a closed list cannot be reopened. A list is empty only when no object of that kind is visible anywhere in the photograph. Do not stop early and do not list only examples.',
 [LIST_WIRE_SINGLES]:'Fill the keys one at a time in the order of their codes k. For each kind, list every visible object of that kind across the whole photograph, including edges, overlapped objects and small pieces. Many similar objects still get one row each. Before closing a list, look over the whole photograph once more for objects of that kind: a closed list cannot be reopened. A list is empty only when no object of that kind is visible anywhere in the photograph. Do not stop early and do not list only examples.',
 get [LIST_WIRE_SINGLES_PILES](){return this[LIST_WIRE_SINGLES];},
 get [LIST_WIRE_SINGLES_SPREAD](){return this[LIST_WIRE_SINGLES];},
 [LIST_WIRE_COUNTED]:'Fill the keys one at a time in the order of their codes k. For each kind, before writing any row, look over the whole photograph, including edges, overlapped objects and small pieces, and write in note, briefly, where the pieces of that kind are and how many are at each place, counting them one by one. Then write in n the total number of pieces of that kind. Then write the rows: every counted piece is in exactly one row, so the q values of the rows add up to n. Many similar objects still get their own rows unless they touch and share one counted row. A finished kind cannot be reopened. A kind has n 0 only when no object of that kind is visible anywhere in the photograph. Do not stop early and do not list only examples.',
};

/** 요청문을 새 양식에 맞춘다. 문장은 일반 규칙만 쓴다. 바꿀 문장이 없으면 조용히 넘어가지 않고 실패한다. */
export function byKindPrompt(original:string,request:ObservationRequest,size:{width:number;height:number},wire:ListWire=LIST_WIRE_ROWS):string{
 const form=sendable(wire);checkPixelBoxRequest(original,request,size);
 let prompt=original;const area=request.readingTarget?.mode==='public-scene';
 const replace=(from:string,to:string)=>{if(!prompt.includes(from))throw Error('종류별 답 양식의 지시문 변환을 확인하세요.');prompt=prompt.replace(from,to);};
 replace(BOX_SENTENCE,pixelBoxSentence(size,'b:[]'));
 replace('One row is one physical object; if a visible inseparable group is returned, quantity is its visible count or null when uncountable, never 1 just because it is one box.',form===LIST_WIRE_SINGLES_PILES||form===LIST_WIRE_SINGLES_SPREAD?SINGLES2_ROW_RULE:form===LIST_WIRE_SINGLES?SINGLES_ROW_RULE:ROW_RULE);
 replace('Return only JSON {"v":3,"items":[...]}; an empty list is valid when no allowed physical objects can be identified.',RETURN[form]);
 replace('Each item has exactly k,b,f,q,u,a,x'+(area?',ar':'')+'. f is f=front/b=back/u=unknown. q is physical quantity (a visible count or actual null), not a printed value. u is s=single, g=group or u=unknown.\n'+VISIBLE_INSTANCE_CONTRACT.replace('Report physicalUnit from','Report u from').replace('Quantity remains','q remains'),form===LIST_WIRE_SINGLES_SPREAD?SINGLES3_FIELDS(area):form===LIST_WIRE_SINGLES_PILES?SINGLES2_FIELDS(area):form===LIST_WIRE_SINGLES?SINGLES_FIELDS(area):FIELDS(area));
 if(area)replace('For this public scene include ar on each item: the observed sourceAreaId or actual null; all other codes are unchanged.','For this public scene include ar on each row: the observed sourceAreaId, or "'+NO_AREA+'" when it is null; all other codes are unchanged.');
 if(prompt.includes('For ar:null use all kind properties.'))replace('For ar:null use all kind properties.','For ar:"'+NO_AREA+'" use all kind properties.');
 const kinds=[...request.allowedComponents].sort(),map=photoMapFor(request.gameId),tile=map?kinds.indexOf(map.tileComponentId):-1,grouped=tile<0||singles(form)?[]:(map!.groupedComponentIds??[]).map(id=>kinds.indexOf(id)).filter(k=>k>=0);
 return prompt+'\n'+ORDER[form]
  +(grouped.length?`\nOnly for kinds k=${JSON.stringify(grouped)}: objects of the same colour and type lying on the same tile (an object of kind k=${tile}) are written as ONE row with q=the visible count and a box around just those objects, even when they do not touch. Objects on another tile, of another colour or of another type are separate rows, and objects that are not on any tile get one row each. This replaces the touching rule for these kinds only.`:'');
}

/**
 * 종류별 답을 평평한 줄 목록으로 되돌린다(상자는 아직 픽셀). 양식이 막는 것은 여기서도 세어 영수증에 남긴다.
 * 줄은 버리지 않는다: 개수가 없는 줄은 개수 모름(q:null, u:'u')으로 남는다. partial=true면 끊긴 답이라 없는 칸과 총수 차이를 세지 않는다.
 */
export function flattenByKind(payload:unknown,kinds:readonly Kind[],options:{counted?:boolean;partial?:boolean}={}):{payload:unknown;violations:ListWireViolation[]}{
 if(!record(payload)||payload.v!==4||!record(payload.kinds))throw Error('Claude 답의 종류별 양식을 확인하세요. 원본과 기존 기록은 유지됩니다.');
 const items:unknown[]=[],violations:ListWireViolation[]=[],note=(ref:string,reason:ListWireViolation['reason'])=>violations.push({ref,property:'listWire',reason});
 for(const kind of kinds){
  const key='k'+kind.k,entry=payload.kinds[key],list=options.counted?(record(entry)?entry.rows:undefined):entry;
  if(!Array.isArray(list)){if(!options.partial||entry!==undefined&&!options.counted)note(key,'kind-list-missing');continue;}
  let sum=0;
  for(const raw of list){
   const ref='item-'+(items.length+1);
   if(!record(raw)){note(ref,'row-malformed');items.push(null);continue;}
   const {k:_ignored,u:_unit,q,b,ar,...rest}=raw,counted=typeof q==='number'&&Number.isSafeInteger(q)&&q>=1;
   if(counted)sum+=q as number;else note(ref,'row-count-missing');
   items.push({...rest,k:kind.k,b:Array.isArray(b)&&!b.length?null:b,q:counted?q:null,u:!counted?'u':(q as number)>=2?'g':'s',...(ar!==undefined?{ar:ar===NO_AREA?null:ar}:{})});
  }
  // 적어 둔 총수와 줄의 개수 합이 다르면 센다. 줄은 그대로 둔다.
  if(options.counted&&!options.partial&&record(entry)&&entry.n!==sum)note(key,'kind-count-mismatch');
 }
 for(const key of Object.keys(payload.kinds))if(!kinds.some(kind=>'k'+kind.k===key))note(key,'kind-list-unknown');
 const {kinds:_kinds,v:_v,...others}=payload;
 return {payload:{v:3,items,...others},violations};
}

/** 출력 한도에서 끊긴 답의 완성된 줄만 남긴다. 끝나지 않은 마지막 줄은 버리고 짐작하지 않는다. counted는 줄 목록이 종류 객체 안(rows)에 있는 양식이다. */
export function byKindPrefix(text:string,counted=false):unknown|null{
 const start=text.indexOf('"kinds"'),open=start<0?-1:text.indexOf('{',start);if(open<0)return null;
 // stack: kinds 객체 안에서 열린 괄호들. 줄 목록은 깊이 rowsAt에서 열린다.
 const rowsAt=counted?2:1,stack:string[]=[],closers=()=>[...stack].reverse().map(c=>c==='{'?'}':']').join('');
 let inString=false,escaped=false,cut=open+1,tail='',rows=0;
 for(let i=open+1;i<text.length;i++){
  const c=text[i];
  if(inString){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')inString=false;continue;}
  if(c==='"')inString=true;
  else if(c==='{'||c==='['){stack.push(c);if(c==='['&&stack.length===rowsAt){cut=i+1;tail=closers();}}
  else if(c==='}'||c===']'){
   if(!stack.length)break;stack.pop();
   if(c==='}'&&stack.length===rowsAt){rows++;cut=i+1;tail=closers();}
   else if(stack.length<rowsAt){cut=i+1;tail=closers();}
  }
 }
 if(!rows)return null;
 try{return JSON.parse(text.slice(0,cut)+tail+'}}');}catch{return null;}
}
