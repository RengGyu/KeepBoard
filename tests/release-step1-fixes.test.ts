// 출시 준비 1단계 후속(사용자 결정 2026-12-10): 보드 응답 줄이기와 판독 실패의 까닭.
import test from 'node:test';import assert from 'node:assert/strict';
import {encodeSession,decodeSession} from '../server/sessionCodec';import {decodeStoredSession,SESSION_WIRE_HEADER} from '../shared/sessionWire';
import {readFailureReason,commonReadFailure,READ_FAILURE_TEXT} from '../shared/readFailure';import {thinJob,jobProgress,patchProgress} from '../server/jobProgress';

// 같은 판독 묶음이 영수증과 저장 기록마다 되풀이되는 보드: 참조 표 양식은 그 덩어리를 한 번만 싣고, 풀면 예전 응답과 같은 값이다.
test('the board record sent as a reference table is many times smaller and decodes to exactly the same record',()=>{
 const bundle={plan:{id:'p',units:Array.from({length:6},(_,i)=>({id:'u'+i,text:'x'.repeat(4000)}))},units:[],links:[]};
 const receipt=(i:number)=>({request:{images:[{evidenceId:'e'+(i%6)}]},result:{observations:[{ref:'o'+i}]},scanBundle:structuredClone(bundle),hostedWire:{providerResponse:{text:'answer '+(i%6)+' '+'y'.repeat(2000)}}});
 const assertions=[0,1,2].map(a=>({id:'a'+a,field:'f'+a,status:'accepted',value:{pieces:[]},observationReceipts:Array.from({length:6},(_,i)=>receipt(i))}));
 const session:any={id:'s',gamePack:{id:'g'},assertions,evidence:[],snapshots:[{id:'n1',assertions:structuredClone(assertions)},{id:'n2',assertions:structuredClone(assertions)}],notes:{format:'keepboard/session-storage-v1',$ref:'literal'}};
 const plain=JSON.stringify(session),wire=encodeSession(session),sent=JSON.stringify(wire);
 assert(sent.length*8<plain.length,`sent ${sent.length} of ${plain.length}`);
 assert.deepEqual(decodeStoredSession(JSON.parse(sent)),session,'the screen gets the same record');assert.deepEqual(decodeSession(JSON.parse(sent)),session,'storage and screen decode alike');
 assert.equal(decodeStoredSession(session),session,'a plain record passes through unchanged');
 const a=decodeStoredSession<any>(JSON.parse(sent));assert.notEqual(a.assertions[0].observationReceipts[0].scanBundle,a.assertions[0].observationReceipts[1].scanBundle,'each place gets its own copy, as before');
 assert.equal(SESSION_WIRE_HEADER,'X-KeepBoard-Session-Wire');
 assert.throws(()=>decodeStoredSession({format:'keepboard/session-storage-v1',root:{value:{a:null},links:[{path:['a'],id:'missing'}]},objects:{}}),/Invalid session storage reference/);
});

test('a failed reading keeps one word for why, taken only from what the reader reported',()=>{
 const claude=(s:string|number)=>Error(`Claude 판독 요청이 실패했습니다 (${s}). 원본과 기존 기록은 유지됩니다.`);
 assert.equal(readFailureReason(claude(529)),'busy');assert.equal(readFailureReason(claude(429)),'busy');assert.equal(readFailureReason(claude(500)),'busy');
 assert.equal(readFailureReason(claude(401)),'setup');assert.equal(readFailureReason(claude(403)),'setup');assert.equal(readFailureReason(claude(400)),'rejected');
 assert.equal(readFailureReason(claude('연결')),'network');
 assert.equal(readFailureReason(Error('Claude가 이 사진 판독을 거절했습니다. 원본과 기존 기록은 유지됩니다.')),'refused');
 assert.equal(readFailureReason(Error('Claude 응답이 완료되지 않았습니다. 원본은 유지됩니다.')),'incomplete');
 assert.equal(readFailureReason(Error('Anthropic 인증 형식을 확인하세요.')),'setup');
 assert.equal(readFailureReason(Error('무언가')),'unknown');assert.equal(readFailureReason(undefined),'unknown');
 assert.equal(READ_FAILURE_TEXT.unknown,'','no reason is invented');for(const [k,v] of Object.entries(READ_FAILURE_TEXT))if(k!=='unknown')assert.match(v,/[가-힣]/);
 assert.equal(commonReadFailure([{state:'failed',reason:'busy'},{state:'failed',reason:'network'},{state:'failed',reason:'busy'},{state:'completed'}]),'busy');
 assert.equal(commonReadFailure([{state:'failed'},{state:'completed'}]),undefined,'old records carry no reason');assert.equal(commonReadFailure(undefined),undefined);
});

// 화면은 읽는 동안 가벼운 진행 응답만 받는다(묶음 없음). 실패 까닭은 그 가벼운 작업 정보에도 실린다.
test('the light job the screen polls carries the failure reason without the bundle',()=>{
 const job:any={id:'j',sessionId:'s',evidenceIds:['a','b'],captureEpoch:'e',state:'running',createdAt:'2026-12-10T00:00:00.000Z',updatedAt:'2026-12-10T00:00:00.000Z'};
 const doc=jobProgress(job,2);assert.equal((doc.job as any).failureReason,undefined);
 patchProgress(doc,{state:'failed',updatedAt:'2026-12-10T00:01:00.000Z',scanBundle:{plan:{} as any,links:[],units:[{unitId:'u1',state:'failed',error:'analysis-failed',reason:'busy',observationCount:0},{unitId:'u2',state:'failed',error:'analysis-failed',reason:'busy',observationCount:0}]}} as any);
 assert.equal(doc.job.state,'failed');assert.equal(doc.job.failureReason,'busy');assert.equal((doc.job as any).scanBundle,undefined);
 assert.equal(thinJob({...job,scanBundle:{plan:{} as any,links:[],units:[{unitId:'u',state:'completed',observationCount:3}]}}).failureReason,undefined);
});
