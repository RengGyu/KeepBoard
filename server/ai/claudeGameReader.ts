import Anthropic from '@anthropic-ai/sdk';
import {createHash} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import type {ObservationRequest,PhotoDefinition,ClaudeReaderIdentity,ObservationProgressCallback} from '../../shared/lightweightRecognition';
import type {Evidence,GamePack,Session} from '../../shared/types';
import type {PhotoTransform} from '../../shared/photoGeometry';
import {buildTerraGameBody,completeItemsPrefix,decodeTerraPayload,TERRA_HIGH_IDENTITY} from './terraGameReader';
import {parseModelJSON} from './response';
import {mergeReads,type ReadItem} from '../../shared/mergeReads';
import {pixelBoxPayload,pixelBoxPrompt,sentPhoto,type SentPhoto} from './claudePixelBoxes';
import {LIST_WIRE_COUNTED,usesListWire,byKindPrompt,byKindSchema,flattenByKind,byKindPrefix,type ListWireViolation} from './claudeListWire';
import {compactTerraKinds} from './terraCompact';
import {bareVisibleText} from './bareVisibleText';
import {colourName} from '../../shared/colourWords';
import {observationPropertyValueEnum} from '../../shared/lightweightRecognition';
import READING_HINTS from '../../gamepacks/reading-hints.json';

/**
 * Claude (Anthropic) reader. It sends the same validated Terra v7 prompt and schema, so the
 * request contract, landmark sentences and decoder stay identical; only the provider envelope differs.
 * No automatic model substitution: a refusal or failure keeps the original and existing records.
 */
export const CLAUDE_IDENTITY:ClaudeReaderIdentity={kind:'claude-game-observation-v1',model:'claude-sonnet-5-5',api:'messages',effort:'xhigh',maxOutputTokens:64000,adapterVersion:TERRA_HIGH_IDENTITY.adapterVersion,automaticRetries:0,timeoutMs:285000,boxWire:'pixel-xyxy-v2',listWire:'by-kind-single-v3',valueWire:'plain-text-v1'};
/** 28회차 3단계: 팩의 구분법·인쇄된 것 문장(gamepacks/reading-hints.json)을 붙인 판독기. 사진 5장에서 통과 4/5 → 1/5(흰 말을 통째로 놓침)라 기본으로 두지 않는다(docs/goal-twenty-eighth/LOG.md). */
export const CLAUDE_IDENTITY_HINTS:ClaudeReaderIdentity={...CLAUDE_IDENTITY,readingHints:'reading-hints-v1'};
/** 21회차 뒤 사용자 결정(2026-12-09): 기본 판독기는 낱개 우선 양식 v2(셀 수 없는 더미 1개, 울타리 한 변 1개), effort xhigh, 한 번 읽기(합치지 않음).
 * 22회차 간략 검증(docs/goal-twenty-second/LOG.md)을 통과해 양식은 v2에 펼친 카드 문장을 더한 single-v3이다.
 * 같은 날 결정으로 따옴표 없는 색·종류 값도 받는다(valueWire, 요청은 그대로, 해석만. docs/goal-twenty-first/LOG.md).
 * 그 전 기본값(19회차: 평평한 양식, effort high, 두 번 읽어 합침)은 이것이다. 저장된 세션은 고정된 판독기 정보를 그대로 쓴다(hostedReader). */
export const CLAUDE_IDENTITY_ROUND19:ClaudeReaderIdentity={kind:'claude-game-observation-v1',model:'claude-sonnet-5-5',api:'messages',effort:'high',maxOutputTokens:64000,adapterVersion:TERRA_HIGH_IDENTITY.adapterVersion,automaticRetries:0,timeoutMs:285000,boxWire:'pixel-xyxy-v2',reads:2};
/** 픽셀 좌표는 상자 전용 읽기에만 쓴다. 다른 읽기 방식의 요청은 예전 그대로다. */
const pixelBoxes=(request:ObservationRequest,identity:ClaudeReaderIdentity)=>!!identity.boxWire&&request.readMode==='boxes';

const object=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
// Structured outputs reject these JSON Schema keywords; the decoder already validates the same ranges.
const UNSUPPORTED=new Set(['minimum','maximum','exclusiveMinimum','exclusiveMaximum','multipleOf','minLength','maxLength','minItems','maxItems','uniqueItems','pattern','description']);
export function anthropicSchema(raw:unknown):unknown{
 if(Array.isArray(raw))return raw.map(anthropicSchema);
 if(!object(raw))return raw;
 // Enum values under a type list that includes null are rejected (HTTP 400): say the same as "one of the values, or null".
 if(Array.isArray(raw.type)&&raw.type.includes('null')&&Array.isArray(raw.enum)){
  const {type,enum:values,...rest}=raw,types=type.filter((t:unknown)=>t!=='null');
  return {anyOf:[anthropicSchema({...rest,type:types.length===1?types[0]:types,enum:values.filter((v:unknown)=>v!==null)}),{type:'null'}]};
 }
 return Object.fromEntries(Object.entries(raw).filter(([k])=>!UNSUPPORTED.has(k)).map(([k,v])=>[k,k==='properties'&&object(v)?Object.fromEntries(Object.entries(v).map(([p,s])=>[p,anthropicSchema(s)])):anthropicSchema(v)]));
}

/** 팩별 안내 문장(28회차). 판독기 정보의 readingHints가 문장 묶음의 판과 같을 때만, 그 팩의 문장이 있을 때만 붙인다. */
export function readingHintsText(request:ObservationRequest,identity:ClaudeReaderIdentity):string{
 if(!identity.readingHints)return '';
 if(identity.readingHints!==READING_HINTS.version)throw Error('판독 안내 문장의 판이 지금 것과 다릅니다.');
 const hints=(READING_HINTS.packs as Record<string,{distinguish?:string[];printed?:string[]}>)[request.packId];if(!hints)return '';
 return (hints.distinguish?.length?'\nHow to tell similar kinds and values apart in this game: '+hints.distinguish.join(' '):'')+(hints.printed?.length?'\nPrinted parts of this board that are read as rows: '+hints.printed.join(' '):'');
}
export function buildClaudeGameBody(request:ObservationRequest,definition:PhotoDefinition,image:Buffer,mimeType:string,identity:ClaudeReaderIdentity=CLAUDE_IDENTITY,size:{width:number;height:number}=request.images[0]){
 const terra=buildTerraGameBody(request,definition,image,mimeType,identity.adapterVersion,{},TERRA_HIGH_IDENTITY) as any;
 const original:string=terra.input[0].content.find((c:any)=>c.type==='input_text').text,byKind=usesListWire(request,identity);
 const prompt=(byKind?byKindPrompt(original,request,size,identity.listWire):pixelBoxes(request,identity)?pixelBoxPrompt(original,request,size):original)+readingHintsText(request,identity);
 const schema=anthropicSchema(byKind?byKindSchema(terra.text.format.schema,compactTerraKinds(request,definition,identity.adapterVersion as any),identity.listWire):terra.text.format.schema) as Record<string,unknown>;
 return {
  model:identity.model,max_tokens:identity.maxOutputTokens,thinking:{type:'adaptive' as const},
  output_config:{effort:identity.effort,format:{type:'json_schema' as const,schema}},
  messages:[{role:'user' as const,content:[{type:'image' as const,source:{type:'base64' as const,media_type:mimeType as 'image/jpeg'|'image/png'|'image/webp',data:image.toString('base64')}},{type:'text' as const,text:prompt}]}],
 };
}

/** Parsed payload and truncation flag from a final Messages API response. A refusal never becomes facts. */
export function claudeResponsePayload(message:unknown,prefix:(text:string)=>unknown|null=completeItemsPrefix):{payload:unknown;truncated:boolean}{
 if(!object(message)||message.type!=='message'||!Array.isArray(message.content))throw Error('Claude 응답이 완료되지 않았습니다. 원본은 유지됩니다.');
 if(message.stop_reason==='refusal')throw Error('Claude가 이 사진 판독을 거절했습니다. 원본과 기존 기록은 유지됩니다.');
 const text=message.content.filter((b:any)=>b?.type==='text').map((b:any)=>String(b.text)).join('');
 if(!text)throw Error('Claude 응답에 판독 결과가 없습니다. 원본은 유지됩니다.');
 if(message.stop_reason==='max_tokens'){const payload=prefix(text);if(payload===null)throw Error('Claude 응답이 완료되지 않았습니다. 원본은 유지됩니다.');return {payload,truncated:true};}
 if(message.stop_reason!=='end_turn')throw Error('Claude 응답이 완료되지 않았습니다. 원본은 유지됩니다.');
 return {payload:parseModelJSON(text),truncated:false};
}

/**
 * 글자 속성 값을 따옴표 없이 적은 줄(red)을 요청문이 요구한 JSON 글자("red")로 바꾼다. 판독기 정보 valueWire가 있을 때만 한다.
 * Sonnet은 색·종류를 늘 따옴표 없이 적어서, 예전 해석은 그 값을 모두 형식 오류로 버렸다(docs/goal-twenty-first/LOG.md).
 * 값을 만들어 내지 않는다: 글자·목록 아닌 속성, 요청에 값 목록을 고정한 속성, JSON으로 읽히는 값, 깨진 JSON이나 숫자처럼 보이는 값, 목록 밖 낱말은 그대로 둔다. 게임을 모른다.
 */
function plainTextValues(payload:unknown,request:ObservationRequest,definition:PhotoDefinition,identity:ClaudeReaderIdentity):unknown{
 if(identity.valueWire!=='plain-text-v1'||!object(payload)||!Array.isArray(payload.items))return payload;
 const kinds=compactTerraKinds(request,definition,identity.adapterVersion as any);
 return {...payload,items:payload.items.map((item:unknown)=>{
  const kind=object(item)&&Array.isArray(item.a)?kinds[item.k]:undefined;if(!kind)return item;
  return {...(item as object),a:(item as any).a.map((row:unknown)=>{
   const property=object(row)&&typeof row.v==='string'?kind.properties[row.p]:undefined;
   if(!property||(property.type!=='text'&&property.type!=='enum')||observationPropertyValueEnum(request,kind.id,property.id))return row;
   try{JSON.parse((row as any).v);return row;}catch{/* 따옴표 없는 글자일 수 있다 */}
   const text=bareVisibleText((row as any).v)?.trim();
   if(text===undefined)return row;
   if(property.type==='text')return {...(row as object),v:JSON.stringify(text)};
   // 값 목록이 있는 속성(카탄 지형 forest 등, 27회차)은 목록의 글자와 대소문자만 다른 값까지만 받는다. 목록 밖 낱말은 예전처럼 버린다.
   const option=(property.options??[]).find(o=>typeof o==='string'&&o.toLowerCase()===text.toLowerCase());
   return option===undefined?row:{...(row as object),v:JSON.stringify(option)};
  })};
 })};
}

/** 답을 평평한 줄 목록으로: 종류별 양식이면 되돌리고, 양식이 막는 것의 위반을 함께 돌려준다. 상자는 아직 보낸 그대로다. */
function flatPayload(message:unknown,request:ObservationRequest,definition:PhotoDefinition,identity:ClaudeReaderIdentity):{payload:unknown;truncated:boolean;violations:ListWireViolation[]}{
 const values=(payload:unknown)=>plainTextValues(payload,request,definition,identity);
 if(!usesListWire(request,identity)){const flat=claudeResponsePayload(message);return {...flat,payload:values(flat.payload),violations:[]};}
 const counted=identity.listWire===LIST_WIRE_COUNTED,{payload,truncated}=claudeResponsePayload(message,text=>byKindPrefix(text,counted));
 const flat=flattenByKind(payload,compactTerraKinds(request,definition,identity.adapterVersion as any),{counted,partial:truncated});
 return {...flat,payload:values(flat.payload),truncated};
}
export function decodeClaudeGameObservation(message:unknown,request:ObservationRequest,definition:PhotoDefinition,transforms:PhotoTransform[]=[],identity:ClaudeReaderIdentity=CLAUDE_IDENTITY,size:{width:number;height:number}=request.images[0]){
 const {payload,truncated,violations}=flatPayload(message,request,definition,identity);
 const decoded=decodeTerraPayload(pixelBoxes(request,identity)?pixelBoxPayload(payload,size):payload,request,definition,transforms,identity.adapterVersion,message,truncated);
 decoded.hostedWire.deferred.push(...violations);
 return decoded;
}

/** 두 답에서 앞 답을 그대로 두고, 앞 답이 놓친 물건의 줄만 뒤 답에서 더한 하나의 답으로 해석한다. 원래 답 둘 다 남긴다. */
export function decodeMergedClaudeReads(messages:readonly unknown[],request:ObservationRequest,definition:PhotoDefinition,transforms:PhotoTransform[],identity:ClaudeReaderIdentity,size:{width:number;height:number}){
 const parts=messages.map(m=>flatPayload(m,request,definition,identity)),itemsOf=(p:unknown)=>object(p)&&Array.isArray(p.items)?p.items as unknown[]:null;
 if(parts.some(p=>!itemsOf(p.payload)))throw Error('Claude 응답에 판독 결과가 없습니다. 원본은 유지됩니다.');
 // 묶음 줄의 개수는 종류별 양식에서만 합치기에 넘긴다. 예전 양식의 답은 예전과 똑같이 합쳐진다.
 const counts=usesListWire(request,identity);
 // 글자 값을 받는 판독기는 색을 색 낱말로 견준다(brown과 갈색은 같은 색, 모르는 낱말은 모르는 색). 아니면 예전처럼 적힌 글자 그대로 견준다.
 const words=identity.valueWire==='plain-text-v1';
 const runs=messages.map((m,run)=>{const decoded=decodeClaudeGameObservation(m,request,definition,transforms,identity,size),units=decoded.hostedWire.physicalUnits??{};
  return decoded.raw.observations.map((o):ReadItem&{run:number;index:number}=>{
   const colour=Object.entries(o.properties).find(([id,v])=>/color/i.test(id)&&v.state==='observed')?.[1];
   return {id:run+':'+o.ref,run,index:Number(o.ref.split('-')[1])-1,kind:o.componentId,color:colour?.state==='observed'&&typeof colour.value==='string'?words?colourName(colour.value):colour.value.trim().toLowerCase():null,box:o.bbox,...(counts&&units[o.ref]==='group'&&typeof o.quantity==='number'&&o.quantity>=2?{count:o.quantity}:{})};});});
 const merged=mergeReads(runs),first=itemsOf(parts[0].payload)!;
 // 앞 답의 줄 가운데 합치기가 남긴 것(예전 양식은 전부)에, 뒤 답에서 더할 줄을 붙인다. 앞 답에서 어떤 관측도 되지 못한 줄은 그대로 둔다.
 const droppedFirst=new Set(runs[0].filter(i=>!merged.includes(i)).map(i=>i.index));
 const payload={...(parts[0].payload as object),items:[...first.filter((_,index)=>!droppedFirst.has(index)),...merged.filter(i=>i.run>0).map(i=>itemsOf(parts[i.run].payload)![i.index])].slice(0,512)};
 const decoded=decodeTerraPayload(pixelBoxPayload(payload,size),request,definition,transforms,identity.adapterVersion,{type:'merged-reads',messages},parts.every(p=>p.truncated));
 // 줄 번호는 합친 뒤 달라지므로, 위반은 몇 번째 답의 것인지와 함께 남긴다.
 decoded.hostedWire.deferred.push(...parts.flatMap((p,run)=>p.violations.map(v=>({...v,ref:'read-'+(run+1)+':'+v.ref}))));
 return decoded;
}

export function extractAnthropicKey(value:string):string{
 const source=value.trim().replace(/^﻿/,'');let token:unknown=source;
 if(source.startsWith('{')){let parsed:unknown;try{parsed=JSON.parse(source);}catch{throw Error('Anthropic 인증 형식을 확인하세요.');}if(!object(parsed)||Object.keys(parsed).length!==1||!['ANTHROPIC_API_KEY','api_key','apiKey'].includes(Object.keys(parsed)[0]))throw Error('Anthropic 인증 형식을 확인하세요.');token=Object.values(parsed)[0];}
 else{const named=source.match(/^([^:=\n]+)\s*[:=\n]\s*([^\n]+)$/);if(named){if(!['ANTHROPIC','ANTHROPICKEY','ANTHROPICAPI','ANTHROPICAPIKEY','CLAUDE','CLAUDEAPIKEY'].includes(named[1].replace(/[ _-]/g,'').toUpperCase()))throw Error('Anthropic 인증 형식을 확인하세요.');token=named[2].trim();}}
 if(typeof token==='string'&&['"',"'",'`'].includes(token[0])&&token.at(-1)===token[0])token=token.slice(1,-1);
 if(typeof token!=='string'||!/^sk-ant-[A-Za-z0-9_-]{16,}$/.test(token))throw Error('Anthropic 인증 형식을 확인하세요.');
 return token;
}
async function configuredKey(){const file=process.env.KEEPBOARD_ANTHROPIC_API_KEY_FILE;return extractAnthropicKey(file?await readFile(file,'utf8'):process.env.ANTHROPIC_API_KEY??'');}

export class ClaudeGameReader{
 readonly identity:ClaudeReaderIdentity;
 constructor(private readonly config:{key?:()=>Promise<string>;fetch?:typeof fetch;identity?:ClaudeReaderIdentity}={}){this.identity=config.identity??CLAUDE_IDENTITY;}
 async status(){let available=!!this.config.key||!!process.env.ANTHROPIC_API_KEY;const file=process.env.KEEPBOARD_ANTHROPIC_API_KEY_FILE;if(file&&!this.config.key){try{available=(await stat(file)).isFile();}catch{available=false;}}
  return {kind:this.identity.kind,available,cloudSupported:true as const,identity:available?this.identity:null,...(!available?{reason:'서버에 Claude 게임 사진 판독용 키가 연결되지 않았습니다.'}:{})};}
 private async invoke(request:ObservationRequest,image:Buffer,mimeType:string,body:ReturnType<typeof buildClaudeGameBody>,onRows?:ObservationProgressCallback){
  if(request.images.length!==1||createHash('sha256').update(image).digest('hex')!==request.images[0].sha256||!['image/jpeg','image/png','image/webp'].includes(mimeType))throw Error('고정한 원본 사진을 확인하세요.');
  const timings:Record<string,number>={},mark=(name:string)=>{if(timings[name]===undefined)timings[name]=Date.now();onRows?.(0,{timings:{...timings}});};
  const client=new Anthropic({apiKey:await (this.config.key??configuredKey)(),maxRetries:this.identity.automaticRetries,timeout:this.identity.timeoutMs,...(this.config.fetch?{fetch:this.config.fetch}:{})});
  const start=performance.now();mark('providerRequestAt');
  let message:Anthropic.Message;
  try{
   // Streaming avoids HTTP timeouts at this max_tokens; only the final message is decoded.
   const stream=client.messages.stream(body);stream.on('text',()=>mark('firstChunkAt'));message=await stream.finalMessage();
  }catch(error){
   if(error instanceof Anthropic.APIError)throw Error(`Claude 판독 요청이 실패했습니다 (${error.status??'연결'}). 원본과 기존 기록은 유지됩니다.`);
   throw error;
  }
  mark('providerHttpAt');
  if(message.model!==this.identity.model)throw Error('고정한 Claude 모델과 응답이 다릅니다.');
  return {native:message as unknown,timings:{...timings,readerMs:performance.now()-start}};
 }
 async read(request:ObservationRequest,definition:PhotoDefinition,image:Buffer,mimeType:string,transforms:PhotoTransform[]=[],onRows?:ObservationProgressCallback){
  const sent:SentPhoto=pixelBoxes(request,this.identity)?await sentPhoto(image,mimeType):{data:image,mimeType,...request.images[0]};
  const ask=()=>this.invoke(request,image,mimeType,buildClaudeGameBody(request,definition,sent.data,sent.mimeType,this.identity,sent),onRows);
  if(pixelBoxes(request,this.identity)&&this.identity.reads===2){
   // 같은 요청 둘을 동시에 보낸다. 재시도가 아니다: 하나가 실패하면 나머지 하나만 쓰고, 둘 다 실패하면 실패다.
   const both=await Promise.allSettled([ask(),ask()]),done=both.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);
   if(!done.length)throw (both[0] as PromiseRejectedResult).reason;
   const decodeStartedAt=Date.now(),usable=done.flatMap(r=>{try{decodeClaudeGameObservation(r.native,request,definition,transforms,this.identity,sent);return [r.native];}catch{return [];}});
   if(!usable.length)decodeClaudeGameObservation(done[0].native,request,definition,transforms,this.identity,sent);
   const decoded=usable.length===1?decodeClaudeGameObservation(usable[0],request,definition,transforms,this.identity,sent):decodeMergedClaudeReads(usable,request,definition,transforms,this.identity,sent);
   const timings={...done[0].timings,readerMs:Math.max(...done.map(r=>r.timings.readerMs)),readsCompleted:usable.length,decodeStartedAt,readerDoneAt:Date.now()};
   onRows?.(decoded.raw.observations.length,{timings});
   return {...decoded,timings};
  }
  const read=await ask();
  const decodeStartedAt=Date.now(),decoded=decodeClaudeGameObservation(read.native,request,definition,transforms,this.identity,sent);
  onRows?.(decoded.raw.observations.length,{timings:{...read.timings,decodeStartedAt,readerDoneAt:Date.now()}});
  return {...decoded,timings:{...read.timings,decodeStartedAt,readerDoneAt:Date.now()}};
 }
 async readCatanScene(_request:ObservationRequest,_definition:PhotoDefinition,_session:Session,_pack:GamePack,_evidence:Evidence[],_image:Buffer,_mimeType:string):Promise<never>{
  throw Error('Claude 판독기는 카탄 전용 장면 판독을 아직 지원하지 않습니다. 자동 대체하지 않습니다.');
 }
}
