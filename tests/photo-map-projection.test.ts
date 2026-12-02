import test from 'node:test';import assert from 'node:assert/strict';
import {projectPhotoMap,photoMapFor,matchCatalogueTile,catalogueTileLabel,groupOccupants,type PhotoMapItem,type PhotoMapPieceInfo} from '../shared/photoMapProjection';

const ti4=photoMapFor('twilight-imperium-4')!;
const tiles=ti4.catalogue.tiles;

test('TI4 photo-map declaration carries all 51 printed tiles and Mecatol Rex as origin',()=>{
 assert.equal(tiles.length,51);assert.equal(ti4.origin.tileId,'18');
 assert.deepEqual(tiles.find(t=>t.id==='18')!.planets,['Mecatol Rex']);
 assert.equal(photoMapFor('azul'),null);
});

test('tiles are identified by printed number first, then by unique planet names; ambiguous text stays unknown',()=>{
 assert.equal(matchCatalogueTile(tiles,{tileLabel:'#18'})!.id,'18');
 assert.equal(matchCatalogueTile(tiles,{planets:['Mecatol Rex']})!.id,'18');
 assert.equal(matchCatalogueTile(tiles,{printedName:'wellon'})!.id,'19');
 assert.equal(matchCatalogueTile(tiles,{planets:[]}),null);
 assert.equal(matchCatalogueTile(tiles,{tileLabel:'99'}),null);
 assert.equal(catalogueTileLabel(tiles.find(t=>t.id==='18')!),'18 Mecatol Rex');
 assert.equal(catalogueTileLabel(tiles.find(t=>t.id==='41')!),'41 중력 균열');
});

// 은하 사진: 7칸(가운데 메카톨 + 둘레 6), 살짝 회전, 유닛 3개·명령 토큰 1개·카드 1장. 그리고 플레이어 사진 1장.
function scene(){
 const items:PhotoMapItem[]=[],info=new Map<string,PhotoMapPieceInfo>();
 const add=(id:string,evidenceId:string,box:PhotoMapItem['box'],v:PhotoMapPieceInfo)=>{const item={assertionId:'a1',pieceId:id,evidenceId,box};items.push(item);info.set(id,v);return item;};
 const cells=[[0,0,'18'],[1,0,'19'],[0,1,'20'],[-1,1,'21'],[-1,0,'22'],[0,-1,'23'],[1,-1,'41']] as const,s=0.12,ang=0.3;
 for(const [q,r,id] of cells){const x=q+r*0.5,y=r*Math.sqrt(3)/2,px=0.5+s*(x*Math.cos(ang)-y*Math.sin(ang)),py=0.5+s*0.8*(x*Math.sin(ang)+y*Math.cos(ang));
  add('tile-'+id,'galaxy-photo',{x:px-0.05,y:py-0.045,width:0.1,height:0.09},{componentId:'systems',quantity:1,values:{tileLabel:id}});}
 const at=(id:string)=>items.find(i=>i.pieceId==='tile-'+id)!.box;
 const t19=at('19'),t41=at('41');
 add('u1','galaxy-photo',{x:t19.x+0.03,y:t19.y-0.01,width:0.03,height:0.06},{componentId:'units',quantity:2,values:{observedColor:'빨강',unitType:'전함'}});
 add('u2','galaxy-photo',{x:t19.x+0.05,y:t19.y,width:0.03,height:0.06},{componentId:'units',quantity:1,values:{observedColor:'빨강',unitType:'전함'}});
 add('c1','galaxy-photo',{x:t41.x+0.04,y:t41.y+0.03,width:0.02,height:0.02},{componentId:'command',quantity:1,values:{observedColor:'파랑'}});
 add('u-far','galaxy-photo',{x:0.95,y:0.02,width:0.03,height:0.05},{componentId:'units',quantity:1,values:{observedColor:'초록',unitType:'보병'}});
 add('card','galaxy-photo',{x:0.02,y:0.9,width:0.05,height:0.08},{componentId:'cards',quantity:1,values:{printedName:'Leadership'}});
 add('p1-token','player-photo',{x:0.4,y:0.4,width:0.05,height:0.05},{componentId:'command',quantity:3,values:{observedColor:'빨강'}});
 return {items,get:(i:PhotoMapItem)=>info.get(i.pieceId)!};
}

test('the galaxy photo becomes a hex map with Mecatol at the centre; units sit on their tile; the rest stays photo-positioned',()=>{
 const {items,get}=scene(),map=projectPhotoMap(ti4,items,get);
 assert.ok(map.galaxy);assert.equal(map.galaxy.evidenceId,'galaxy-photo');
 assert.equal(map.galaxy.tiles.length,7);
 const mecatol=map.galaxy.tiles.find(t=>t.tile?.id==='18')!;assert.deepEqual([mecatol.q,mecatol.r],[0,0]);
 const t19=map.galaxy.tiles.find(t=>t.tile?.id==='19')!,t41=map.galaxy.tiles.find(t=>t.tile?.id==='41')!;
 const groups=groupOccupants(map.galaxy.occupants,get);
 const reds=groups.find(g=>g.color==='빨강'&&g.kind==='전함')!;assert.equal(reds.count,3);assert.deepEqual([reds.q,reds.r],[t19.q,t19.r]);
 const blue=groups.find(g=>g.kind==='명령 토큰')!;assert.deepEqual([blue.q,blue.r],[t41.q,t41.r]);
 assert.deepEqual(map.galaxy.offMap.map(i=>i.pieceId).sort(),['card','u-far']);
 assert.deepEqual(map.panels.map(p=>p.evidenceId),['player-photo']);
});

test('without a declaration, or when the tiles do not form a grid, every photo stays a plain photo panel',()=>{
 const {items,get}=scene();
 const plain=projectPhotoMap(null,items,get);assert.equal(plain.galaxy,null);assert.deepEqual(plain.panels.map(p=>p.evidenceId).sort(),['galaxy-photo','player-photo']);
 const scattered=items.map((i,n)=>get(i).componentId==='systems'?{...i,box:{...i.box,x:(n*0.37)%0.9,y:(n*0.61)%0.9}}:i);
 assert.equal(projectPhotoMap(ti4,scattered,get).galaxy,null);
});
