import Anthropic from '@anthropic-ai/sdk';
import {createHash} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import type {ObservationRequest,PhotoDefinition,ClaudeReaderIdentity,ObservationProgressCallback} from '../../shared/lightweightRecognition';
import type {Evidence,GamePack,Session} from '../../shared/types';
import type {PhotoTransform} from '../../shared/photoGeometry';
import {buildTerraGameBody,completeItemsPrefix,decodeTerraPayload,TERRA_HIGH_IDENTITY} from './terraGameReader';
import {parseModelJSON} from './response';

/**
 * Claude (Anthropic) reader. It sends the same validated Terra v7 prompt and schema, so the
 * request contract, landmark sentences and decoder stay identical; only the provider envelope differs.
 * No automatic model substitution: a refusal or failure keeps the original and existing records.
 */
export const CLAUDE_IDENTITY:ClaudeReaderIdentity={kind:'claude-game-observation-v1',model:'claude-sonnet-5-5',api:'messages',effort:'high',maxOutputTokens:64000,adapterVersion:TERRA_HIGH_IDENTITY.adapterVersion,automaticRetries:0,timeoutMs:285000};

const object=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
// Structured outputs reject these JSON Schema keywords; the decoder already validates the same ranges.
const UNSUPPORTED=new Set(['minimum','maximum','exclusiveMinimum','exclusiveMaximum','multipleOf','minLength','maxLength','minItems','maxItems','uniqueItems','pattern','description']);
export function anthropicSchema(raw:unknown):unknown{
 if(Array.isArray(raw))return raw.map(anthropicSchema);
 if(!object(raw))return raw;
 return Object.fromEntries(Object.entries(raw).filter(([k])=>!UNSUPPORTED.has(k)).map(([k,v])=>[k,k==='properties'&&object(v)?Object.fromEntries(Object.entries(v).map(([p,s])=>[p,anthropicSchema(s)])):anthropicSchema(v)]));
}

export function buildClaudeGameBody(request:ObservationRequest,definition:PhotoDefinition,image:Buffer,mimeType:string,identity:ClaudeReaderIdentity=CLAUDE_IDENTITY){
 const terra=buildTerraGameBody(request,definition,image,mimeType,identity.adapterVersion,{},TERRA_HIGH_IDENTITY) as any;
 const prompt:string=terra.input[0].content.find((c:any)=>c.type==='input_text').text,schema=anthropicSchema(terra.text.format.schema) as Record<string,unknown>;
 return {
  model:identity.model,max_tokens:identity.maxOutputTokens,thinking:{type:'adaptive' as const},
  output_config:{effort:identity.effort,format:{type:'json_schema' as const,schema}},
  messages:[{role:'user' as const,content:[{type:'image' as const,source:{type:'base64' as const,media_type:mimeType as 'image/jpeg'|'image/png'|'image/webp',data:image.toString('base64')}},{type:'text' as const,text:prompt}]}],
 };
}

/** Parsed payload and truncation flag from a final Messages API response. A refusal never becomes facts. */
export function claudeResponsePayload(message:unknown):{payload:unknown;truncated:boolean}{
 if(!object(message)||message.type!=='message'||!Array.isArray(message.content))throw Error('Claude 응답이 완료되지 않았습니다. 원본은 유지됩니다.');
 if(message.stop_reason==='refusal')throw Error('Claude가 이 사진 판독을 거절했습니다. 원본과 기존 기록은 유지됩니다.');
 const text=message.content.filter((b:any)=>b?.type==='text').map((b:any)=>String(b.text)).join('');
 if(!text)throw Error('Claude 응답에 판독 결과가 없습니다. 원본은 유지됩니다.');
 if(message.stop_reason==='max_tokens'){const payload=completeItemsPrefix(text);if(payload===null)throw Error('Claude 응답이 완료되지 않았습니다. 원본은 유지됩니다.');return {payload,truncated:true};}
 if(message.stop_reason!=='end_turn')throw Error('Claude 응답이 완료되지 않았습니다. 원본은 유지됩니다.');
 return {payload:parseModelJSON(text),truncated:false};
}

export function decodeClaudeGameObservation(message:unknown,request:ObservationRequest,definition:PhotoDefinition,transforms:PhotoTransform[]=[],identity:ClaudeReaderIdentity=CLAUDE_IDENTITY){
 const {payload,truncated}=claudeResponsePayload(message);
 return decodeTerraPayload(payload,request,definition,transforms,identity.adapterVersion,message,truncated);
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
  const read=await this.invoke(request,image,mimeType,buildClaudeGameBody(request,definition,image,mimeType,this.identity),onRows);
  const decodeStartedAt=Date.now(),decoded=decodeClaudeGameObservation(read.native,request,definition,transforms,this.identity);
  onRows?.(decoded.raw.observations.length,{timings:{...read.timings,decodeStartedAt,readerDoneAt:Date.now()}});
  return {...decoded,timings:{...read.timings,decodeStartedAt,readerDoneAt:Date.now()}};
 }
 async readCatanScene(_request:ObservationRequest,_definition:PhotoDefinition,_session:Session,_pack:GamePack,_evidence:Evidence[],_image:Buffer,_mimeType:string):Promise<never>{
  throw Error('Claude 판독기는 카탄 전용 장면 판독을 아직 지원하지 않습니다. 자동 대체하지 않습니다.');
 }
}
