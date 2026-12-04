import type {ObservationBox} from './lightweightRecognition';
/**
 * 같은 사진을 여러 번 읽은 결과를 합친다(사용자 결정 2026-12-03). 같은 물건은 앞선 판독 것을 남기고, 한쪽만 본 물건은 더한다.
 * 같은 종류이고 색이 다르지 않으며 상자가 겹친 비율(교집합/합집합)이 0.4 이상이면 같은 물건이다. 한 판독의 물건 하나는 하나와만 짝짓는다.
 * 묶음 줄(20회차 보정 1): 한 판독의 묶음 줄(개수 2 이상)과, 그 판독이 따로 적지 않은 다른 판독의 낱개 줄들이 같은 종류(색이 다르지 않음)이고
 * 낱개 줄의 가운데가 묶음 상자 안이면 같은 물건이다. 낱개가 개수 이상이면 낱개들을 남기고 묶음을 버리고, 모자라면 묶음을 남기고 그 낱개들을 버린다.
 * 개수(count)를 주지 않은 줄은 예전과 똑같이 합쳐진다.
 * 게임·칸을 모른다.
 */
export interface ReadItem {id:string;kind:string|null;color:string|null;box:ObservationBox|null;/** 한 줄이 나타내는 물건 수. 2 이상이면 묶음 줄, 없으면 낱개다. */count?:number}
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
 // seen: 그 줄을 본 판독들. 묶음을 적은 판독이 따로도 적은 낱개는 그 묶음과 다른 물건이다.
 const out:T[]=[...(runs[0]??[])],seen:Set<number>[]=out.map(()=>new Set([0]));
 runs.slice(1).forEach((run,r)=>{
  const pairs=run.flatMap((item,i)=>out.flatMap((kept,k)=>{const s=likeness(kept,item);return s===null?[]:[{i,k,s}];})).sort((a,b)=>b.s-a.s||a.k-b.k||a.i-b.i);
  const usedKept=new Set<number>(),matched=new Set<number>();
  for(const p of pairs)if(!usedKept.has(p.k)&&!matched.has(p.i)){usedKept.add(p.k);matched.add(p.i);seen[p.k].add(r+1);}
  for(const [i,item] of run.entries())if(!matched.has(i)){out.push(item);seen.push(new Set([r+1]));}
 });
 const grouped=(item:ReadItem)=>(item.count??1)>=2,dropped=new Set<number>();
 out.forEach((g,gi)=>{
  const box=g.box;if(!grouped(g)||!box)return;
  const inside=out.flatMap((s,si)=>{
   if(si===gi||dropped.has(si)||grouped(s)||!s.box||s.kind!==g.kind||g.color&&s.color&&g.color!==s.color||[...seen[gi]].some(run=>seen[si].has(run)))return [];
   const x=s.box.x+s.box.width/2,y=s.box.y+s.box.height/2;
   return x>=box.x&&x<=box.x+box.width&&y>=box.y&&y<=box.y+box.height?[si]:[];});
  if(!inside.length)return;
  if(inside.length>=g.count!)dropped.add(gi);else for(const si of inside)dropped.add(si);
 });
 return dropped.size?out.filter((_,i)=>!dropped.has(i)):out;
}
