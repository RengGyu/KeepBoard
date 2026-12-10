import table from '../gamepacks/policies/value-labels.json';
import {colourTokens} from './colourWords';
/**
 * 판독 답의 자유 글 값을 화면에서만 우리말로 바꾼다(출시 준비 1단계, 막힌 곳 4). 요청과 저장된 값은 그대로다.
 * 표(gamepacks/policies/value-labels.json)는 게임 → 구성물 → 속성 → {적힌 말: 보일 말}이다. 이 코드는 게임을 모른다.
 * 값이 표의 말과 같거나 그 말을 낱말 단위로 담고 있으면(가장 긴 말 우선) 바꾼다: "small ship" → 함선. 표에 없으면 undefined(적힌 그대로 보인다).
 * 쉼표·빗금·&로 나뉜 값은 조각마다 바꾼다.
 */
const games=(table as {games:Record<string,Record<string,Record<string,Record<string,string>>>>}).games;
const words=(s:string)=>s.toLowerCase().replace(/[^a-z0-9가-힣]+/g,' ').trim();
export function valueLabel(gameId:string|undefined,componentId:string|null|undefined,propertyId:string,value:unknown):string|undefined{
 if(typeof value!=='string'||!gameId||!componentId)return;const entries=games[gameId]?.[componentId]?.[propertyId];if(!entries)return;
 const one=(part:string)=>{const text=' '+words(part)+' ';let best:[string,string]|undefined;
  for(const [from,to] of Object.entries(entries))if(text.includes(' '+words(from)+' ')&&(!best||from.length>best[0].length))best=[from,to];
  return best?.[1];};
 // 값이 여럿이면(쉼표, 빗금, &) 하나씩 바꾼다: "river, forest" → 강, 숲. 표에 없는 조각은 적힌 그대로 둔다.
 const parts=value.split(/\s*[,/&]\s*/).filter(Boolean);
 if(parts.length>1){const mapped=parts.map(one);return mapped.some(Boolean)?parts.map((part,i)=>mapped[i]??part.trim()).join(', '):undefined;}
 return one(value);
}
/** 색을 적은 글에서 색 낱말만 뽑아 우리말로: "orange token" → 주황, "yellow and black" → 노랑·검정. 아는 색 낱말이 없으면 undefined. */
const COLOUR_LABELS:Record<string,string>={yellow:'노랑',white:'흰색',black:'검정',red:'빨강',blue:'파랑',green:'초록',purple:'보라',pink:'분홍',brown:'갈색',orange:'주황',grey:'회색',natural:'나무색'};
export function colourLabel(value:unknown):string|undefined{
 if(typeof value!=='string')return;if(/clear|transparent|투명/i.test(value))return '투명';const found=[...colourTokens(value)].map(id=>COLOUR_LABELS[id]).filter(Boolean);return found.length?found.join('·'):undefined;
}
export const valueLabelGames=()=>Object.keys(games);
