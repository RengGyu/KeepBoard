/**
 * 간단 화면 고치기의 저장 줄(2026-12-17): 화면은 고친 값을 바로 보이고, 저장은 뒤에서 한 번에 하나씩 한다.
 * - 저장 중에 더 고치면 끝난 뒤 마지막 상태만 보낸다(사이 값은 건너뛴다). 다음 값은 앞 값 위에서 만들어지므로 앞의 고침이 사라지지 않는다.
 * - 저장이 실패하면 남은 값을 버리고 마지막으로 서버가 받은 값으로 되돌린다.
 * - 한 번의 저장 묶음이 끝나면 onSettled(마지막 서버 응답·실패 여부)를 기다린 뒤 지역 값을 버린다(onChange(null)).
 * - 2026-12-18 고침: flush는 기다린 저장이 실패했으면 false를 돌려준다(부르는 곳이 이어서 저장·뒤로 가기를 멈춘다).
 *   edit는 함수도 받는다: 지금 화면 값(shown) 위에서 다음 값을 만든다(빠른 연속 고침이 앞 렌더의 값을 덮지 않게).
 * React·서버를 모른다: 저장 함수와 알림만 받는다.
 */
export interface FixSaveQueue<T>{
 /** 새 값을 화면에 바로 쓰고 저장 줄에 올린다. 함수면 지금 화면 값에서 새 값을 만든다. */edit(next:T|((shown:T)=>T)):void;
 /** 지금 화면에 보일 값(저장 중이면 마지막 고친 값). */shown():T;
 /** 마지막으로 서버가 받은 값. */confirmed():T;
 /** 저장하거나 저장 뒤 정리 중인가. */busy():boolean;
 /** 남은 저장과 정리가 모두 끝날 때까지 기다린다. 거절하지 않고, 기다린 저장 중 실패가 있었으면 false(실패 알림은 onSettled). 기다릴 것이 없으면 true. */flush():Promise<boolean>;
 /** 서버 값이 바뀌었을 때(저장 중이 아니면) 기준 값을 바꾼다. */reset(value:T):void;
}
export interface FixSaveOptions<T,R>{
 confirmed:T;
 save:(value:T)=>Promise<R>;
 /** 화면용 지역 값. null이면 지역 값을 버리고 서버 값을 쓴다. */onChange:(local:T|null)=>void;
 onSettled?:(result:{saved?:R;failed:boolean;confirmed:T})=>Promise<void>|void;
}
export function createFixSaveQueue<T,R=unknown>({confirmed:start,save,onChange,onSettled}:FixSaveOptions<T,R>):FixSaveQueue<T>{
 let confirmed=start,shown=start,latest:{value:T}|null=null,running:Promise<boolean>|null=null;
 const show=(local:T|null)=>{shown=local??confirmed;onChange(local);};
 async function run(){
  let ok=true;
  while(latest){
   let saved:{value:R}|undefined,failed=false;
   while(latest){
    const {value}=latest;latest=null;
    try{saved={value:await save(value)};confirmed=value;}
    catch{latest=null;failed=true;ok=false;show(confirmed);}
   }
   try{await onSettled?.({...(saved?{saved:saved.value}:{}),failed,confirmed});}catch{/* 정리 실패는 다음 서버 값이 바로잡는다 */}
  }
  running=null;show(null);return ok;
 }
 return {
  edit(next){const value=typeof next==='function'?(next as (shown:T)=>T)(shown):next;latest={value};show(value);running??=run();},
  shown:()=>shown,confirmed:()=>confirmed,busy:()=>!!running,
  flush:()=>running??Promise.resolve(true),
  reset(value){if(!running)confirmed=shown=value;},
 };
}
