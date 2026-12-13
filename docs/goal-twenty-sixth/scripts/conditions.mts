// ROUND 26 (docs/goal-twenty-sixth/PREREG.md): the conditions read in round 26, all with Gemini 3.8 Flash. Shared by read.mts, score.mts, classify.mts.
import path from 'node:path';
export const HOME=process.env.HOME!,ROOT=path.join(HOME,'KeepBoard-private/round26');
export const MODELS:Record<string,string>={f38:'gemini-3.8-flash'};
/** Pilot photos (as round 25): the sealed TI4 zone photo and the Agricola development photo. */
export const PILOT=['twilight-imperium-4-3704115','agricola-9104426-large'];
export const ZONE=['agricola-9104426-large','agricola-9315170','sagrada-9690360-large','sagrada-user20190811','space-base-9483035','splendor-duel-9761570-large','splendor-duel-9795357','twilight-imperium-4-3704115'];
export const RECORD_ONLY=['space-base-9713898-large','twilight-imperium-4-3788023-large'];
export type Change={thinking?:'LOW'|'MEDIUM'|'HIGH';media?:'HIGH'|'ULTRA_HIGH';split?:null|'by-kind';listForm?:'by-kind'|'flat';kindHints?:boolean;scene?:'selected'|'whole'};
export interface Condition {code:string;m:string;model:string;stage:string;change:Change;reuse24?:undefined}
const c=(tag:string,stage:string,change:Change):Condition=>({code:'f38-'+tag,m:'f38',model:MODELS.f38,stage,change});
export const conditions=():Condition[]=>[
 // A+B+C: flat answer list, one looks sentence per kind, ULTRA_HIGH photo resolution. One request per reading.
 c('F1','1',{listForm:'flat',kindHints:true,media:'ULTRA_HIGH'}),
 // 1b: B+C asked kind by kind (one request per kind).
 c('F1s','1b',{split:'by-kind',kindHints:true,media:'ULTRA_HIGH'}),
 // 2: as F1 after the one allowed revision of the looks sentences (kind-looks-v2).
 c('F2','2',{listForm:'flat',kindHints:true,media:'ULTRA_HIGH'}),
 // Addendum 1 (PREREG.md): two diagnostic conditions, each one change from a round 25 condition.
 // U1: f38-R (ULTRA_HIGH) with the whole-scene request instead of the selected area.
 c('U1','A1',{media:'ULTRA_HIGH',scene:'whole'}),
 // TH: the base request with thinking HIGH (round 25 read LOW and MEDIUM).
 c('TH','A1',{thinking:'HIGH'}),
];
export const condition=(code:string)=>{const found=conditions().find(x=>x.code===code);if(!found)throw Error('unknown condition: '+code);return found;};
export const readDir=(cond:Condition,photo:string,run:number)=>path.join(ROOT,'reads',photo+'--product-v26'+cond.code+(run===1?'':'--r'+run));
