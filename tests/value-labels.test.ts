// 출시 준비 1단계 막힌 곳 4(사용자 결정 2026-12-10, 방안 A): 판독 답의 자유 글 값을 화면에서만 우리말로 바꾼다.
// 요청과 저장된 값은 그대로다. 표(gamepacks/policies/value-labels.json)는 게임별이고, 조회 코드는 게임을 모른다.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {catalogPacks} from '../gamepacks/catalog';import {emptyGameReadout,setReadoutValue,componentDefinition} from '../shared/readouts/registry';
import {valueLabel,colourLabel,valueLabelGames} from '../shared/valueLabels';import {pieceFaceValues} from '../src/pieceFaceValues';
const table=JSON.parse(readFileSync(new URL('../gamepacks/policies/value-labels.json',import.meta.url),'utf8'));
const fixture=(game:string,componentId:string,values:Record<string,any>)=>{const pack=catalogPacks.find(p=>p.id===game)!;let readout=emptyGameReadout(pack,componentId);for(const [id,value] of Object.entries(values))readout=setReadoutValue(pack,readout,id,value);return {pack,piece:{id:'p',componentId,variant:null,quantity:1,label:'',anchor:'',evidenceId:null,region:null,readout}};};

test('a written value is replaced when it equals a table phrase or holds it as whole words; the longest phrase wins; anything else is left alone',()=>{
 const ti4=(v:unknown)=>valueLabel('twilight-imperium-4','units','unitType',v);
 assert.equal(ti4('ship'),'함선');assert.equal(ti4('Small Ship'),'함선');assert.equal(ti4('flagged base structure'),'시설');assert.equal(ti4('war sun'),'워 선');
 assert.equal(ti4('space dock'),'우주 도크');assert.equal(ti4('warship'),'함선');assert.equal(ti4('spaceship'),undefined,'only whole words match');
 assert.equal(ti4('something else'),undefined);assert.equal(ti4(null),undefined);assert.equal(ti4(3),undefined);
 assert.equal(valueLabel('twilight-imperium-4','systems','planets','two planets'),'행성 2개');assert.equal(valueLabel('twilight-imperium-4','systems','planets','planet with galaxy swirl'),'행성');
 assert.equal(valueLabel('agricola','goods','resourceType','wild boar'),'멧돼지');assert.equal(valueLabel('agricola','people','pieceType','family member'),'가족');
 assert.equal(valueLabel('twilight-imperium-4','units','printedName','ship'),undefined,'another property has no table');
 assert.equal(valueLabel('cascadia','habitat','habitats','river, forest'),'강, 숲','several values are replaced one by one');assert.equal(valueLabel('cascadia','habitat','wildlifeIcons','hawk, elk, owl'),'매, 엘크, owl','an unknown part stays as written');
 assert.equal(valueLabel('cascadia','habitat','habitats','desert, tundra'),undefined);assert.equal(valueLabel('codenames','covers','coverType','red'),'빨간 요원');
 assert.equal(valueLabel('no-such-game','units','unitType','ship'),undefined);assert.equal(valueLabel(undefined,'units','unitType','ship'),undefined);
});
test('a colour written with other words is shown as its colour words; unknown wording stays as written',()=>{
 assert.equal(colourLabel('orange token'),'주황');assert.equal(colourLabel('blue metallic'),'파랑');assert.equal(colourLabel('yellow and black triangular token'),'노랑·검정');
 assert.equal(colourLabel('clear glass'),'투명');assert.equal(colourLabel('26'),undefined);assert.equal(colourLabel(null),undefined);
});
test('the table names only real games, components and free-text properties, and never a printed name',()=>{
 assert.deepEqual(valueLabelGames().sort(),Object.keys(table.games).sort());
 for(const [game,components] of Object.entries(table.games as Record<string,any>)){
  const pack=catalogPacks.find(p=>p.id===game);assert(pack,game);
  for(const [componentId,properties] of Object.entries(components as Record<string,any>)){
   const definition=componentDefinition(pack,componentId);assert(definition,game+'/'+componentId);
   for(const [propertyId,entries] of Object.entries(properties as Record<string,Record<string,string>>)){
    const field:{id:string;type:string}|undefined=definition.fields.find((f:{id:string})=>f.id===propertyId);assert(field,game+'/'+componentId+'/'+propertyId);assert.equal(field.type,'text',propertyId+' is free text');
    assert(!/printed|label|name/i.test(propertyId),'printed text is never replaced: '+propertyId);
    for(const [from,to] of Object.entries(entries)){assert.equal(from,from.toLowerCase());assert.match(to,/[가-힣A-Z]/);}
   }
  }
 }
});
test('the screen shows the replaced words while the stored value stays as the reader wrote it',()=>{
 const f=fixture('twilight-imperium-4','units',{observedColor:'blue metallic',unitType:'small ship'}),before=structuredClone(f.piece),rows=pieceFaceValues(f.pack,f.piece);
 assert.equal(rows.find(r=>r.id==='observedColor')!.text,'파랑');assert.equal(rows.find(r=>r.id==='unitType')!.text,'함선');
 assert.equal(rows.find(r=>r.id==='unitType')!.rawText,'small ship');assert.deepEqual(f.piece,before,'nothing is written back');
 const card=pieceFaceValues(fixture('twilight-imperium-4','cards',{face:'front',printedName:'LEADERSHIP',cardType:'strategy'}).pack,fixture('twilight-imperium-4','cards',{face:'front',printedName:'LEADERSHIP',cardType:'strategy'}).piece);
 assert.equal(card.find(r=>r.id==='printedName')!.text,'LEADERSHIP','a printed name is shown as printed');assert.equal(card.find(r=>r.id==='cardType')!.text,'전략');
 const other=pieceFaceValues(fixture('twilight-imperium-4','units',{observedColor:'red',unitType:'mystery piece'}).pack,fixture('twilight-imperium-4','units',{observedColor:'red',unitType:'mystery piece'}).piece);
 assert.equal(other.find(r=>r.id==='observedColor')!.text,'빨강');assert.equal(other.find(r=>r.id==='unitType')!.text,'mystery piece','a value outside the table is shown as written');
});
