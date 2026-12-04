import sharp from 'sharp';
import type {ObservationRequest} from '../../shared/lightweightRecognition';
import {photoMapFor} from '../../shared/photoMapProjection';
/**
 * 상자 전용 읽기의 좌표 약속(19회차): 정규화 좌표 대신 보낸 사진의 픽셀 [x1,y1,x2,y2]로 묻고, 답을 기존 0~1000 순서로 바꾼다.
 * 판독기 정보(boxWire)에 고정되므로 예전 응답은 예전 방식 그대로 다시 읽힌다.
 */
/** 모델이 줄이지 않고 보는 한도. 넘으면 픽셀 좌표의 기준이 달라지므로 먼저 줄여서 보낸다. */
export const MAX_LONG_EDGE=2576,MAX_VISUAL_TOKENS=4784;
const tokens=(w:number,h:number)=>Math.ceil(w/28)*Math.ceil(h/28),fits=(w:number,h:number)=>Math.max(w,h)<=MAX_LONG_EDGE&&tokens(w,h)<=MAX_VISUAL_TOKENS;
export interface SentPhoto {data:Buffer;mimeType:string;width:number;height:number}
/** 보낼 크기: 한도 안이면 그대로, 넘으면 비율을 지켜 줄인다. */
export function sentPhotoSize(width:number,height:number){
 if(fits(width,height))return {width,height};
 const long=Math.max(width,height);
 for(let edge=Math.min(long-1,MAX_LONG_EDGE);edge>1;edge--){const w=Math.max(1,Math.round(width*edge/long)),h=Math.max(1,Math.round(height*edge/long));if(fits(w,h))return {width:w,height:h};}
 return {width:1,height:1};
}
/** 화면에 보이는 방향(EXIF 회전 반영)으로 세우고 한도 안으로 줄인 사진. 손댈 것이 없으면 원본 바이트 그대로다. */
export async function sentPhoto(image:Buffer,mimeType:string):Promise<SentPhoto>{
 const meta=await sharp(image).metadata(),turned=(meta.orientation??1)!==1,swap=(meta.orientation??1)>=5;
 const width=swap?meta.height!:meta.width!,height=swap?meta.width!:meta.height!,size=sentPhotoSize(width,height);
 if(!turned&&size.width===width&&size.height===height)return {data:image,mimeType,width,height};
 return {data:await sharp(image).rotate().resize({...size,fit:'fill'}).jpeg({quality:92}).toBuffer(),mimeType:'image/jpeg',...size};
}
export const BOX_SENTENCE='Box each whole object as b:[ymin,xmin,ymax,xmax] in coordinates 0..1000 with ymin<ymax and xmin<xmax, or b:null when uncertain.';
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);

/** kinds: 요청에 적힌 종류 코드 순서(구성물 ID 정렬 순서). */
/** 픽셀 상자를 쓸 수 있는 요청인지 확인한다. 아니면 어긋난 상자를 주지 않고 실패한다. */
export function checkPixelBoxRequest(prompt:string,request:ObservationRequest,{width,height}:{width:number;height:number}):void{
 if(request.readMode!=='boxes')throw Error('픽셀 상자는 상자 전용 읽기에서만 씁니다.');
 if(!fits(width,height))throw Error('사진을 판독 한도(긴 변 2576px, 28px 칸 4784개) 안으로 줄여서 보내세요.');
 if(!prompt.includes(BOX_SENTENCE))throw Error('상자 좌표 지시문 변환을 확인하세요.');
}
/** 상자 문장. uncertain은 확실하지 않을 때 적는 값이다(예전 양식 b:null, 종류별 양식 b:[]). */
export const pixelBoxSentence=({width,height}:{width:number;height:number},uncertain='b:null')=>`Box each whole object as b:[x1,y1,x2,y2] in whole pixels of this ${width}x${height} photograph (x runs right from 0 to ${width}, y runs down from 0 to ${height}) with x1<x2 and y1<y2, or ${uncertain} when uncertain.`;
export function pixelBoxPrompt(prompt:string,request:ObservationRequest,{width,height}:{width:number;height:number}):string{
 checkPixelBoxRequest(prompt,request,{width,height});
 const kinds=[...request.allowedComponents].sort(),map=photoMapFor(request.gameId),tile=map?kinds.indexOf(map.tileComponentId):-1,grouped=tile<0?[]:(map!.groupedComponentIds??[]).map(id=>kinds.indexOf(id)).filter(k=>k>=0);
 return prompt.replace(BOX_SENTENCE,pixelBoxSentence({width,height}))
  +'\nWork through the kinds one at a time in the order of their codes k. List every visible object of that kind across the whole photograph, including edges, overlapped objects and small pieces, before starting the next kind. Many similar objects still get one row each. After the last kind, check once more for kinds with visible objects not yet listed and add them. Do not stop early and do not list only examples.'
  +(grouped.length?`\nOnly for kinds k=${JSON.stringify(grouped)}: objects of the same colour and type lying on the same tile (an object of kind k=${tile}) are written as ONE row with u=g, q=the visible count and a box around just those objects. Objects on another tile, of another colour or of another type are separate rows, and objects that are not on any tile get one row each. This replaces the one-row-per-object rule for these kinds only.`:'');
}
/** 답의 픽셀 상자를 [ymin,xmin,ymax,xmax] 0~1000으로. 사진 밖으로 2%까지 나간 값만 끝에 맞추고, 나머지 이상한 값은 그대로 둬 해석기가 거른다. */
export function pixelBoxPayload(payload:unknown,{width,height}:{width:number;height:number}):unknown{
 if(!record(payload)||!Array.isArray(payload.items))return payload;
 const fit=(v:number,max:number)=>v<0&&v>=-max*0.02?0:v>max&&v<=max*1.02?max:v;
 return {...payload,items:payload.items.map((item:unknown)=>{
  if(!record(item)||!Array.isArray(item.b)||item.b.length!==4||!item.b.every(v=>typeof v==='number'&&Number.isFinite(v)))return item;
  const [x1,y1,x2,y2]=item.b as number[];
  return {...item,b:[fit(y1,height)/height*1000,fit(x1,width)/width*1000,fit(y2,height)/height*1000,fit(x2,width)/width*1000]};
 })};
}
