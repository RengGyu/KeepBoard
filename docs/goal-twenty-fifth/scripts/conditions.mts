// ROUND 25 (docs/goal-twenty-fifth/PREREG.md): the conditions of the pilot and how one is chosen per model. Shared by read.mts, score.mts and select.mts.
import fs from 'node:fs';import path from 'node:path';
export const HOME=process.env.HOME!,ROOT=path.join(HOME,'KeepBoard-private/round25');
export const MODELS:Record<string,string>={f38:'gemini-3.8-flash',l35:'gemini-3.5-flash-lite',l31:'gemini-3.1-flash-lite',l25:'gemini-2.5-flash-lite'};
/** Pilot photos: the sealed TI4 zone photo and the Agricola development photo. */
export const PILOT=['twilight-imperium-4-3704115','agricola-9104426-large'];
export const ZONE=['agricola-9104426-large','agricola-9315170','sagrada-9690360-large','sagrada-user20190811','space-base-9483035','splendor-duel-9761570-large','splendor-duel-9795357','twilight-imperium-4-3704115'];
export const RECORD_ONLY=['space-base-9713898-large','twilight-imperium-4-3788023-large'];
export type Change={thinking?:'OFF'|'MINIMAL'|'LOW'|'MEDIUM'|'HIGH';media?:'HIGH'|'ULTRA_HIGH';answerKeys?:'compact'|'native';split?:null|'by-kind'};
export interface Condition {code:string;m:string;model:string;factor:'base'|'thinking'|'media'|'keys'|'split'|'combo';change:Change;/** The same request was read in round 24: those answers are used and nothing is sent. */reuse24?:string}
const c=(m:string,tag:string,factor:Condition['factor'],change:Change,reuse24?:string):Condition=>({code:m+'-'+tag,m,model:MODELS[m],factor,change,...(reuse24?{reuse24}:{})});
/** Stage A: the base setting of each model and one change at a time. */
export const STAGE_A:Condition[]=[
 c('f38','B','base',{},'f38'),c('f38','T','thinking',{thinking:'MEDIUM'}),c('f38','R','media',{media:'ULTRA_HIGH'}),c('f38','N','keys',{answerKeys:'native'}),c('f38','S','split',{split:'by-kind'}),
 c('l35','B','base',{}),c('l35','T1','thinking',{thinking:'LOW'}),c('l35','T2','thinking',{thinking:'MEDIUM'}),c('l35','T3','thinking',{thinking:'HIGH'}),c('l35','N','keys',{answerKeys:'native'}),
 c('l31','B','base',{},'l31'),c('l31','T1','thinking',{thinking:'LOW'}),c('l31','T2','thinking',{thinking:'MEDIUM'}),c('l31','T3','thinking',{thinking:'HIGH'}),
 c('l25','B','base',{}),c('l25','T','thinking',{thinking:'HIGH'}),
];
/** Stage B: one combination per model, written by select.mts after stage A (combos.json). */
export function combos():Condition[]{
 const file=path.join(ROOT,'combos.json');if(!fs.existsSync(file))return [];
 return (JSON.parse(fs.readFileSync(file,'utf8')) as {m:string;change:Change}[]).map(x=>c(x.m,'C','combo',x.change));
}
/** 2026-12-13: f38-S read again in new answer folders (user's order: 2 pilot photos, at most 20 requests and 0.50 dollars, retries 0).
 * The 402-rejected f38-S answers are not sent again and stay as not read. Same request as f38-S; not part of STAGE_A, so select.mts is unchanged. */
export const EXTRA:Condition[]=[c('f38','S2','split',{split:'by-kind'})];
export const conditions=()=>[...STAGE_A,...EXTRA,...combos()];
export const condition=(code:string)=>{const found=conditions().find(x=>x.code===code);if(!found)throw Error('unknown condition: '+code);return found;};
/** Where the answers of a condition are. */
export const readDir=(cond:Condition,photo:string,run:number)=>cond.reuse24?path.join(HOME,'KeepBoard-private/round24/reads',photo+'--product-v24'+cond.reuse24+(run===1?'':'--r'+run)):path.join(ROOT,'reads',photo+'--product-v25'+cond.code+(run===1?'':'--r'+run));
