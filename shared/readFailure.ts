/**
 * 판독 실패의 까닭(출시 준비 1단계): 실패한 읽기 단위에 한 낱말로 남겨 화면이 사용자에게 말할 수 있게 한다.
 * 판독기가 던진 오류 글(상태 코드가 괄호 안에 있다)에서만 고른다. 판독 요청과 답 해석은 건드리지 않는다. 모르면 unknown이다.
 */
export type ReadFailureReason='busy'|'network'|'setup'|'rejected'|'refused'|'incomplete'|'unknown';
export function readFailureReason(error:unknown):ReadFailureReason{
 const text=error instanceof Error?error.message:typeof error==='string'?error:'';
 if(/거절했습니다/.test(text))return 'refused';
 if(/완료되지 않았습니다|판독 결과가 없습니다/.test(text))return 'incomplete';
 const status=text.match(/\((\d{3}|연결)\)/)?.[1];
 if(status==='연결')return 'network';
 if(status){const code=Number(status);if(code===401||code===403)return 'setup';if(code===408||code===429||code>=500)return 'busy';if(code>=400)return 'rejected';}
 if(/인증|키가 연결되지|API key|limit reached/i.test(text))return 'setup';
 if(/timeout|timed out|ECONN|network|fetch failed/i.test(text))return 'network';
 return 'unknown';
}
/** 화면에 보일 한 줄. unknown은 까닭을 지어내지 않고 비운다. */
export const READ_FAILURE_TEXT:Record<ReadFailureReason,string>={
 busy:'판독 서버가 바빠요. 잠시 뒤 다시 읽어 주세요.',
 network:'연결이 끊겼어요. 다시 읽어 주세요.',
 setup:'판독 설정을 확인해야 해요.',
 rejected:'판독 요청이 거절됐어요.',
 refused:'이 사진은 읽기를 거절했어요.',
 incomplete:'답이 중간에 끊겼어요. 다시 읽어 주세요.',
 unknown:'',
};
/** 실패한 단위들의 까닭 가운데 가장 많은 것(같으면 먼저 나온 것). 까닭이 없으면 undefined. */
export function commonReadFailure(units:readonly {state:string;reason?:ReadFailureReason}[]|undefined):ReadFailureReason|undefined{
 const counts=new Map<ReadFailureReason,number>();for(const u of units??[])if(u.state==='failed'&&u.reason)counts.set(u.reason,(counts.get(u.reason)??0)+1);
 let best:ReadFailureReason|undefined;for(const [reason,n] of counts)if(!best||n>counts.get(best)!)best=reason;return best;
}
