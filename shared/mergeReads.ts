import type {ObservationBox} from './lightweightRecognition';
/**
 * 같은 사진을 여러 번 읽은 결과를 합친다(사용자 결정 2026-12-03). 같은 물건은 앞선 판독 것을 남기고, 한쪽만 본 물건은 더한다.
 * 같은 종류이고 색이 다르지 않으며 상자가 겹친 비율(교집합/합집합)이 0.4 이상이면 같은 물건이다. 한 판독의 물건 하나는 하나와만 짝짓는다.
 * 게임·칸을 모른다.
 */
export interface ReadItem {id:string;kind:string|null;color:string|null;box:ObservationBox|null}
export const SAME_OBJECT_OVERLAP=0.4;

const area=(b:ObservationBox)=>b.width*b.height;
function overlap(a:ObservationBox,b:ObservationBox){
 const w=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x),h=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y),s=w>0&&h>0?w*h:0,union=area(a)+area(b)-s;
 return union>0?s/union:0;
}
/** 같은 물건일 때의 점수, 아니면 null. 상자가 둘 다 없으면 종류·색만 본다. */
function likeness(a:ReadItem,b:ReadItem){
 if(a.kind!==b.kind||a.color&&b.color&&a.color!==b.color)return null;
 if(!a.box||!b.box)return !a.box&&!b.box?1:null;
 const s=overlap(a.box,b.box);return s>=SAME_OBJECT_OVERLAP?s:null;
}
export function mergeReads<T extends ReadItem>(runs:readonly (readonly T[])[]):T[]{
 const out:T[]=[...(runs[0]??[])];
 for(const run of runs.slice(1)){
  const pairs=run.flatMap((item,i)=>out.flatMap((kept,k)=>{const s=likeness(kept,item);return s===null?[]:[{i,k,s}];})).sort((a,b)=>b.s-a.s||a.k-b.k||a.i-b.i);
  const usedKept=new Set<number>(),matched=new Set<number>();
  for(const p of pairs)if(!usedKept.has(p.k)&&!matched.has(p.i)){usedKept.add(p.k);matched.add(p.i);}
  out.push(...run.filter((_,i)=>!matched.has(i)));
 }
 return out;
}
