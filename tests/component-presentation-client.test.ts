import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {readFile} from 'node:fs/promises';
import {gameDataAssets,selectedGameData} from '../tools/readouts/client-assets';
import {createGameDataLoader} from '../src/gameData';
import {gameDataPath} from '../shared/readouts/identity';
import {componentPresentation} from '../shared/readouts/componentPresentation';
import {catalogPacks} from '../gamepacks/catalog';
import type {GamePack} from '../shared/types';
const assets=await gameDataAssets(),pack=catalogPacks.find(p=>p.id==='machi-koro')!;
const payload=(p:GamePack)=>{const a=assets.get(gameDataPath(p));assert(a);return JSON.parse(a.source);};

test('selected-game assets carry only exact-game declarations; native/retired/unmatched declarations remain absent',async()=>{
 let withPresentation=0;
 for(const entry of assets.values()){
  const d=JSON.parse(entry.source);assert(!('games'in d));
  if(d.presentation){withPresentation++;assert.equal(d.presentation.gameId,d.photo.gameId);assert.equal(d.presentation.packId,d.photo.packId);assert.equal(d.presentation.sourceSHA,d.photo.sourceSHA);assert.equal(d.presentation.schema,d.readout.schema);assert(d.presentation.components.every((c:any)=>d.readout.components.some((f:any)=>f.id===c.componentId)));}
 }
 assert.equal(withPresentation,117);
 const oldDefs=JSON.parse(await readFile('shared/readouts/retired.json','utf8')),old=oldDefs.azul,base=catalogPacks.find(p=>p.id==='azul')!;
 const retired={...base,id:old.runtimePackId,version:old.packVersion,runtime:{...base.runtime!,source:{...base.runtime!.source,gameId:old.gameId,editionId:old.editionId,sha256:old.sourceSHA}}};assert.equal(payload(retired).presentation,null);assert.equal(componentPresentation(retired,'tiles'),undefined);
 const current=payload(pack);assert.equal(current.presentation.components.length,current.readout.components.length);assert.deepEqual(current.presentation.components.find((c:any)=>c.componentId==='cards').identityPropertyIds,['printedName']);
 const dominoPack=catalogPacks.find(p=>p.id==='kingdomino')!,domino=payload(dominoPack).presentation.components.find((c:any)=>c.componentId==='dominoes');assert.deepEqual(domino.categoryColors,componentPresentation(dominoPack,'dominoes')?.categoryColors);assert.deepEqual(domino.categoryColors.firstTerrain.forest,{color:'#397450',label:'숲'});assert.deepEqual(domino.allowedValues,componentPresentation(dominoPack,'dominoes')?.allowedValues);assert.equal(domino.categoryColorAliases.firstTerrain['숲'],'forest');
});

test('old payloads and optional mismatched display data never invalidate pinned old readouts',async()=>{
 for(const change of ['absent','schema','sourceSHA','packVersion','editionId','gameId','packId']){
  const d=payload(pack),before=JSON.stringify(d.readout);if(change==='absent')delete d.presentation;else d.presentation[change]='mismatch';
  const loader=createGameDataLoader(async()=>d);await loader.load(pack);assert.equal(loader.find(pack)?.presentation,undefined);assert.equal(JSON.stringify(loader.find(pack)?.readout),before);
 }
 const d=payload(pack),loader=createGameDataLoader(async()=>d);await loader.load(pack);assert.deepEqual(loader.find(pack)?.presentation,d.presentation);
 const wrong={...d,photo:{...d.photo,sourceSHA:'foreign'}};await assert.rejects(createGameDataLoader(async()=>wrong).load(pack),/판본/);
});

test('actual Vite browser alias exposes sparse shared API after one selected fetch; no full presentation catalog module',async()=>{
 const server=await createServer({configFile:false,plugins:[selectedGameData()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'}),original=globalThis.fetch,calls:string[]=[];
 globalThis.fetch=(async(url:any)=>{calls.push(String(url));const a=assets.get(String(url));return new Response(a?.source??'',{status:a?200:404,headers:{'Content-Type':'application/json'}});}) as typeof fetch;
 try{
  const api=await server.ssrLoadModule('/shared/readouts/componentPresentation.ts'),data=await server.ssrLoadModule('/src/gameData.ts');
  assert.equal(api.componentPresentation(pack,'cards'),undefined);assert.equal(calls.length,0);
  await data.loadGameData(pack);assert.equal(calls.length,1);assert.deepEqual(api.componentPresentation(pack,'cards'),componentPresentation(pack,'cards'));
  assert.deepEqual(api.displayNonApplicablePropertyIds(api.componentPresentation(pack,'cards'),{cardType:{status:'known',value:'landmark'}}),['activationNumber']);
  const cock=catalogPacks.find(p=>p.id==='cockroach-poker')!;assert.equal(api.componentPresentation(cock,'cards'),undefined);await data.loadGameData(cock);assert.equal(calls.length,2);assert.deepEqual(api.componentPresentation(cock,'cards').identityPropertyIds,['creature']);
  const dominoPack=catalogPacks.find(p=>p.id==='kingdomino')!;await data.loadGameData(dominoPack);assert.equal(calls.length,3);const domino=api.componentPresentation(dominoPack,'dominoes');assert.deepEqual(api.resolveCategoryColor(domino,'firstTerrain','숲'),{color:'#397450',label:'숲'});assert.deepEqual(domino.allowedValues.firstTerrain,['wheat field','forest','lake','grasslands','swamp','mine']);
  const registry=await server.ssrLoadModule('/shared/readouts/registry.ts');let numbered=registry.emptyGameReadout(dominoPack,'dominoes');numbered=registry.setReadoutValue(dominoPack,numbered,'face','front');numbered=registry.setReadoutValue(dominoPack,numbered,'tileNumber',47);numbered=registry.setReadoutValue(dominoPack,numbered,'face','back');assert.equal(numbered.values.tileNumber,47);assert.equal(registry.gameReadoutView(dominoPack,{componentId:'dominoes',evidenceId:null,readout:numbered}).status,'structured');
  const helper=await server.transformRequest('/shared/readouts/componentPresentation.ts'),client=await server.transformRequest('/src/gameData.ts');assert(helper&&client);assert.match(helper.code,/\/src\/gameData\.ts/);assert.doesNotMatch(helper.code,/componentPresentationSource|component-presentation\.generated/);assert.doesNotMatch(client.code,/component-presentation\.generated|\/catalogs\//);
 }finally{globalThis.fetch=original;await server.close();}
});
