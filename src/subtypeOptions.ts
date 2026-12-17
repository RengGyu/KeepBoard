import table from '../gamepacks/policies/subtype-options.json';
/**
 * 옵션 1(사용자 결정 2026-12-17): 같은 색인데 모양만 다른 말(TI4 함선 등)의 닫힌 하위 종류 목록.
 * 표(gamepacks/policies/subtype-options.json)는 게임 → 구성물 → 속성 → [{value, label}]이다. 이 코드는 게임을 모른다.
 * 화면에서만 쓴다. 판독 요청·촬영 정의·저장된 판독 값은 바꾸지 않는다(서버 코드는 이 파일을 읽지 않는다).
 * "모름"은 표에 적지 않는다. 화면이 항상 맨 앞에 두고, 고르면 그 조각의 값을 빈 글('')로 덮어 값 없음으로 보인다.
 */
export interface SubtypeOption {value:string;label:string}
const games=(table as {games:Record<string,Record<string,Record<string,SubtypeOption[]>>>}).games;
/** 이 게임·종류·속성의 닫힌 목록. 없으면 undefined. */
export function subtypeOptions(gameId:string|undefined,componentId:string|null|undefined,propertyId:string):readonly SubtypeOption[]|undefined{
 if(!gameId||!componentId)return;return games[gameId]?.[componentId]?.[propertyId];
}
/** 이 게임·종류에서 닫힌 목록이 있는 속성 id들. */
export function subtypePropertyIds(gameId:string|undefined,componentId:string|null|undefined):string[]{
 return gameId&&componentId?Object.keys(games[gameId]?.[componentId]??{}):[];
}
export const subtypeGames=()=>Object.keys(games);
const words=(s:string)=>s.toLowerCase().replace(/[^a-z0-9가-힣]+/g,' ').trim();
/**
 * 읽은 글 값에 맞는 목록 값: 낱말이 같으면 그것, 아니면 목록 값을 낱말 단위로 담은 것 중 가장 긴 것("red war sun" → war sun).
 * 어느 것도 아니면 undefined(화면은 "모름"으로 보이고 읽은 글은 그대로 둔다). 목록의 이름표(우리말)와 같은 글도 받는다.
 */
export function matchSubtype(options:readonly SubtypeOption[],value:unknown):SubtypeOption|undefined{
 if(typeof value!=='string'||!value.trim())return;const text=words(value);
 const exact=options.find(o=>words(o.value)===text||o.label===value.trim());if(exact)return exact;
 let best:SubtypeOption|undefined;
 for(const o of options){const w=words(o.value);if((' '+text+' ').includes(' '+w+' ')&&(!best||w.length>words(best.value).length))best=o;}
 return best;
}
/** 목록 값의 우리말 이름(정확히 같을 때만). 부품 이름에 쓴다. */
export function subtypeLabel(gameId:string|undefined,componentId:string|null|undefined,propertyId:string,value:unknown):string|undefined{
 const options=subtypeOptions(gameId,componentId,propertyId);if(!options||typeof value!=='string')return;
 return options.find(o=>o.value===value)?.label;
}
