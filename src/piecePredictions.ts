/**
 * 옵션 1(사용자 결정 2026-12-17): 조각마다의 예측을 받을 자리. 데이터 모양과 순수 함수만 있고, 지금은 아무도 채우지 않는다(모델 호출 없음).
 * 나중에 조각별 예측(확률·대안)이 생기면 간단 화면에 predictions로 넘긴다. 화면은
 * - 고른 조각의 고치기 칸에 대안을 확률 순 "추천" 단추로 먼저 보여 주고(누르면 바로 그 값으로 고친다),
 * - 확신이 낮은 조각을 판 위에 점선 테두리로 표시한다.
 * 예측은 판독 영수증·고친 내용(simpleFixes)과 섞지 않는다. 사람이 고른 값이 있으면 그것이 이긴다(추천은 고르기 전 값에만 쓴다).
 */
export interface PredictedValue {value:string|number;/** 0~1 */p:number}
export interface PiecePrediction {
 /** simpleRead.keyFor 와 같은 조각 키. */key:string;
 /** 이 조각 전체의 확신(0~1). 없으면 속성 확률 중 가장 큰 것을 쓴다. */confidence?:number;
 /** 종류 후보(componentId), 확률 순이 아니어도 된다. */kinds?:{componentId:string;p:number}[];
 /** 속성마다 값 후보. */values?:Record<string,PredictedValue[]>;
}
export type PiecePredictions=ReadonlyMap<string,PiecePrediction>;
/** 낮은 확신의 기준. 화면 표시만 바꾼다. */
export const LOW_CONFIDENCE=0.6;
const clampP=(p:unknown)=>typeof p==='number'&&Number.isFinite(p)?Math.min(1,Math.max(0,p)):0;
/** 조각 하나의 확신: 적힌 confidence, 없으면 속성 후보 중 가장 높은 확률. 근거가 없으면 undefined(표시하지 않는다). */
export function pieceConfidence(prediction:PiecePrediction|undefined):number|undefined{
 if(!prediction)return;if(typeof prediction.confidence==='number')return clampP(prediction.confidence);
 const ps=Object.values(prediction.values??{}).flatMap(list=>list.map(v=>clampP(v.p)));return ps.length?Math.max(...ps):undefined;
}
export const isLowConfidence=(prediction:PiecePrediction|undefined,threshold=LOW_CONFIDENCE)=>{const c=pieceConfidence(prediction);return c!==undefined&&c<threshold;};
/** 한 속성의 추천 값: 확률이 높은 순, 같은 값은 한 번만, 최대 limit개. allowed가 있으면 그 목록 안의 값만. */
export function suggestedValues(prediction:PiecePrediction|undefined,property:string,allowed?:readonly (string|number)[],limit=3):PredictedValue[]{
 const seen=new Set<string>();
 return [...(prediction?.values?.[property]??[])].filter(v=>(typeof v.value==='string'||typeof v.value==='number')&&(!allowed||allowed.includes(v.value))).sort((a,b)=>clampP(b.p)-clampP(a.p))
  .filter(v=>{const k=String(v.value);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,limit);
}
