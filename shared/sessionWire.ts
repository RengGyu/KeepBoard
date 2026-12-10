/**
 * 보드 기록의 참조 표 양식(keepboard/session-storage-v1)을 원래 기록으로 푼다. 저장(server/sessionCodec.ts)과 응답 전송이 같은 양식을 쓴다.
 * 응답 전송(출시 준비 1단계): 같은 판독 묶음이 영수증·저장 기록마다 되풀이돼 보드 응답이 수십 MB가 되던 것을, 되풀이되는 덩어리를 한 번만 실어 보내고 받는 쪽에서 푼다.
 * 푼 결과는 예전 응답과 같은 값이다(덩어리마다 따로 복사한다). 이 양식이 아닌 값은 그대로 돌려준다.
 */
type Link={path:(string|number)[];id:string};
interface Block{value:any;links:Link[]}
interface StoredSession{format:'keepboard/session-storage-v1';root:Block;objects:Record<string,Block>}
export const SESSION_WIRE_HEADER='X-KeepBoard-Session-Wire';
export function decodeStoredSession<T=unknown>(value:unknown):T{
 if(!value||typeof value!=='object'||((value as StoredSession).format!=='keepboard/session-storage-v1'||Object.keys(value).sort().join(',')!=='format,objects,root'))return value as T;
 const stored=value as StoredSession,active=new Set<string>();
 function expand(b:Block):any{
  if(!b||!Array.isArray(b.links))throw Error('Invalid session storage block');
  const out=structuredClone(b.value);
  for(const link of b.links){
   if(!link.path.length||!Object.hasOwn(stored.objects,link.id)||active.has(link.id))throw Error('Invalid session storage reference');
   let parent=out;for(const key of link.path.slice(0,-1)){if(!parent||!Object.hasOwn(parent,key))throw Error('Invalid session storage path');parent=parent[key];}
   const key=link.path.at(-1)!;if(!parent||!Object.hasOwn(parent,key)||parent[key]!==null)throw Error('Invalid session storage target');
   active.add(link.id);const next=expand(stored.objects[link.id]);active.delete(link.id);
   Object.defineProperty(parent,key,{value:next,writable:true,enumerable:true,configurable:true});
  }
  return out;
 }
 return expand(stored.root);
}
