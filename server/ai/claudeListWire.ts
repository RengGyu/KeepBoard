import type {ObservationRequest,ClaudeReaderIdentity} from '../../shared/lightweightRecognition';
import {photoMapFor} from '../../shared/photoMapProjection';
import {BOX_SENTENCE,pixelBoxSentence,checkPixelBoxRequest} from './claudePixelBoxes';
import {VISIBLE_INSTANCE_CONTRACT} from './visibleUnitContract';
/**
 * 상자 전용 읽기의 답 양식(20회차, docs/goal-twentieth/PREREG.md): "빠짐없이, 하나씩"을 글이 아니라 양식으로 강제한다.
 * - 종류마다 필수 칸이 하나씩 있다: {"v":4,"kinds":{"k0":[...],"k1":[...]}}. 건너뛸 수 없고, 없으면 빈 목록이다.
 * - 한 줄은 개수 q를 반드시 가진다(1~99 정수). q=1은 낱개, q≥2는 닿거나 겹친 같은 물건의 묶음이다. 개수 없는 묶음은 양식에 없다.
 * - 양식의 either-or(anyOf, null 섞인 type)는 0개다: 공식 한도(union 16개, optional 24개)에 종류 수와 무관하게 걸리지 않는다.
 * 해석할 때는 예전의 평평한 줄 목록({"v":3,"items":[...]})으로 되돌려 뒤쪽 코드(해석기, 합치기, 핀 층)를 그대로 쓴다.
 * 판독기 정보(listWire)에 고정되므로 예전 응답은 예전 방식 그대로 다시 읽힌다. 게임을 모른다.
 */
export const LIST_WIRE='by-kind-v1' as const;
/** 한 줄에 적을 수 있는 가장 큰 개수. 양식이 "2 이상 정수"를 강제하려면 값 목록이 필요하다(minimum은 지원되지 않음). */
export const MAX_ROW_COUNT=99;
const NO_AREA='?';
type Kind={k:number};
export interface ListWireViolation {ref:string;property:'listWire';reason:'row-count-missing'|'kind-list-missing'|'kind-list-unknown'|'row-malformed'}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);

export function usesListWire(request:ObservationRequest,identity:ClaudeReaderIdentity):boolean{
 return identity.listWire===LIST_WIRE&&!!identity.boxWire&&request.readMode==='boxes'&&!request.spatial&&!request.scene&&!request.stateTemplate;
}

/** 평평한 양식({"v":3,"items":[줄]})을 종류별 칸 양식으로 바꾼다. 줄의 k·u는 빠지고 q가 맨 앞의 필수 개수가 된다. */
export function byKindSchema(flat:any,kinds:readonly Kind[]):unknown{
 const base=flat?.properties?.items?.items;if(!record(base)&&!Array.isArray((base as any)?.anyOf))throw Error('종류별 답 양식 변환을 확인하세요.');
 const rowFor=(k:number)=>{
  // 값 목록이 선언된 요청은 종류마다 줄 모양이 다르다(anyOf). 그 종류의 모양을 고른다.
  const source:any=Array.isArray((base as any).anyOf)?(base as any).anyOf.find((v:any)=>v?.properties?.k?.enum?.[0]===k):base;
  if(!record(source?.properties)||!record(source.properties.b))throw Error('종류별 답 양식 변환을 확인하세요.');
  const p:any=source.properties,properties:Record<string,unknown>={q:{type:'integer',enum:Array.from({length:MAX_ROW_COUNT},(_,i)=>i+1)},b:{type:'array',items:structuredClone(p.b.items)}};
  for(const key of Object.keys(p)){
   if(['k','b','q','u'].includes(key))continue;
   properties[key]=key==='ar'?{type:'string',enum:[...p.ar.enum.filter((v:unknown)=>v!==null),NO_AREA]}:structuredClone(p[key]);
  }
  return {type:'object',properties,required:Object.keys(properties),additionalProperties:false};
 };
 const lists=Object.fromEntries(kinds.map(kind=>['k'+kind.k,{type:'array',items:rowFor(kind.k)}]));
 const {v:_v,items:_items,...others}=flat.properties;
 return {...flat,properties:{v:{type:'integer',enum:[4]},kinds:{type:'object',properties:lists,required:Object.keys(lists),additionalProperties:false},...structuredClone(others)},required:['v','kinds',...flat.required.filter((k:string)=>k!=='v'&&k!=='items')]};
}

const ROW_RULE='One row is one physical object. Only objects of the same kind, the same colour and the same shape that touch or overlap each other may share one row; that row gives their exact visible count and a box around just those objects.';
const FIELDS=(area:boolean)=>'Each row has exactly q,b,f,a,x'+(area?',ar':'')+'. f is f=front/b=back/u=unknown. q is the number of physical objects in the row, never a printed value. Write one row per object with q=1 whenever you can box the object by itself, even when it touches, overlaps or is partly covered by another object. Use one row with q=2 or more only for objects of the same kind, colour and shape that touch or overlap so closely that you cannot box them one by one; then q is their exact visible count and b surrounds just those objects. Every row has a count: there is no row for an uncounted pile. If you cannot count a cluster exactly, count the objects you can tell apart. One row holds at most '+MAX_ROW_COUNT+' objects; split a larger cluster into several rows.\n'
 +'Each box covers the visible extent of its object or objects, not an imagined hidden outline. Never put objects of a different colour or shape in one row, and never join objects that do not touch merely because they share a type, row or stack. Printed symbols or patterns are not additional physical objects. Do not invent hidden objects, quantities, values or expected inventory, and do not report the same objects both in a counted row and as separate rows.';
const ORDER='Fill the keys one at a time in the order of their codes k. For each kind, list every visible object of that kind across the whole photograph, including edges, overlapped objects and small pieces. Many similar objects still get their own rows unless they touch and share one counted row. Before closing a list, look over the whole photograph once more for objects of that kind: a closed list cannot be reopened. A list is empty only when no object of that kind is visible anywhere in the photograph. Do not stop early and do not list only examples.';

/** 요청문을 새 양식에 맞춘다. 문장은 일반 규칙만 쓴다. 바꿀 문장이 없으면 조용히 넘어가지 않고 실패한다. */
export function byKindPrompt(original:string,request:ObservationRequest,size:{width:number;height:number}):string{
 checkPixelBoxRequest(original,request,size);
 let prompt=original;const area=request.readingTarget?.mode==='public-scene';
 const replace=(from:string,to:string)=>{if(!prompt.includes(from))throw Error('종류별 답 양식의 지시문 변환을 확인하세요.');prompt=prompt.replace(from,to);};
 replace(BOX_SENTENCE,pixelBoxSentence(size,'b:[]'));
 replace('One row is one physical object; if a visible inseparable group is returned, quantity is its visible count or null when uncountable, never 1 just because it is one box.',ROW_RULE);
 replace('Return only JSON {"v":3,"items":[...]}; an empty list is valid when no allowed physical objects can be identified.','Return only JSON {"v":4,"kinds":{"k0":[...],"k1":[...],...}}: one key "k"+code for every allowed kind, in code order, each holding the rows of that kind. Every key is required; a kind with no visible object has an empty list [].');
 replace('Each item has exactly k,b,f,q,u,a,x'+(area?',ar':'')+'. f is f=front/b=back/u=unknown. q is physical quantity (a visible count or actual null), not a printed value. u is s=single, g=group or u=unknown.\n'+VISIBLE_INSTANCE_CONTRACT.replace('Report physicalUnit from','Report u from').replace('Quantity remains','q remains'),FIELDS(area));
 if(area)replace('For this public scene include ar on each item: the observed sourceAreaId or actual null; all other codes are unchanged.','For this public scene include ar on each row: the observed sourceAreaId, or "'+NO_AREA+'" when it is null; all other codes are unchanged.');
 if(prompt.includes('For ar:null use all kind properties.'))replace('For ar:null use all kind properties.','For ar:"'+NO_AREA+'" use all kind properties.');
 const kinds=[...request.allowedComponents].sort(),map=photoMapFor(request.gameId),tile=map?kinds.indexOf(map.tileComponentId):-1,grouped=tile<0?[]:(map!.groupedComponentIds??[]).map(id=>kinds.indexOf(id)).filter(k=>k>=0);
 return prompt+'\n'+ORDER
  +(grouped.length?`\nOnly for kinds k=${JSON.stringify(grouped)}: objects of the same colour and type lying on the same tile (an object of kind k=${tile}) are written as ONE row with q=the visible count and a box around just those objects, even when they do not touch. Objects on another tile, of another colour or of another type are separate rows, and objects that are not on any tile get one row each. This replaces the touching rule for these kinds only.`:'');
}

/**
 * 종류별 답을 평평한 줄 목록으로 되돌린다(상자는 아직 픽셀). 양식이 막는 것은 여기서도 세어 영수증에 남긴다.
 * 줄은 버리지 않는다: 개수가 없는 줄은 개수 모름(q:null, u:'u')으로 남는다. partial=true면 끊긴 답이라 없는 칸을 세지 않는다.
 */
export function flattenByKind(payload:unknown,kinds:readonly Kind[],partial=false):{payload:unknown;violations:ListWireViolation[]}{
 if(!record(payload)||payload.v!==4||!record(payload.kinds))throw Error('Claude 답의 종류별 양식을 확인하세요. 원본과 기존 기록은 유지됩니다.');
 const items:unknown[]=[],violations:ListWireViolation[]=[],note=(ref:string,reason:ListWireViolation['reason'])=>violations.push({ref,property:'listWire',reason});
 for(const kind of kinds){
  const key='k'+kind.k,list=payload.kinds[key];
  if(!Array.isArray(list)){if(!partial||list!==undefined)note(key,'kind-list-missing');continue;}
  for(const raw of list){
   const ref='item-'+(items.length+1);
   if(!record(raw)){note(ref,'row-malformed');items.push(null);continue;}
   const {k:_ignored,u:_unit,q,b,ar,...rest}=raw,counted=typeof q==='number'&&Number.isSafeInteger(q)&&q>=1;
   if(!counted)note(ref,'row-count-missing');
   items.push({...rest,k:kind.k,b:Array.isArray(b)&&!b.length?null:b,q:counted?q:null,u:!counted?'u':(q as number)>=2?'g':'s',...(ar!==undefined?{ar:ar===NO_AREA?null:ar}:{})});
  }
 }
 for(const key of Object.keys(payload.kinds))if(!kinds.some(kind=>'k'+kind.k===key))note(key,'kind-list-unknown');
 const {kinds:_kinds,v:_v,...others}=payload;
 return {payload:{v:3,items,...others},violations};
}

/** 출력 한도에서 끊긴 답의 완성된 줄만 남긴다. 끝나지 않은 마지막 줄은 버리고 짐작하지 않는다. */
export function byKindPrefix(text:string):unknown|null{
 const start=text.indexOf('"kinds"'),open=start<0?-1:text.indexOf('{',start);if(open<0)return null;
 // depth 0: kinds 객체 안, 1: 한 종류의 목록 안, 2 이상: 줄 안.
 let depth=0,inString=false,escaped=false,cut=open+1,inList=false,rows=0;
 for(let i=open+1;i<text.length;i++){
  const c=text[i];
  if(inString){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')inString=false;continue;}
  if(c==='"')inString=true;
  else if(c==='{'||c==='['){depth++;if(depth===1){cut=i+1;inList=true;}}
  else if(c==='}'||c===']'){if(!depth)break;depth--;if(depth===1){cut=i+1;inList=true;rows++;}else if(depth===0){cut=i+1;inList=false;}}
 }
 if(!rows)return null;
 try{return JSON.parse(text.slice(0,cut)+(inList?']':'')+'}}');}catch{return null;}
}
