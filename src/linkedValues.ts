import table from '../gamepacks/policies/linked-values.json';
/**
 * 따라 바뀌는 값(2026-12-18, gamepacks/policies/linked-values.json). 예: 카탄 항구 종류를 고르면 교환 비율이 따라 정해진다(일반 3:1, 자원 2:1).
 * 화면 전용이다. 판독 요청·촬영 정의·서버는 이 표를 읽지 않는다.
 */
type Links=Record<string,Record<string,Record<string,string|number>>>;
const games=(table as {games:Record<string,Record<string,Links>>}).games;
const links=(gameId:string|undefined,componentId:string|null|undefined):Links=>gameId&&componentId?games[gameId]?.[componentId]??{}:{};
/** 따로 고르지 않는 속성(다른 속성이 정한다). */
export function linkedTargets(gameId:string|undefined,componentId:string|null|undefined):Set<string>{
 return new Set(Object.values(links(gameId,componentId)).flatMap(t=>Object.keys(t)));
}
/** property를 value로 고를 때 함께 바뀌는 값들. "모름"('')을 고르면 따라 바뀌는 값도 ''(모름). */
export function linkedValues(gameId:string|undefined,componentId:string|null|undefined,property:string,value:string|number):Record<string,string|number>{
 const targets=links(gameId,componentId)[property]??{};
 return Object.fromEntries(Object.entries(targets).flatMap(([t,map])=>{const v=value===''?'':(map as Record<string,string|number>)[String(value)];return v===undefined?[]:[[t,v]];}));
}
/** 고르기 칸에 보일 덧붙임: 예) 일반 항구 → "3:1". 비율 속성(ratio)만 덧붙인다. */
export function linkedSuffix(gameId:string|undefined,componentId:string|null|undefined,property:string,value:string|number):string{
 const r=linkedValues(gameId,componentId,property,value).ratio;return typeof r==='number'?`${r}:1`:'';
}
