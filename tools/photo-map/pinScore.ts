/**
 * 19회차 채점기: 읽은 물건의 핀이 사진 속 그 물건 위에 있는지 센다(docs/goal-nineteenth/PLAN.md "측정").
 * 게임 이름·칸·격자를 모른다. 정답 상자와 핀 위치만 본다.
 */
export interface TruthObject {id:string;kind:string;box:{x:number;y:number;width:number;height:number};color?:string;group?:boolean;
 /** 정의에 들어가는지 애매한 물건: 적중률·오핀률 양쪽에서 빼고 따로 센다. */
 optional?:boolean}
export interface Pin {id:string;kind:string|null;color:string|null;point:{x:number;y:number}|null}
export interface PinScore {required:number;hits:number;missing:string[];pins:number;wrong:number;stray:number;duplicate:number;excluded:number;unplaced:number;hitRate:number|null;wrongRate:number|null;verdicts:Record<string,'hit'|'wrong'|'stray'|'duplicate'|'excluded'|'unplaced'>}

const COLOURS:[string,RegExp][]=[
 ['yellow',/yellow|gold|노랑|노란|금색|황금|황색/],['white',/white|clear|transparent|ivory|흰|하양|하얀|백색|투명/],['black',/black|onyx|검정|검은|흑색/],
 ['red',/\bred|crimson|빨강|빨간|적색|붉은/],['blue',/blue|파랑|파란|청색|하늘|남색/],['green',/green|teal|초록|녹색|연두|청록/],['purple',/purple|violet|magenta|보라|자주/],
 ['pink',/pink|pearl|분홍|핑크|진주/],['brown',/brown|갈색|밤색/],['orange',/orange|주황/],['grey',/gr[ae]y|silver|회색|은색/],['natural',/natural|wood|\btan\b|beige|나무|원목|베이지/]];
/** 색 글자를 색 낱말 묶음으로. 모르는 표현이면 빈 묶음. */
export function colourTokens(text:string|null|undefined){const s=(text??'').toLowerCase();return new Set(COLOURS.filter(([,re])=>re.test(s)).map(([id])=>id));}
/** 조명에 따라 서로 바꿔 읽기 쉬운 이웃 색. 정답 색마다 함께 받아 주는 색이다. */
const NEAR:Record<string,string[]>={natural:['brown'],orange:['red'],brown:['red']};
function colourFits(truth:string|undefined,pin:string|null){
 if(!truth)return true;const seen=colourTokens(pin);if(!seen.size)return true;
 const ok=new Set([truth,...(NEAR[truth]??[])].flatMap(c=>[...colourTokens(c)]));return [...seen].some(c=>ok.has(c));
}
const inside=(o:TruthObject,p:{x:number;y:number})=>p.x>=o.box.x&&p.x<=o.box.x+o.box.width&&p.y>=o.box.y&&p.y<=o.box.y+o.box.height;

/**
 * 타일별 묶음 정답(사용자 결정 2026-12-03): 지정한 종류만, 같은 타일 위에 있는 같은 종류·같은 색을 한 묶음으로 센다.
 * 물건의 발밑(상자 아래쪽 85%)이 든 타일 중 중심이 가장 가까운 것을 그 타일로 본다. 타일 밖 물건은 묶지 않는다. 상자는 새로 그리지 않는다.
 */
export function groupByTile(truth:readonly TruthObject[],kinds:readonly string[],tileKind:string):TruthObject[]{
 const tiles=truth.filter(t=>t.kind===tileKind),groups=new Map<string,TruthObject[]>(),out:TruthObject[]=[];
 for(const t of truth){
  if(t.optional||!kinds.includes(t.kind)){out.push(t);continue;}
  const foot={x:t.box.x+t.box.width/2,y:t.box.y+t.box.height*0.85},far=(o:TruthObject)=>Math.hypot(o.box.x+o.box.width/2-foot.x,o.box.y+o.box.height/2-foot.y);
  const tile=tiles.filter(o=>inside(o,foot)).sort((a,b)=>far(a)-far(b))[0];
  if(!tile){out.push(t);continue;}
  const key=tile.id+'|'+t.kind+'|'+(t.color??'');groups.set(key,[...(groups.get(key)??[]),t]);
 }
 for(const [key,m] of groups){const x=Math.min(...m.map(o=>o.box.x)),y=Math.min(...m.map(o=>o.box.y));
  out.push(m.length===1?m[0]:{...m[0],id:key,group:true,box:{x,y,width:Math.max(...m.map(o=>o.box.x+o.box.width))-x,height:Math.max(...m.map(o=>o.box.y+o.box.height))-y}});}
 return out;
}

export function scorePins(truth:readonly TruthObject[],pins:readonly Pin[]):PinScore{
 const required=truth.filter(t=>!t.optional&&t.kind!=='other'),verdicts:PinScore['verdicts']={};
 const placed=pins.filter((p):p is Pin&{point:{x:number;y:number}}=>!!p.point);
 const fits=(t:TruthObject,p:typeof placed[number])=>t.kind===p.kind&&inside(t,p.point)&&colourFits(t.color,p.color);
 // 정답 물건 하나에 핀 하나: 겹친 상자에서도 순서와 무관하게 가장 많이 짝짓는다(이분 매칭).
 const owner=new Map<TruthObject,number>(),edges=placed.map(p=>required.filter(t=>fits(t,p)));
 const assign=(i:number,seen:Set<TruthObject>):boolean=>{for(const t of edges[i]){if(seen.has(t))continue;seen.add(t);const held=owner.get(t);if(held===undefined||assign(held,seen)){owner.set(t,i);return true;}}return false;};
 placed.forEach((_,i)=>assign(i,new Set()));
 const matched=new Set(owner.values());
 placed.forEach((p,i)=>{verdicts[p.id]=matched.has(i)?'hit':truth.some(t=>t.optional&&fits(t,p))?'excluded':edges[i].length?'duplicate':truth.some(t=>inside(t,p.point))?'wrong':'stray';});
 for(const p of pins)if(!p.point)verdicts[p.id]='unplaced';
 const n=(v:string)=>Object.values(verdicts).filter(x=>x===v).length,hits=n('hit'),excluded=n('excluded'),counted=placed.length-excluded;
 return {required:required.length,hits,missing:required.filter(t=>!owner.has(t)).map(t=>t.id),pins:counted,wrong:n('wrong'),stray:n('stray'),duplicate:n('duplicate'),excluded,unplaced:n('unplaced'),hitRate:required.length?hits/required.length:null,wrongRate:counted?n('wrong')/counted:null,verdicts};
}
