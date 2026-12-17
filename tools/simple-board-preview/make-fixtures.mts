// 간단 화면 2차 스크린샷용 합성 자료. 사진은 이 스크립트가 그린 SVG(합성)이고 판독 결과도 합성이다. 유료 판독·개인 사진 없음.
// 실행: npx tsx tools/simple-board-preview/make-fixtures.mts  → tools/simple-board-preview/fixtures.json (git 제외)
import {writeFileSync} from 'node:fs';
import {catalogPacks,withRestoration} from '../../gamepacks/catalog';
import {effectiveRecognitionPack} from '../../shared/recognition';
const pack=(id:string)=>({...effectiveRecognitionPack(withRestoration(structuredClone((catalogPacks as any[]).find(p=>p.id===id)))),releaseTier:'drawing'});
const svgURL=(w:number,h:number,body:string)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const hex=(cx:number,cy:number,r:number,fill:string,stroke='#3b3024')=>`<polygon points="${[0,1,2,3,4,5].map(i=>{const a=Math.PI/180*(60*i-90);return `${(cx+r*Math.cos(a)).toFixed(1)},${(cy+r*Math.sin(a)).toFixed(1)}`;}).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>`;
const obs=(ref:string,componentId:string,box:[number,number,number,number],W:number,H:number,props:Record<string,string>,quantity=1)=>({ref,componentId,bbox:{x:box[0]/W,y:box[1]/H,width:box[2]/W,height:box[3]/H},quantity,face:'front',properties:Object.fromEntries(Object.entries(props).map(([k,v])=>[k,{state:'observed',value:v}]))});
const receiptFor=(evidenceId:string,observations:any[])=>({request:{images:[{evidenceId}],readMode:'boxes',scope:{ownerId:null,captureEpoch:'e1'}},result:{completion:'complete',observations},componentRefs:{}});

// ── 카탄: 19칸(3·4·5·4·3), 숫자 토큰, 마을·도로·도둑 ──
function catan(){
 const W=1200,H=1000,r=98,dx=r*Math.sqrt(3),dy=r*1.5,rows=[3,4,5,4,3],terr=['mountains','pasture','forest','fields','hills','pasture','hills','fields','forest','desert','forest','mountains','forest','mountains','fields','pasture','hills','fields','pasture'];
 const color:Record<string,string>={forest:'#2f6b3a',pasture:'#9bcf5f',hills:'#c4673d',fields:'#e8c24a',mountains:'#8a8f99',desert:'#e3d2a4'},nums=[10,2,9,12,6,4,10,9,11,0,3,8,8,3,4,5,5,6,11];
 let body=`<rect width="${W}" height="${H}" fill="#4e8fc9"/><rect width="${W}" height="${H}" fill="#2c3e50" opacity=".15"/>`;const o:any[]=[];let k=0;const centers:[number,number][]=[];
 rows.forEach((n,ri)=>{for(let i=0;i<n;i++){const cx=W/2+(i-(n-1)/2)*dx,cy=H/2+(ri-2)*dy,t=terr[k];centers.push([cx,cy]);body+=hex(cx,cy,r,color[t]);
  o.push(obs('t'+k,'terrain',[cx-dx/2,cy-r,dx,2*r],W,H,{terrainType:t}));
  if(nums[k]){body+=`<circle cx="${cx}" cy="${cy}" r="30" fill="#f4ead2" stroke="#6b5a3e" stroke-width="3"/><text x="${cx}" y="${cy+11}" font-size="30" font-family="sans-serif" text-anchor="middle" fill="${[6,8].includes(nums[k])?'#b3261e':'#222'}">${nums[k]}</text>`;o.push(obs('n'+k,'number-token',[cx-32,cy-32,64,64],W,H,{number:String(nums[k])}));}
  else{body+=`<rect x="${cx-14}" y="${cy-40}" width="28" height="70" rx="12" fill="#555"/>`;o.push(obs('robber','robber',[cx-16,cy-42,32,74],W,H,{}));}
  k++;}});
 const pieces:[string,string,number,number][]=[['settlement','red',1,0],['settlement','red',7,3],['settlement','blue',5,1],['settlement','white',12,4],['settlement','blue',15,0],['city','white',3,2]];
 const fill:Record<string,string>={red:'#c0392b',blue:'#2e6fb7',white:'#f4f1ea'};
 pieces.forEach(([kind,c,h,v],i)=>{const [cx,cy]=centers[h],a=Math.PI/180*(60*v-90),x=cx+r*Math.cos(a),y=cy+r*Math.sin(a),s=kind==='city'?26:20;body+=`<rect x="${x-s}" y="${y-s}" width="${2*s}" height="${2*s}" fill="${fill[c]}" stroke="#222" stroke-width="3"/>`;o.push(obs('p'+i,kind,[x-s,y-s,2*s,2*s],W,H,{observedColor:c}));});
 [[1,0,'red'],[7,3,'red'],[5,1,'blue'],[12,4,'white'],[15,0,'blue']].forEach(([h,v,c],i)=>{const [cx,cy]=centers[h as number],a=Math.PI/180*(60*(v as number)-60),x=cx+r*0.87*Math.cos(a),y=cy+r*0.87*Math.sin(a);body+=`<rect x="${x-40}" y="${y-8}" width="80" height="16" fill="${fill[c as string]}" stroke="#222" stroke-width="2" transform="rotate(${60*(v as number)+30} ${x} ${y})"/>`;o.push(obs('r'+i,'road',[x-40,y-40,80,80],W,H,{observedColor:c as string}));});
 return {url:svgURL(W,H,body),W,H,observations:o};
}
// ── TI4: 은하 19칸, 시스템 이름, 함선·지휘 토큰, 둘째 사진은 개인 구역 ──
function ti4(lumped=false){
 const W=1200,H=1100,r=110,dx=r*1.5,dy=r*Math.sqrt(3),cols=[3,4,5,4,3],names=['Quann','Lodor','Arnor','Abyz','Bereg','Wellon','Vefut II','Mecatol Rex','Mehar Xull','Saudor','Centauri','Tequ\'ran','Rigel I','Lazar','Dal Bootha','Thibah','Arinam','Jord','Lirta IV'];
 let body=`<rect width="${W}" height="${H}" fill="#0b1020"/>`;const o:any[]=[];let k=0;const centers:[number,number][]=[];
 cols.forEach((n,ci)=>{for(let i=0;i<n;i++){const cx=W/2+(ci-2)*dx,cy=H/2+(i-(n-1)/2)*dy;centers.push([cx,cy]);
  body+=`<polygon points="${[0,1,2,3,4,5].map(j=>{const a=Math.PI/180*60*j;return `${(cx+r*Math.cos(a)).toFixed(1)},${(cy+r*Math.sin(a)).toFixed(1)}`;}).join(' ')}" fill="${k===7?'#3a3f6b':'#1c2340'}" stroke="#7f8bb8" stroke-width="3"/><circle cx="${cx}" cy="${cy-20}" r="26" fill="#3d7a8c"/><text x="${cx}" y="${cy+40}" font-size="20" font-family="sans-serif" text-anchor="middle" fill="#e5e7eb">${names[k]}</text>`;
  o.push(obs('s'+k,'systems',[cx-r,cy-dy/2,2*r,dy],W,H,{printedName:names[k]}));k++;}});
 const ship=(x:number,y:number,c:string)=>`<path d="M${x-22} ${y+10} L${x} ${y-16} L${x+22} ${y+10} Z" fill="${c}" stroke="#fff" stroke-width="2"/>`;
 const units:[number,string,string,number][]=[[2,'red','carrier',-1],[2,'red','fighter',1],[5,'blue','dreadnought',0],[7,'blue','cruiser',-1],[9,'red','destroyer',1],[11,'yellow','carrier',0],[11,'yellow','infantry',1],[14,'blue','space dock',0],[16,'yellow','war sun',-1]];
 // 옵션 1 미리보기(2026-12-17): 같은 색 함선이 모양만 다른데 판독이 "ship"으로 뭉뚱그린 경우(합성).
 if(lumped)units.splice(0,units.length,...([[2,-1],[2,0],[2,1],[5,-1],[5,0],[5,1],[7,-1],[7,1],[9,0],[11,-1],[11,1],[14,0]] as [number,number][]).map(([h,d],i):[number,string,string,number]=>[h,i%3===2?'blue':'red',i===4||i===10?'ground force':'ship',d]));
 const fill:Record<string,string>={red:'#d9534f',blue:'#3d7bd9',yellow:'#e8c53a'};
 units.forEach(([h,c,t,dxu],i)=>{const [cx,cy]=centers[h],x=cx+dxu*42,y=cy+60;body+=ship(x,y,fill[c]);o.push(obs('u'+i,'units',[x-24,y-18,48,32],W,H,{observedColor:c,unitType:t}));});
 [[5,'blue'],[11,'yellow'],[2,'red']].forEach(([h,c],i)=>{const [cx,cy]=centers[h as number],x=cx+50,y=cy-50;body+=`<path d="M${x} ${y-20} L${x+20} ${y+14} L${x-20} ${y+14} Z" fill="${fill[c as string]}" stroke="#111" stroke-width="2"/>`;o.push(obs('c'+i,'command',[x-22,y-22,44,40],W,H,{observedColor:c as string,pool:'tactic'}));});
 const W2=1200,H2=800;let body2=`<rect width="${W2}" height="${H2}" fill="#2a2f3a"/><rect x="80" y="80" width="1040" height="640" rx="20" fill="#3b4252" stroke="#9aa3b5" stroke-width="4"/>`;const o2:any[]=[];
 for(let i=0;i<8;i++){const x=180+i*110,y=230,c=i<3?'red':i<6?'blue':'yellow';body2+=`<path d="M${x} ${y-30} L${x+30} ${y+22} L${x-30} ${y+22} Z" fill="${fill[c]}" stroke="#111" stroke-width="3"/>`;o2.push(obs('k'+i,'command',[x-32,y-32,64,58],W2,H2,{observedColor:c,pool:i%2?'fleet':'strategy'}));}
 for(let i=0;i<6;i++){const x=200+i*130,y=470;body2+=`<circle cx="${x}" cy="${y}" r="34" fill="${i<4?'#d4a73a':'#6aa1c9'}" stroke="#111" stroke-width="3"/>`;o2.push(obs('g'+i,'trade',[x-36,y-36,72,72],W2,H2,{resourceType:i<4?'trade good':'commodity'}));}
 for(let i=0;i<3;i++){const x=260+i*260;body2+=`<rect x="${x}" y="580" width="200" height="110" rx="10" fill="#e5e7eb" stroke="#111" stroke-width="3"/>`;o2.push(obs('d'+i,'cards',[x,580,200,110],W2,H2,{cardType:i===2?'technology':'planet'}));}
 return [{url:svgURL(W,H,body),W,H,observations:o},{url:svgURL(W2,H2,body2),W:W2,H:H2,observations:o2}];
}
const players=[{id:'p1',name:'민지',color:'#c65d4b'},{id:'p2',name:'준호',color:'#6285aa'},{id:'p3',name:'서연',color:'#d5a44d'}];
function views(id:string,photos:{url:string;W:number;H:number;observations:any[]}[],fields:string[],tally:{answers:[string,string,number][];notes?:Record<string,string>}){
 const evidence=photos.map((p,i)=>({id:'ph'+(i+1),kind:'photo',scope:'public',captureEpoch:'e1',url:p.url,label:'합성 사진 '+(i+1),capturedAt:'2026-12-10T00:00:00Z',width:p.W,height:p.H}));
 const base={id:'synthetic-'+id,name:id==='catan-base'?'금요일 카탄':'TI4 3라운드',players,stage:'capture',captureEpoch:'e1',turnInstanceId:'t1',assertions:[] as any[],evidence,preservations:[],snapshots:[],notes:{},activity:[],saveIntents:[]};
 const before={pack:pack(id),session:structuredClone(base),questions:[],briefing:[]};
 const after:any={pack:pack(id),session:structuredClone(base),questions:[],briefing:[]};
 fields.forEach((field,fi)=>after.session.assertions.push({id:'as'+fi,field,status:'accepted',value:{version:'game-component-record-v1',pieces:photos.map((_,i)=>({id:'x'+i,evidenceId:'ph'+(i+1)}))},evidenceIds:evidence.map(e=>e.id),observationReceipts:photos.map((p,i)=>receiptFor('ph'+(i+1),p.observations))}));
 after.session.assertions.push(id==='catan-base'?{id:'turn',field:'currentPlayer',status:'accepted',value:'p2'}:{id:'turn',field:'turn',status:'accepted',value:'준호'});
 tally.answers.forEach(([field,owner,value],i)=>after.session.assertions.push({id:'ta'+i,field,ownerId:owner,status:'accepted',value}));
 after.session.notes=tally.notes??{};
 return {before,after};
}
const vp=(o:Record<string,number>)=>({'simple-board.tally':JSON.stringify(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{vp:v}])))});
const out={
 catan:views('catan-base',[catan()],['board.layout'],{answers:[['player.development.knightsPlayed','p1',2],['player.development.knightsPlayed','p2',0],['player.road.longestContinuousSegments','p1',5],['player.road.longestContinuousSegments','p3',3]],notes:vp({p1:5,p2:3,p3:4})}),
 ti4:views('twilight-imperium-4',ti4(),['galaxy.scene'],{answers:[],notes:vp({p1:3,p2:4})}),
 ti4lumped:views('twilight-imperium-4',ti4(true),['galaxy.scene'],{answers:[],notes:vp({p1:3,p2:4})}),
};
writeFileSync(new URL('./fixtures.json',import.meta.url),JSON.stringify(out));console.log('fixtures.json',JSON.stringify(out).length);
