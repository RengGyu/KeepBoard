// 18회차 미리보기 전용(커밋 대상 아님): 합성 TI4 판독으로 PhotoMapBoard를 그려 본다.
import {createRoot} from 'react-dom/client';
import {useState} from 'react';
import {PhotoMapBoard} from '../../../src/PhotoMapBoard';
import {photoMapFor} from '../../../shared/photoMapProjection';
import '../../../src/styles.css';
const decl=photoMapFor('twilight-imperium-4')!;
const photo=(id:string,color:string,label:string)=>{const c=document.createElement('canvas');c.width=1200;c.height=900;const g=c.getContext('2d')!;g.fillStyle=color;g.fillRect(0,0,1200,900);g.fillStyle='#fff';g.font='60px sans-serif';g.fillText(label,40,90);return {id,url:c.toDataURL('image/jpeg',0.6),capturedAt:'',captureEpoch:'',width:1200,height:900} as any;};
const items:any[]=[],info=new Map<string,any>();
const add=(id:string,ev:string,box:any,v:any)=>{items.push({assertionId:'a',pieceId:id,position:{space:'photo',evidenceId:ev,sourceSHA:'x',box,rotationDegrees:null}});info.set(id,v);};
const ids=['18','19','20','21','22','23','24','25','26','27','28','29','30','31','32','33','34','35','36'];let n=0;
for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++){if(Math.abs(q+r)>2)continue;const id=ids[n++];const x=q+r*0.5,y=r*Math.sqrt(3)/2,a=0.25,s=0.11;
 const px=0.5+s*(x*Math.cos(a)-y*Math.sin(a)),py=0.5+s*0.8*(x*Math.sin(a)+y*Math.cos(a))*1.33;
 add('t'+id,'g',{x:px-0.045,y:py-0.05,width:0.09,height:0.1},{componentId:'systems',quantity:1,values:{tileLabel:id}});}
const box=(id:string)=>items.find(i=>i.pieceId==='t'+id).position.box;
add('u1','g',{x:box('19').x+0.03,y:box('19').y-0.02,width:0.025,height:0.06},{componentId:'units',quantity:2,values:{observedColor:'빨강',unitType:'전함'}});
add('u2','g',{x:box('25').x+0.03,y:box('25').y-0.02,width:0.025,height:0.06},{componentId:'units',quantity:3,values:{observedColor:'파랑',unitType:'보병'}});
add('c1','g',{x:box('25').x+0.05,y:box('25').y+0.05,width:0.02,height:0.02},{componentId:'command',quantity:1,values:{observedColor:'파랑'}});
add('card','g',{x:0.03,y:0.85,width:0.06,height:0.1},{componentId:'cards',quantity:1,values:{printedName:'Leadership'}});
add('p1c','p1',{x:0.2,y:0.3,width:0.05,height:0.05},{componentId:'command',quantity:3,values:{observedColor:'빨강'}});
add('p1t','p1',{x:0.6,y:0.5,width:0.05,height:0.05},{componentId:'trade',quantity:4,values:{observedColor:'빨강',resourceType:'교역품'}});
add('p2c','p2',{x:0.4,y:0.4,width:0.05,height:0.05},{componentId:'command',quantity:5,values:{observedColor:'파랑'}});
const evidence=[photo('g','#335','은하 사진'),photo('p1','#533','빨강 자리'),photo('p2','#335','파랑 자리')];
const label=(r:any)=>{const v=info.get(r.pieceId);return v.componentId==='systems'?'타일':[v.values.observedColor,v.values.unitType??v.values.printedName??v.componentId,v.quantity>1?v.quantity:''].filter(Boolean).join(' ');};
function App(){const [sel,setSel]=useState<any>();return <PhotoMapBoard declaration={decl} items={items} evidence={evidence} info={r=>info.get(r.pieceId)} labelFor={label} selectedRef={sel} onSelectRef={setSel} onEvidence={()=>{}}/>;}
createRoot(document.getElementById('root')!).render(<App/>);
