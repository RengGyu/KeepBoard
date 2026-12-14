import {createHash} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import type {Session,GamePack,Evidence} from '../../shared/types';
import type {GeminiBoxReaderIdentity,ClaudeReaderIdentity,ObservationRequest,PhotoDefinition,ObservationProgressCallback} from '../../shared/lightweightRecognition';
import type {PhotoTransform} from '../../shared/photoGeometry';
import {buildClaudeGameBody,decodeClaudeGameObservation,decodeMergedClaudeReads,CLAUDE_IDENTITY} from './claudeGameReader';
import {sentPhoto,pixelBoxSentence,BOX_SENTENCE,type SentPhoto} from './claudePixelBoxes';
import {extractGeminiKey} from './geminiGameReader';
import {checkGeminiProfile,GEMINI_MODELS,type GeminiProfile} from './geminiProfiles';
import KIND_LOOKS from '../../gamepacks/kind-looks.json';
/**
 * Gemini 상자 판독기 (25회차, docs/goal-twenty-fifth/DESIGN-GEMINI-READER.md).
 * 공통: 요청 문장, 답 양식, 해석은 Claude 상자 판독(종류별 양식 v3, 색·종류 값)의 코드를 그대로 부른다.
 * 여기서 하는 일은 봉투뿐이다: 좌표 문장 한 줄과 스키마의 $ref를 Gemini에 맞게 바꾸고, 모델별 설정(geminiProfiles.ts)을 자리에 넣고,
 * 답의 상자([ymin,xmin,ymax,xmax] 0~1000)를 Claude 해석기가 받는 픽셀 상자로 되돌린다(해석기가 같은 식으로 다시 0~1000으로 바꾼다).
 * 자동 재시도 0, 다른 모델로 자동 대체 없음. 사진은 자르지 않는다. 예전 geminiGameReader.ts(kind gemini-game-observation-v1)는 그대로 둔다.
 */
export type GeminiReadFailure='quota'|'account'|'rejected'|'blocked'|'off-schema'|'empty'|'truncated'|'http'|'network';
/** 실패 까닭을 조용히 넘기지 않는다: 한도(429), 계정(401·403, 선불 잔액 없음 402), 양식 거절(400), 차단, 양식 밖 답, 빈 답, 끊긴 답을 가른다. */
export class GeminiReadError extends Error{
 constructor(readonly failure:GeminiReadFailure,message:string,readonly status?:number){super(message);this.name='GeminiReadError';}
}
const sha=(data:Buffer)=>createHash('sha256').update(data).digest('hex');
const record=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);

/** 설정표의 한 줄을 저장되는 판독기 정보로. */
export function geminiBoxIdentity(profile:GeminiProfile):GeminiBoxReaderIdentity{
 const p=checkGeminiProfile(profile);
 return {kind:'gemini-box-observation-v1',profile:p.id,model:p.model,api:'generateContent',thinkingLevel:p.thinking,mediaResolution:p.media,schemaAt:p.schemaAt,answerKeys:p.answerKeys,split:p.split,reads:p.reads,...(p.listForm==='flat'?{listForm:'flat' as const}:{}),...(p.kindHints?{kindHints:KIND_LOOKS.version}:{}),...(p.scene==='whole'?{scene:'whole' as const}:{}),
  boxWire:'norm-yxyx-1000',listWire:'by-kind-single-v3',valueWire:'plain-text-v1',adapterVersion:CLAUDE_IDENTITY.adapterVersion,maxOutputTokens:p.maxOutputTokens,timeoutMs:p.timeoutMs,automaticRetries:0};
}
/** 저장된 판독기 정보를 설정으로 되돌린다(저장된 세션을 그 값 그대로 다시 읽기 위해). */
export function geminiProfileOf(identity:GeminiBoxReaderIdentity):GeminiProfile{
 // 생김새 문장은 판이 같을 때만 같은 요청이 된다. 다른 판으로 저장된 세션은 조용히 새 문장으로 읽지 않는다.
 if(identity.kindHints!==undefined&&identity.kindHints!==KIND_LOOKS.version)throw Error('저장된 Gemini 설정의 생김새 문장 판이 지금 것과 다릅니다: '+identity.kindHints);
 return checkGeminiProfile({id:identity.profile,model:identity.model,thinking:identity.thinkingLevel,media:identity.mediaResolution,schemaAt:identity.schemaAt,answerKeys:identity.answerKeys,split:identity.split,reads:identity.reads,listForm:identity.listForm??'by-kind',kindHints:identity.kindHints!==undefined,scene:identity.scene??'selected',maxOutputTokens:identity.maxOutputTokens,timeoutMs:identity.timeoutMs});
}
/** 공통 요청·해석에 쓰는 Claude 판독기 정보: 양식과 값 받기는 이 판독기 정보의 것, 나머지는 기본 Claude 판독의 것. */
export function commonFormIdentity(identity:GeminiBoxReaderIdentity):ClaudeReaderIdentity{
 const {reads:_reads,readingHints:_hints,...base}=CLAUDE_IDENTITY;
 return {...base,boxWire:'pixel-xyxy-v2',listWire:identity.listWire,valueWire:identity.valueWire,adapterVersion:identity.adapterVersion};
}

/** Gemini 기본 형식의 상자 문장. 낱말은 앱의 예전 상자 문장과 같고, 모를 때 적는 값만 종류별 양식에 맞춘다. */
export const GEMINI_BOX_SENTENCE=BOX_SENTENCE.replace('b:null','b:[]');
const NATIVE_BOX_SENTENCE=GEMINI_BOX_SENTENCE.replace('as b:[','as box_2d:[').replace('or b:[]','or box_2d:[]');
/** 26회차: 종류별 양식(by-kind-single-v3)의 마지막 문단과 답 모양 문장. 평평한 양식은 이 둘을 바꾼다. */
const BY_KIND_RETURN='Return only JSON {"v":4,"kinds":{"k0":[...],"k1":[...],...}}: one key "k"+code for every allowed kind, in code order, each holding the rows of that kind. Every key is required; a kind with no visible object has an empty list [].';
const BY_KIND_ORDER='Fill the keys one at a time in the order of their codes k. For each kind, list every visible object of that kind across the whole photograph, including edges, overlapped objects and small pieces. Many similar objects still get one row each. Before closing a list, look over the whole photograph once more for objects of that kind: a closed list cannot be reopened. A list is empty only when no object of that kind is visible anywhere in the photograph. Do not stop early and do not list only examples.';
const FLAT_RETURN='Return only JSON {"v":4,"rows":[...]}: one flat list of rows for the whole photograph; each row is about one kind, named by its code k. The list is empty only when no allowed object is visible anywhere in the photograph.';
const FLAT_ORDER='Scan the photograph from the top left to the bottom right and write one row for each visible piece as you reach it, whatever its kind; every row names exactly one kind in k. Many similar pieces still get one row each. Before finishing, look over the whole photograph once more, especially its edges and small pieces, and add a row for every piece not yet written. Do not stop early and do not list only examples.';
/** 26회차 덧붙임 1: 공개 장면 요청의 첫 문장("…, selected area X (partition).")과, 맨 끝에 두는 문장. */
const SELECTED_AREA=/^Observe this (\S+) photograph, selected area [^.]+ \([a-z_]+\)\./;
const WHOLE_SCENE_LAST='The scene is every area listed above, not one selected area: include the objects of all those areas, wherever they lie in the photograph.';
/** 생김새 한 줄씩(gamepacks/kind-looks.json). 요청의 종류 코드 순서(정렬한 종류 id)대로. 문장이 없는 종류가 있으면 실패한다. */
export function kindLooksSentence(gameId:string,kindIds:readonly string[]):string{
 const game=(KIND_LOOKS.games as Record<string,Record<string,string>>)[gameId];
 const parts=kindIds.map((id,k)=>{const s=game?.[id];if(!s)throw Error(`생김새 문장이 없는 종류입니다: ${gameId}/${id}`);return `k${k} ${s}`;});
 return 'How each kind looks: '+parts.join('; ')+'.';
}
const once=(text:string,from:string,to:string)=>{if(text.split(from).length!==2)throw Error('Gemini 요청 문장 변환을 확인하세요: '+from.slice(0,40));return text.replace(from,to);};
/** 종류별 양식의 $ref를 그 자리에 풀어 쓴다(뜻은 같다). */
function inlineRefs(schema:any):any{
 const defs=schema.$defs??{},{$defs:_d,...rest}=schema;
 const walk=(v:any):any=>Array.isArray(v)?v.map(walk):record(v)?(typeof v.$ref==='string'?walk(structuredClone(defs[v.$ref.replace('#/$defs/','')]??(()=>{throw Error('Gemini 답 양식 변환을 확인하세요.');})())):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x)]))):v;
 const out=walk(rest);if(JSON.stringify(out).includes('"$ref"'))throw Error('Gemini 답 양식 변환을 확인하세요.');
 return out;
}
/** 줄 모양을 Gemini 기본 칸으로: b → box_2d, 맨 앞에 label(보이는 대로의 짧은 이름). */
function nativeRows(schema:any):any{
 const walk=(v:any):any=>{
  if(Array.isArray(v))return v.map(walk);if(!record(v))return v;
  if(record(v.properties)&&record(v.properties.b)&&Array.isArray(v.required)&&v.required.includes('b')){
   const {b,...others}=v.properties;
   return {...v,properties:{label:{type:'string'},box_2d:walk(b),...Object.fromEntries(Object.entries(others).map(([k,x])=>[k,walk(x)]))},required:['label','box_2d',...v.required.filter((k:string)=>k!=='b')]};
  }
  return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x)]));
 };
 return walk(schema);
}
/**
 * 기본 Claude 요청 본문을 Gemini 요청으로 바꾼다. kind가 있으면 그 종류 하나만 묻는 요청이다(종류별로 나눠 묻기).
 * 바꾸는 것: 상자 문장 한 줄, 답 양식의 $ref 풀기, (native면) 칸 이름, (kind면) 그 종류만 답하라는 한 문장. 그 밖의 글자는 그대로다.
 */
export function buildGeminiBoxBody(claudeBody:ReturnType<typeof buildClaudeGameBody>,sent:{width:number;height:number},profile:GeminiProfile,kind?:number,looks?:string){
 const content=claudeBody.messages[0].content,img=content.find((c:any)=>c.type==='image') as any,textBlock=content.find((c:any)=>c.type==='text') as any;
 if(profile.kindHints!==!!looks)throw Error('Gemini 생김새 문장 설정과 요청을 확인하세요.');
 const flat=profile.listForm==='flat';
 let text=once(textBlock.text,pixelBoxSentence(sent,'b:[]'),profile.answerKeys==='native'||flat?NATIVE_BOX_SENTENCE:GEMINI_BOX_SENTENCE);
 let schema=inlineRefs(structuredClone(claudeBody.output_config.format.schema));
 if(flat){
  // 26회차 평평한 양식: 종류별 칸 대신 한 목록, 줄마다 종류 코드 k와 상자 box_2d. 마지막 지시는 맨 끝에 둔다.
  const area=text.includes('Each row has exactly q,b,f,a,x,ar.');
  text=once(text,BY_KIND_RETURN,FLAT_RETURN);
  text=once(text,area?'Each row has exactly q,b,f,a,x,ar.':'Each row has exactly q,b,f,a,x.','Each row has exactly k,box_2d,q,f,a,x'+(area?',ar':'')+'. k is the numeric code of the kind of the piece.');
  text=once(text,'put the number of visible pieces in q; b surrounds just those pieces.','put the number of visible pieces in q; box_2d surrounds just those pieces.');
  text=once(text,'\n'+BY_KIND_ORDER,'')+'\n'+(looks?looks+'\n':'')+FLAT_ORDER;
  const lists=schema.properties?.kinds?.properties;if(!record(lists))throw Error('Gemini 평평한 답 양식 변환을 확인하세요.');
  const codes=Object.keys(lists).map(k=>Number(k.slice(1))),rows=Object.values(lists).map((l:any)=>l.items);
  if(codes.some((c,i)=>c!==i)||rows.some(r=>JSON.stringify(r)!==JSON.stringify(rows[0]))||!record(rows[0]?.properties?.b))throw Error('Gemini 평평한 답 양식: 종류마다 줄 모양이 같아야 합니다.');
  const {b,...others}=rows[0].properties,flatRow={...rows[0],properties:{k:{type:'integer',enum:codes},box_2d:b,...others},required:['k','box_2d',...rows[0].required.filter((x:string)=>x!=='b')]};
  const {kinds:_k,...props}=schema.properties;
  schema={...schema,properties:Object.fromEntries(Object.entries(props).flatMap(([key,v])=>key==='v'?[[key,v],['rows',{type:'array',items:flatRow}]]:[[key,v]])),required:schema.required.map((r:string)=>r==='kinds'?'rows':r)};
 }else if(looks)text=once(text,'\n'+BY_KIND_ORDER,'\n'+looks+'\n'+BY_KIND_ORDER);
 if(profile.scene==='whole'){
  if(!SELECTED_AREA.test(text)||!text.includes('This is one public scene across these existing areas: '))throw Error('Gemini 전체 장면 요청은 공개 장면 읽기에만 씁니다.');
  text=text.replace(SELECTED_AREA,'Observe this $1 photograph: the whole photographed scene, every area listed below.')+'\n'+WHOLE_SCENE_LAST;
 }
 if(profile.answerKeys==='native'){
  const area=text.includes('Each row has exactly q,b,f,a,x,ar.');
  text=once(text,area?'Each row has exactly q,b,f,a,x,ar.':'Each row has exactly q,b,f,a,x.','Each row has exactly label,box_2d,q,f,a,x'+(area?',ar':'')+'. label is a short plain description of the piece as it looks (for example its colour and shape).');
  text=once(text,'put the number of visible pieces in q; b surrounds just those pieces.','put the number of visible pieces in q; box_2d surrounds just those pieces.');
  schema=nativeRows(schema);
 }
 if(kind!==undefined){
  const key='k'+kind,lists=schema.properties?.kinds?.properties;if(!record(lists)||!lists[key])throw Error('Gemini 종류별 요청의 종류 코드를 확인하세요.');
  schema.properties.kinds={...schema.properties.kinds,properties:{[key]:lists[key]},required:[key]};
  text+=`\nThis request covers only kind k=${kind}. Write the rows of that kind in the single key "${key}" and leave every other kind out: the other kinds are listed by separate requests about the same photograph. This replaces the rule that every key is required.`;
 }
 const perPart=profile.media==='ULTRA_HIGH';
 return {contents:[{role:'user',parts:[{inlineData:{mimeType:img.source.media_type as string,data:img.source.data as string},...(perPart?{mediaResolution:{level:'MEDIA_RESOLUTION_ULTRA_HIGH'}}:{})},{text}]}],
  generationConfig:{candidateCount:1,maxOutputTokens:profile.maxOutputTokens,...(profile.thinking==='OFF'?{}:{thinkingConfig:{thinkingLevel:profile.thinking}}),...(perPart?{}:{mediaResolution:'MEDIA_RESOLUTION_HIGH'}),
   ...(profile.schemaAt==='responseFormat'?{responseFormat:{text:{mimeType:'APPLICATION_JSON',schema}}}:{responseMimeType:'application/json',responseJsonSchema:schema})}};
}
export type GeminiBoxBody=ReturnType<typeof buildGeminiBoxBody>;

export interface GeminiUsage {input:number;output:number;thinking:number}
/** 응답에서 답 글자와 쓴 토큰을 꺼낸다. 차단·끊김·빈 답은 까닭을 달아 실패한다. */
export function geminiAnswerText(native:unknown):{text:string;usage:GeminiUsage;finishReason:string}{
 const n=record(native)?native:{},u=record(n.usageMetadata)?n.usageMetadata:{};
 const usage={input:Number(u.promptTokenCount??0),output:Number(u.candidatesTokenCount??0)+Number(u.thoughtsTokenCount??0),thinking:Number(u.thoughtsTokenCount??0)};
 if(record(n.promptFeedback)&&n.promptFeedback.blockReason)throw new GeminiReadError('blocked','Gemini가 이 사진 판독을 막았습니다 ('+String(n.promptFeedback.blockReason)+'). 원본과 기존 기록은 유지됩니다.');
 const candidate=Array.isArray(n.candidates)?n.candidates[0]:undefined,finishReason=String(record(candidate)?candidate.finishReason??'NONE':'NONE');
 if(finishReason==='MAX_TOKENS')throw new GeminiReadError('truncated','Gemini 응답이 출력 한도에서 끊겼습니다. 원본은 유지됩니다.');
 if(finishReason!=='STOP')throw new GeminiReadError('blocked','Gemini 응답이 완료되지 않았습니다 ('+finishReason+'). 원본은 유지됩니다.');
 const parts=record(candidate)&&record(candidate.content)&&Array.isArray(candidate.content.parts)?candidate.content.parts:[];
 const text=parts.filter((p:any)=>record(p)&&p.thought!==true&&typeof p.text==='string').map((p:any)=>p.text).join('');
 if(!text.trim())throw new GeminiReadError('empty','Gemini 응답에 판독 결과가 없습니다. 원본은 유지됩니다.');
 return {text,usage,finishReason};
}
/**
 * Gemini 답(한 요청 또는 종류별 요청 여럿)을 공통 해석기가 받는 답으로 바꾼다: 종류별 답은 한 답으로 잇고, native 칸은 압축 코드로,
 * 상자 [ymin,xmin,ymax,xmax] 0~1000은 보낸 사진의 픽셀 [x1,y1,x2,y2]로. 양식 밖 답은 고치지 않고 실패한다.
 */
export function commonFormPayload(texts:readonly string[],sent:{width:number;height:number},profile:GeminiProfile,kinds?:readonly number[]):unknown{
 if(profile.listForm==='flat')return flatPayload(texts,sent,kinds);
 const answers=texts.map(text=>{let v:unknown;try{v=JSON.parse(text);}catch{throw new GeminiReadError('off-schema','Gemini 답이 정한 양식(JSON)이 아닙니다. 원본은 유지됩니다.');}
  if(!record(v)||!record(v.kinds)||Object.values(v.kinds).some(list=>!Array.isArray(list)))throw new GeminiReadError('off-schema','Gemini 답이 정한 양식(종류별 목록)이 아닙니다. 원본은 유지됩니다.');return v;});
 const row=(r:unknown)=>{
  if(!record(r))return r;
  let out:Record<string,any>=r;
  if(profile.answerKeys==='native'){const {label:_label,box_2d,...rest}=r;out={b:box_2d,...rest};}
  const b=out.b;
  if(Array.isArray(b)&&b.length===4&&b.every(n=>typeof n==='number'&&Number.isFinite(n))){const [y1,x1,y2,x2]=b as number[];out={...out,b:[x1/1000*sent.width,y1/1000*sent.height,x2/1000*sent.width,y2/1000*sent.height]};}
  return out;
 };
 const lists:Record<string,unknown[]>={};
 if(kinds){
  if(kinds.length!==answers.length)throw Error('Gemini 종류별 답의 수를 확인하세요.');
  kinds.forEach((k,i)=>{const list=answers[i].kinds['k'+k];if(!Array.isArray(list)||Object.keys(answers[i].kinds).length!==1)throw new GeminiReadError('off-schema','Gemini 종류별 답이 정한 양식이 아닙니다. 원본은 유지됩니다.');lists['k'+k]=list.map(row);});
 }else for(const [k,list] of Object.entries(answers[0].kinds))lists[k]=(list as unknown[]).map(row);
 const {kinds:_k,...others}=answers[0];
 return {...others,kinds:lists};
}
const toPixels=(b:unknown,sent:{width:number;height:number})=>{if(Array.isArray(b)&&b.length===4&&b.every(n=>typeof n==='number'&&Number.isFinite(n))){const [y1,x1,y2,x2]=b as number[];return [x1/1000*sent.width,y1/1000*sent.height,x2/1000*sent.width,y2/1000*sent.height];}return b;};
/** 26회차 평평한 답 {"v":4,"rows":[{k,box_2d,…}]}을 종류별 답 {"v":4,"kinds":{"k0":[…],…}}으로 되돌린다. 공통 해석기는 그대로다. 종류 코드가 틀린 줄은 고치지 않고 실패한다. */
function flatPayload(texts:readonly string[],sent:{width:number;height:number},kinds?:readonly number[]):unknown{
 if(texts.length!==1||!kinds)throw Error('Gemini 평평한 답은 요청 하나의 답이어야 합니다.');
 let v:unknown;try{v=JSON.parse(texts[0]);}catch{throw new GeminiReadError('off-schema','Gemini 답이 정한 양식(JSON)이 아닙니다. 원본은 유지됩니다.');}
 if(!record(v)||!Array.isArray(v.rows))throw new GeminiReadError('off-schema','Gemini 답이 정한 양식(평평한 목록)이 아닙니다. 원본은 유지됩니다.');
 const lists:Record<string,unknown[]>=Object.fromEntries(kinds.map(k=>['k'+k,[]]));
 for(const r of v.rows){
  if(!record(r)||!Number.isInteger(r.k)||!kinds.includes(r.k))throw new GeminiReadError('off-schema','Gemini 답 줄의 종류 코드가 정한 양식이 아닙니다. 원본은 유지됩니다.');
  const {k,box_2d,...rest}=r;lists['k'+k].push({b:toPixels(box_2d,sent),...rest});
 }
 const {rows:_rows,...others}=v;
 return {...others,kinds:lists};
}
const messageOf=(model:string,payload:unknown)=>({type:'message',role:'assistant',model,content:[{type:'text',text:JSON.stringify(payload)}],stop_reason:'end_turn',stop_sequence:null});

export interface GeminiExchange {usage:GeminiUsage;ms:number;finishReason:string;kind?:number}
export class GeminiBoxReader{
 readonly identity:GeminiBoxReaderIdentity;
 private readonly profile:GeminiProfile;
 constructor(private readonly config:{profile:GeminiProfile;key?:()=>Promise<string>;fetch?:typeof fetch}){this.profile=checkGeminiProfile(config.profile);this.identity=geminiBoxIdentity(this.profile);}
 async status(){
  const file=process.env.KEEPBOARD_GEMINI_GAME_API_KEY_FILE;let available=!!this.config.key||!!process.env.GEMINI_API_KEY;
  if(file&&!this.config.key){try{available=(await stat(file)).isFile();}catch{available=false;}}
  return {kind:'gemini-box-observation-v1' as const,available,cloudSupported:true as const,identity:available?this.identity:null,...(!available?{reason:'서버에 Gemini 게임 사진 판독용 키가 연결되지 않았습니다.'}:{})};
 }
 /** 전송은 이 함수 하나에 가둔다(지금은 generateContent). */
 private async send(body:GeminiBoxBody,kind?:number):Promise<{text:string}&GeminiExchange>{
  const file=process.env.KEEPBOARD_GEMINI_GAME_API_KEY_FILE,key=this.config.key?await this.config.key():extractGeminiKey(file?await readFile(file,'utf8'):process.env.GEMINI_API_KEY??'');
  const start=performance.now();let response:Response;
  try{response=await (this.config.fetch??fetch)(`https://generativelanguage.googleapis.com/v1beta/models/${this.profile.model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body),signal:AbortSignal.timeout(this.profile.timeoutMs),redirect:'error'});}
  catch(error){if(error instanceof GeminiReadError)throw error;throw new GeminiReadError('network','Gemini 판독 요청이 연결되지 않았습니다. 원본과 기존 기록은 유지됩니다.');}
  if(!response.ok){const s=response.status;throw new GeminiReadError(s===429?'quota':s===401||s===402||s===403?'account':s===400?'rejected':'http',`Gemini 판독 요청이 실패했습니다 (${s}). 원본과 기존 기록은 유지됩니다.`,s);}
  let native:unknown;try{native=await response.json();}catch{throw new GeminiReadError('off-schema','Gemini 응답을 읽지 못했습니다. 원본은 유지됩니다.');}
  return {...geminiAnswerText(native),ms:performance.now()-start,...(kind===undefined?{}:{kind})};
 }
 /** 한 번의 읽기: 요청 하나, 또는 종류별 요청 여럿을 동시에 보내 한 답으로 잇는다. 하나라도 실패하면 이 읽기는 실패다(부분 답 없음). */
 private async once(request:ObservationRequest,definition:PhotoDefinition,sent:SentPhoto){
  const claudeBody=buildClaudeGameBody(request,definition,sent.data,sent.mimeType,commonFormIdentity(this.identity),sent);
  const ids=[...request.allowedComponents].sort(),kinds=ids.map((_,k)=>k),looks=this.profile.kindHints?kindLooksSentence(request.gameId,ids):undefined;
  if(this.profile.split==='by-kind'){
   const answers=await Promise.all(kinds.map(k=>this.send(buildGeminiBoxBody(claudeBody,sent,this.profile,k,looks),k)));
   return {payload:commonFormPayload(answers.map(a=>a.text),sent,this.profile,kinds),exchanges:answers.map(({text:_t,...e})=>e)};
  }
  const answer=await this.send(buildGeminiBoxBody(claudeBody,sent,this.profile,undefined,looks)),{text,...exchange}=answer;
  return {payload:commonFormPayload([text],sent,this.profile,this.profile.listForm==='flat'?kinds:undefined),exchanges:[exchange]};
 }
 async read(request:ObservationRequest,definition:PhotoDefinition,image:Buffer,mimeType:string,transforms:PhotoTransform[]=[],onRows?:ObservationProgressCallback){
  if(request.images.length!==1||sha(image)!==request.images[0].sha256||!['image/jpeg','image/png','image/webp'].includes(mimeType))throw Error('고정한 원본 사진을 확인하세요.');
  if(request.readMode!=='boxes')throw Error('Gemini 상자 판독기는 상자 전용 읽기만 합니다. 자동 대체하지 않습니다.');
  const start=performance.now(),sent=await sentPhoto(image,mimeType),common=commonFormIdentity(this.identity);
  // 두 번 읽기는 같은 요청 둘을 동시에 보낸다. 재시도가 아니다: 하나가 실패하면 나머지 하나만 쓰고, 둘 다 실패하면 실패다(Claude 판독기와 같다).
  const settled=await Promise.allSettled(Array.from({length:this.profile.reads},()=>this.once(request,definition,sent))),done=settled.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);
  if(!done.length)throw (settled[0] as PromiseRejectedResult).reason;
  const messages=done.map(d=>messageOf(this.profile.model,d.payload)),decodeStartedAt=Date.now();
  const decoded=messages.length===1?decodeClaudeGameObservation(messages[0],request,definition,transforms,common,sent):decodeMergedClaudeReads(messages,request,definition,transforms,common,sent);
  const exchanges=done.flatMap(d=>d.exchanges),timings={readerMs:performance.now()-start,readsCompleted:done.length,decodeStartedAt,readerDoneAt:Date.now()};
  onRows?.(decoded.raw.observations.length,{timings});
  // commonForm: 공통 해석기에 넘긴 답 그대로(상자는 보낸 사진의 픽셀). 저장해 두면 Claude 답과 같은 방법으로 다시 해석하고 채점할 수 있다.
  return {...decoded,timings,provider:{exchanges,usage:exchanges.reduce((a,e)=>({input:a.input+e.usage.input,output:a.output+e.usage.output,thinking:a.thinking+e.usage.thinking}),{input:0,output:0,thinking:0}),commonForm:messages}};
 }
 async readCatanScene(_request:ObservationRequest,_definition:PhotoDefinition,_session:Session,_pack:GamePack,_evidence:Evidence[],_image:Buffer,_mimeType:string):Promise<never>{
  throw Error('Gemini 상자 판독기는 카탄 전용 장면 판독을 지원하지 않습니다. 자동 대체하지 않습니다.');
 }
}
export {GEMINI_MODELS};
