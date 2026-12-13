/**
 * Gemini 상자 판독기의 모델별 설정표 (25회차, docs/goal-twenty-fifth/DESIGN-GEMINI-READER.md).
 * 요청 문장·답 양식·해석은 모든 모델이 같다(server/ai/geminiBoxReader.ts). 모델마다 갈라지는 것은 여기 있는 값뿐이다.
 * 값은 코드 상수다. 저장된 세션이 판독기 정보를 고정해 두므로, 값을 바꾸려면 id의 번호를 올린다.
 */
export type GeminiThinking='OFF'|'MINIMAL'|'LOW'|'MEDIUM'|'HIGH';
export type GeminiMedia='HIGH'|'ULTRA_HIGH';
/** 답 양식(JSON 스키마)을 요청의 어느 자리에 적는가. */
export type GeminiSchemaAt='responseFormat'|'responseJsonSchema';
export interface GeminiModelFacts {
 model:string;
 /** 이 모델이 받는 생각 단계. OFF는 생각 설정을 보내지 않는 것이다(기본이 꺼짐인 모델만). */
 thinking:readonly GeminiThinking[];
 /** 사진 조각마다 해상도를 정할 수 있는가(ULTRA_HIGH는 이 자리에서만 된다). */
 mediaPerPart:boolean;
 /** 100만 토큰당 달러 [입력, 출력]. 출력에는 생각 토큰이 들어간다. from이 있으면 그날부터의 값이다. */
 price:readonly {from?:string;in:number;out:number}[];
}
export interface GeminiProfile {
 /** 저장되는 이름. 값이 바뀌면 @번호를 올린다. */
 id:string;
 model:string;
 thinking:GeminiThinking;
 media:GeminiMedia;
 schemaAt:GeminiSchemaAt;
 /** 답 줄의 칸 이름: compact는 Claude와 같은 압축 코드(b), native는 Gemini 기본 칸(label, box_2d). */
 answerKeys:'compact'|'native';
 /** by-kind면 종류 하나짜리 요청을 종류 수만큼 동시에 보내 줄을 이어 붙인다. 사진은 자르지 않는다. */
 split:null|'by-kind';
 /** 2면 같은 요청을 둘 보내 합친다(Claude 판독기의 합치기 규칙 그대로). */
 reads:1|2;
 /** 26회차. by-kind는 종류별 칸(예전 그대로), flat은 줄마다 종류 코드 k를 적는 평평한 목록 {"v":4,"rows":[{k,box_2d,…}]}. */
 listForm:'by-kind'|'flat';
 /** 26회차. 참이면 종류마다 생김새 한 줄(gamepacks/kind-looks.json)을 요청문에 붙인다. Claude 요청에는 넣지 않는다. */
 kindHints:boolean;
 /** 26회차 덧붙임 1. selected는 예전 그대로(첫 문장이 선택 구역 하나를 가리킨다). whole은 공개 장면 요청의 첫 문장에서 선택 구역을 빼고, 모든 구역을 읽으라는 문장을 맨 끝에 둔다. */
 scene:'selected'|'whole';
 maxOutputTokens:number;
 timeoutMs:number;
}

/** 공식 문서(aistudio.google.com/docs/{models,thinking,pricing,media-resolution}, 2026-12-12 확인)에서 옮긴 모델별 사실. */
export const GEMINI_MODELS:Record<string,GeminiModelFacts>={
 'gemini-3.8-flash':{model:'gemini-3.8-flash',thinking:['LOW','MEDIUM','HIGH'],mediaPerPart:true,price:[{in:0.75,out:3.75},{from:'2027-01-01',in:1.50,out:7.50}]},
 'gemini-3.5-flash-lite':{model:'gemini-3.5-flash-lite',thinking:['MINIMAL','LOW','MEDIUM','HIGH'],mediaPerPart:true,price:[{in:0.30,out:2.50}]},
 'gemini-3.1-flash-lite':{model:'gemini-3.1-flash-lite',thinking:['MINIMAL','LOW','MEDIUM','HIGH'],mediaPerPart:true,price:[{in:0.25,out:1.50}]},
 'gemini-2.5-flash-lite':{model:'gemini-2.5-flash-lite',thinking:['OFF','LOW','MEDIUM','HIGH'],mediaPerPart:false,price:[{in:0.10,out:0.40}]},
};

const BASE={media:'HIGH',schemaAt:'responseFormat',answerKeys:'compact',split:null,reads:1,listForm:'by-kind',kindHints:false,scene:'selected',maxOutputTokens:32768,timeoutMs:285000} as const;
/** 모델마다 한 줄: 그 모델이 받는 가장 낮은 생각 단계의 기준 설정(24회차와 같은 요청). 25회차 시범의 변형은 여기서 한 칸씩 바꾼 것이다. */
export const GEMINI_BASE_PROFILES:Record<string,GeminiProfile>={
 'gemini-3.8-flash':{id:'gemini-3.8-flash@1',model:'gemini-3.8-flash',thinking:'LOW',...BASE},
 'gemini-3.5-flash-lite':{id:'gemini-3.5-flash-lite@1',model:'gemini-3.5-flash-lite',thinking:'MINIMAL',...BASE},
 'gemini-3.1-flash-lite':{id:'gemini-3.1-flash-lite@1',model:'gemini-3.1-flash-lite',thinking:'MINIMAL',...BASE},
 // 2.5 Flash-Lite는 responseFormat 자리의 양식을 따르지 않았다(24회차). 예전 자리(responseMimeType + responseJsonSchema)를 쓴다.
 'gemini-2.5-flash-lite':{id:'gemini-2.5-flash-lite@1',model:'gemini-2.5-flash-lite',thinking:'OFF',...BASE,schemaAt:'responseJsonSchema'},
};

/** 설정이 그 모델에서 되는 값인지 확인한다. 안 되면 조용히 바꾸지 않고 실패한다. */
export function checkGeminiProfile(p:GeminiProfile):GeminiProfile{
 const facts=GEMINI_MODELS[p.model];
 if(!facts)throw Error('Gemini 설정표에 없는 모델입니다: '+p.model);
 if(!facts.thinking.includes(p.thinking))throw Error(`${p.model}은 생각 단계 ${p.thinking}을 받지 않습니다.`);
 if(p.media==='ULTRA_HIGH'&&!facts.mediaPerPart)throw Error(`${p.model}은 사진 조각별 해상도(ULTRA_HIGH)를 받지 않습니다.`);
 if(!/^[\w.-]+@\d+(\+[\w.+-]+)?$/.test(p.id)||!p.id.startsWith(p.model+'@'))throw Error('Gemini 설정 이름은 "모델@번호"로 시작해야 합니다: '+p.id);
 if(!(p.maxOutputTokens>0)||!(p.timeoutMs>0))throw Error('Gemini 설정의 한도를 확인하세요: '+p.id);
 if(p.listForm==='flat'&&(p.split!==null||p.answerKeys!=='compact'))throw Error('평평한 답 양식은 한 요청, 기본 칸 이름(k, box_2d)으로만 씁니다: '+p.id);
 return p;
}
/** 기준 설정에서 몇 칸만 바꾼 설정. 이름 뒤에 바뀐 칸을 붙여 서로 다른 설정이 같은 이름을 쓰지 않게 한다. */
export function geminiProfile(model:string,change:Partial<Omit<GeminiProfile,'id'|'model'>>={}):GeminiProfile{
 const base=GEMINI_BASE_PROFILES[model];if(!base)throw Error('Gemini 설정표에 없는 모델입니다: '+model);
 const p={...base,...change},tags=[p.thinking!==base.thinking?'think-'+p.thinking.toLowerCase():'',p.media!==base.media?'media-'+p.media.toLowerCase():'',p.schemaAt!==base.schemaAt?'schema-'+p.schemaAt:'',p.answerKeys!==base.answerKeys?'keys-'+p.answerKeys:'',p.split?'split-'+p.split:'',p.reads===2?'reads-2':'',p.listForm!==base.listForm?'form-'+p.listForm:'',p.kindHints?'hints':'',p.scene!==base.scene?'scene-'+p.scene:''].filter(Boolean);
 return checkGeminiProfile({...p,id:base.id+(tags.length?'+'+tags.join('+'):'')});
}
/** 그날의 단가로 잰 한 요청의 값(달러). */
export function geminiCostUSD(model:string,usage:{input:number;output:number},on:string=new Date().toISOString().slice(0,10)):number{
 const facts=GEMINI_MODELS[model];if(!facts)throw Error('Gemini 설정표에 없는 모델입니다: '+model);
 const price=[...facts.price].reverse().find(p=>!p.from||p.from<=on)??facts.price[0];
 return usage.input*price.in/1e6+usage.output*price.out/1e6;
}
