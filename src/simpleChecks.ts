import type {PhotoDefinition} from '../shared/lightweightRecognition';
import {countChecks,type CountCheck} from '../shared/countChecks';
import {colourName} from '../shared/colourWords';
import {colourLabel} from '../shared/valueLabels';
import type {PartTile} from './simpleBoardParts';
/**
 * 간단 화면의 "확인 필요"(28회차): 부품 칸(사람이 고친 것을 덮은 뒤)을 게임팩 개수 규칙과 견준 결과를 한 줄 글로 만든다.
 * 고치면 칸이 바뀌고 검사도 다시 돌아, 맞춰진 줄은 사라진다.
 */
export interface SimpleCheck {check:CountCheck;text:string;/** 누르면 고를 부품 칸(없으면 판에 그 부품이 없다). */tileKey?:string}

const optionLabel=(definition:PhotoDefinition|undefined,componentId:string,property:string,value:string)=>{
 const p=definition?.components.find(c=>c.id===componentId)?.properties.find(x=>x.id===property) as {options?:{value:unknown;label?:string}[]}|undefined;
 return p?.options?.find(o=>String(o.value)===value)?.label??value;
};
const colourText=(c:string|null)=>c?colourLabel(c)??c:'';

/** 값 이름 바꾸기: 부품 목록이 쓰는 이름(그림 표의 우리말)을 주면 검사 줄도 같은 이름을 쓴다. 모르면 undefined. */
export type ValueName=(componentId:string,property:string,value:string)=>string|undefined;
export function checkText(c:CountCheck,kindLabel:(id:string)=>string,definition?:PhotoDefinition,valueName?:ValueName):string{
 const kind=kindLabel(c.componentId),who=c.colour?colourText(c.colour)+' ':'';
 if(c.relation==='atLeast'&&c.ruleId==='buildings-per-player')return `${who}${(c.sumOf??[]).map(kindLabel).join('·')} ${c.read}개 · 이 색 플레이어의 말을 못 읽었을 수 있어요`;
 if(c.relation==='atLeast')return `${who}${kind} ${c.read}개 · ${(c.sumOf??[]).map(kindLabel).join('·')} ${c.expected}개보다 적어요`;
 const name=c.property&&c.value!==null?(()=>{const l=valueName?.(c.componentId,c.property!,c.value!)??optionLabel(definition,c.componentId,c.property!,c.value!);return /^\d+$/.test(l)?`${kind} ${l}`:l;})():who+kind;
 return c.relation==='atMost'?`${name} ${c.read}개 · 상자에는 ${c.expected}개까지`:`${name} ${c.read}개 · 상자에는 ${c.expected}개`;
}

/** 검사 줄이 가리키는 부품 칸: 같은 종류에, 색·값까지 맞는 첫 칸. */
function tileFor(c:CountCheck,tiles:readonly PartTile[]){
 return tiles.find(t=>t.componentId===c.componentId&&(!c.colour||(typeof t.values.observedColor==='string'&&colourName(t.values.observedColor)===c.colour))&&(!c.property||String(t.values[c.property])===c.value));
}

export function simpleChecks(packId:string,tiles:readonly PartTile[],kindLabel:(id:string)=>string,definition?:PhotoDefinition,playerColours:readonly string[]=[],valueName?:ValueName):SimpleCheck[]{
 return countChecks(packId,tiles.map(t=>({componentId:t.componentId,count:t.count,values:t.values})),playerColours).map(check=>({check,text:checkText(check,kindLabel,definition,valueName),tileKey:tileFor(check,tiles)?.key}));
}
