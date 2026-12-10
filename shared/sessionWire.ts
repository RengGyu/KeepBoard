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
/**
 * 서버가 응답을 빨리 만들기 위한 풀기(보드 응답 속도): 같은 덩어리는 한 번만 풀어 여러 자리에서 같은 객체를 가리키게 하고, 고칠 수 없게 얼린다.
 * 얼린 덩어리는 저장 때의 id를 기억하므로 다시 묶을 때 내용을 다시 읽어 해시하지 않는다. 글자로 바꾼 결과(JSON)는 decodeStoredSession과 같다.
 * 받은 값을 그 자리에서 고쳐 쓰므로, 방금 JSON.parse한(또는 방금 묶은) 값에만 쓴다.
 */
const sharedBlocks=new WeakMap<object,string>(),sharedRoots=new WeakSet<object>();
export const sharedBlockId=(value:unknown):string|undefined=>value!==null&&typeof value==='object'?sharedBlocks.get(value):undefined;
export const isSharedRecord=(value:unknown):boolean=>value!==null&&typeof value==='object'&&sharedRoots.has(value);
function freezeDeep(value:any){if(value===null||typeof value!=='object'||Object.isFrozen(value))return;Object.freeze(value);if(Array.isArray(value))for(const item of value)freezeDeep(item);else for(const key of Object.keys(value))freezeDeep(value[key]);}
export function decodeStoredSessionShared<T=unknown>(value:unknown):T{
 if(!value||typeof value!=='object'||((value as StoredSession).format!=='keepboard/session-storage-v1'||Object.keys(value).sort().join(',')!=='format,objects,root'))return value as T;
 const stored=value as StoredSession,active=new Set<string>(),done=new Map<string,any>();
 function expand(b:Block):any{
  if(!b||!Array.isArray(b.links))throw Error('Invalid session storage block');
  const out=b.value;
  for(const link of b.links){
   if(!link.path.length||!Object.hasOwn(stored.objects,link.id)||active.has(link.id))throw Error('Invalid session storage reference');
   let parent=out;for(const key of link.path.slice(0,-1)){if(!parent||!Object.hasOwn(parent,key))throw Error('Invalid session storage path');parent=parent[key];}
   const key=link.path.at(-1)!;if(!parent||!Object.hasOwn(parent,key)||parent[key]!==null)throw Error('Invalid session storage target');
   if(!done.has(link.id)){active.add(link.id);const next=expand(stored.objects[link.id]);active.delete(link.id);freezeDeep(next);if(next!==null&&typeof next==='object')sharedBlocks.set(next,link.id);done.set(link.id,next);}
   Object.defineProperty(parent,key,{value:done.get(link.id),writable:true,enumerable:true,configurable:true});
  }
  return out;
 }
 const root=expand(stored.root);if(root!==null&&typeof root==='object')sharedRoots.add(root);return root;
}
const plain=(value:object)=>{const proto=Object.getPrototypeOf(value);return proto===Object.prototype||proto===null;};
/** 얼린 덩어리는 그대로 가리키고 나머지만 새로 복사한다. 얼린 덩어리는 고칠 수 없으니 structuredClone과 같은 값이다. */
export function cloneSharedRecord<T>(value:T):T{
 const copy=(v:any):any=>{
  if(v===null||typeof v!=='object'||sharedBlocks.has(v))return v;
  if(Array.isArray(v))return v.map(copy);
  if(!plain(v))return structuredClone(v);
  const out:any={};for(const key of Object.keys(v))out[key]=copy(v[key]);return out;
 };
 const out=copy(value);if(out!==null&&typeof out==='object')sharedRoots.add(out);return out;
}
/** 같은 객체를 가리키던 자리마다 따로 복사해, 예전 풀기(decodeStoredSession)와 같은 고칠 수 있는 값으로 되돌린다. */
export function unshareRecord<T>(value:T):T{
 const copy=(v:any):any=>{
  if(v===null||typeof v!=='object')return v;
  if(Array.isArray(v))return v.map(copy);
  if(!plain(v))return structuredClone(v);
  const out:any={};for(const key of Object.keys(v))out[key]=copy(v[key]);return out;
 };
 return copy(value);
}
