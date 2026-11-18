import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../docs/board-story/feedback/skip-css.mjs',import.meta.url);
const {registeredBoardLandmarks,layoutLandmarkLabels}=await import('../src/RegisteredBoardLandmarks');
const {GameBoardTemplateSurface}=await import('../src/GameBoardRecord');
const {nodes}=await import('./helpers/current-board-record');

test('landmarks retain separate source IDs with duplicate names and prioritize only actual incident members',()=>{
 const address={kind:'route-segment',fromCityId:'a',toCityId:'b'},member={ref:{assertionId:'assertion',pieceId:'original',field:'board',ownerId:null},piece:{id:'original'}},display:any={registered:{kind:'route-map'},board:{network:{cities:[{id:'a',label:'Same',x:0,y:0},{id:'b',label:'Same',x:10,y:10},{id:'c',label:'Other',x:20,y:20}]}},cells:[{registeredAddress:address,state:'occupied',pieces:[]}]};
 assert.deepEqual(registeredBoardLandmarks(display).map(l=>l.priority),[0,0,0],'occupied state without physical members is not occupancy');display.cells[0].pieces=[member];const labels=registeredBoardLandmarks(display,member.ref);assert.deepEqual(labels.map(l=>l.id),['a','b','c']);assert.deepEqual(labels.map(l=>l.priority),[2,2,0]);assert.equal(labels[0].label,labels[1].label);
 const before=JSON.stringify(display);registeredBoardLandmarks(display);assert.equal(JSON.stringify(display),before);
});

test('collision layout reserves selected/incident names before unoccupied labels and retains zoom space',()=>{
 const items=[{id:'empty',label:'same',x:25,y:10,width:40,height:12,priority:0},{id:'incident',label:'same',x:25,y:10,width:40,height:12,priority:1}];
 const fit=layoutLandmarkLabels(items,50,24);assert.equal(fit.get('incident')?.visible,true);assert.equal(fit.get('empty')?.visible,false);assert.equal(layoutLandmarkLabels(items,200,100).get('empty')?.visible,true);
 const blocked=layoutLandmarkLabels(items,50,24,[{x:0,y:0,width:50,height:24}]);assert([...blocked.values()].every(l=>!l.visible));
});

test('registered occupancy decoration requires original members, never merely occupied/unknown state',()=>{
 const display:any={registered:{kind:'fixed-grid',label:'fixture',sourcePointers:[]},board:null,bounds:[0,0,3,1],areaIds:[],cells:[{id:'empty-occupied',areaId:'a',slotId:null,state:'occupied',bounds:[0,0,1,1],pieces:[]},{id:'unknown',areaId:'a',slotId:null,state:'unknown',bounds:[1,0,1,1],pieces:[]}]};
 const tree=GameBoardTemplateSurface({display,pack:{id:'fixture',runtime:{components:[]}} as any,busy:false,onSelect(){}});assert.equal(nodes(tree).filter(n=>n.props?.['data-board-occupancy-outline']).length,0);assert.deepEqual(nodes(tree).filter(n=>n.props?.['data-template-cell']).map(n=>n.props['data-occupied-members']),[0,0]);
});


test('an occupied city name clears its own marker instead of being discarded as a collision',()=>{
 const a={id:'occupied-city',label:'San Francisco',x:13,y:40,width:68,height:13,priority:1};const placed=layoutLandmarkLabels([a],358,177,[{x:9.5,y:36.5,width:7,height:7}]).get(a.id)!;assert.equal(placed.visible,true);assert(placed.y+placed.height<36.5||placed.x>16.5||placed.x+placed.width<9.5||placed.y>43.5);
});
