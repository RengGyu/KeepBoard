import RULES from '../gamepacks/count-rules.json';
import {colourName} from './colourWords';
/**
 * 규칙 검사(28회차): 읽은 결과를 게임팩의 개수 규칙(gamepacks/count-rules.json)과 견준다. 모델을 쓰지 않는 계산이라 무료이고 늘 같은 답을 낸다.
 * 어긋나도 값을 고치거나 지우지 않는다. "확인 필요"만 돌려준다(실제 판이 규칙과 다르게 놓인 경우가 있었다, 27회차).
 * 값을 모르는 부품(색·종류 없음)은 그 값의 개수에 넣지 않는다.
 */
export interface CountPart {componentId:string|null;count:number;values:Record<string,unknown>}
export interface CountCheck {
 ruleId:string;componentId:string;
 /** 색마다 센 규칙이면 그 색 이름(shared/colourWords의 colourName), 아니면 null. */colour:string|null;
 /** 값마다 센 규칙이면 그 속성과 값. */property:string|null;value:string|null;
 relation:'exactly'|'atMost'|'atLeast';read:number;expected:number;
 /** atLeast일 때 견준 종류들. */sumOf?:readonly string[];
}
interface Rule {id:string;kind:string;exactly?:number|Record<string,number>;atMost?:number;atLeast?:number;perColour?:boolean;perPlayer?:boolean;by?:string;atLeastSumOf?:string[]}
const packs=(RULES as {packs:Record<string,Rule[]>}).packs;
export const hasCountRules=(packId:string)=>!!packs[packId]?.length;

/** playerColours: 이 판의 플레이어 색(colourName). 주면 플레이어마다 세는 규칙(perPlayer)도 본다. */
export function countChecks(packId:string,parts:readonly CountPart[],playerColours:readonly string[]=[]):CountCheck[]{
 const rules=packs[packId]??[],out:CountCheck[]=[];
 const of=(kind:string)=>parts.filter(p=>p.componentId===kind),sum=(xs:readonly CountPart[])=>xs.reduce((n,p)=>n+Math.max(0,p.count),0);
 const colourOf=(p:CountPart)=>typeof p.values.observedColor==='string'?colourName(p.values.observedColor):null;
 const byColour=(kind:string)=>{const m=new Map<string,number>();for(const p of of(kind)){const c=colourOf(p);if(c)m.set(c,(m.get(c)??0)+Math.max(0,p.count));}return m;};
 const base=(rule:Rule)=>({ruleId:rule.id,componentId:rule.kind,colour:null,property:null,value:null});
 for(const rule of rules){
  if(rule.by&&typeof rule.exactly==='object'){
   const expected=rule.exactly,all=of(rule.kind),tally=new Map<string,number>();
   for(const p of all){const v=p.values[rule.by];if(v===undefined||v===null||v==='')continue;tally.set(String(v),(tally.get(String(v))??0)+Math.max(0,p.count));}
   // 모자란 값은 전체 개수가 다 찼을 때만 알린다(사진에 판 일부만 있으면 모든 값이 모자라 보인다). 넘친 값과 목록 밖 값은 늘 알린다.
   const full=sum(all)>=Object.values(expected).reduce((n,x)=>n+x,0);
   for(const v of new Set([...Object.keys(expected),...tally.keys()])){
    const read=tally.get(v)??0,want=expected[v]??0;
    if(read>want||(read<want&&full))out.push({...base(rule),property:rule.by,value:v,relation:'exactly',read,expected:want});
   }
   continue;
  }
  if(rule.perPlayer){
   // 한 플레이어의 말이 통째로 안 읽힌 경우(28회차: 흰 말 0개). 건물이 하나라도 읽힌 판(놓기 뒤)에서만 본다.
   const kinds=rule.atLeastSumOf??[rule.kind],counts=kinds.map(byColour),any=kinds.some(k=>sum(of(k))>0);
   if(any)for(const c of new Set(playerColours)){const read=counts.reduce((n,m)=>n+(m.get(c)??0),0);if(read<(rule.atLeast??1))out.push({...base(rule),colour:c,relation:'atLeast',read,expected:rule.atLeast??1,sumOf:kinds});}
   continue;
  }
  if(rule.atLeastSumOf){
   const have=byColour(rule.kind),others=rule.atLeastSumOf.map(byColour);
   for(const c of new Set(others.flatMap(m=>[...m.keys()]))){
    const need=others.reduce((n,m)=>n+(m.get(c)??0),0),read=have.get(c)??0;
    if(read<need)out.push({...base(rule),colour:c,relation:'atLeast',read,expected:need,sumOf:rule.atLeastSumOf});
   }
   continue;
  }
  const counts:[string|null,number][]=rule.perColour?[...byColour(rule.kind)]:[[null,sum(of(rule.kind))]];
  for(const [colour,read] of counts){
   if(typeof rule.exactly==='number'&&read!==rule.exactly)out.push({...base(rule),colour,relation:'exactly',read,expected:rule.exactly});
   if(rule.atMost!==undefined&&read>rule.atMost)out.push({...base(rule),colour,relation:'atMost',read,expected:rule.atMost});
  }
 }
 return out;
}
