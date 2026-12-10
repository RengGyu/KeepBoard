// Structural check of the 120 game packs, computed from the real pack data (no audit text, no model, no network).
// usage: npx tsx docs/release-step1/cloud/packs-structure-check.mts            (writes packs-structure-check.json next to this file)
// Reads only: docs/research/game-specs-120/games/*.json (canonical source), gamepacks/generated/game-essentials.json,
// game-photo-definitions/index.json, shared/readouts/catalogs/*.json, docs/KeepBoard-게임목록-120종.csv. Writes nothing else.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,'../../..');
const J=(p:string)=>JSON.parse(fs.readFileSync(path.join(repo,p),'utf8'));
const specDir='docs/research/game-specs-120/games';
const specs:Record<string,any>=Object.fromEntries(fs.readdirSync(path.join(repo,specDir)).filter(f=>f.endsWith('.json')).map(f=>{const s=J(specDir+'/'+f);return [s.game_id,s];}));
const packs:any[]=J('gamepacks/generated/game-essentials.json');
const photo:any[]=J('game-photo-definitions/index.json').games;
const catalogs:Record<string,any>={};for(const f of fs.readdirSync(path.join(repo,'shared/readouts/catalogs')))Object.assign(catalogs,J('shared/readouts/catalogs/'+f));
const order=fs.readFileSync(path.join(repo,'docs/KeepBoard-게임목록-120종.csv'),'utf8').replace(/^﻿/,'').trim().split('\n').slice(1).map(l=>{const c=l.split(',');return {rank:+c[0],title:c[1],english:c[2]};});
// The seven games another session is editing: computed here too, but flagged so the plan can leave them out.
const OTHER_SESSION=new Set(['gaia-project','terra-mystica','concordia','stone-age','hanabi','voidfall','twilight-imperium-4']);
// A property that names a player. In the readout catalogs these have type "player"; the three native packs use ownerId.
const OWNER_IDS=new Set(['owner','ownerId','controller','holder','claimedBy','linkedPlayer','assignee','occupiedBy','masterBuilder']);
const TRACK_FIELD=/score|point|\bvp\b|victory|track|reputation|appeal|conservation|income|prestige|fame|influence|popularity|점수|승점|벌점|트랙|수입|명성|평판|인기|전력|영향력/i;
const NOT_TRACK=/^(pending|note|turn|phase|round|mode|variant|edition|currentPlayer)$/;
const MARKER_PROP=/^(trackValue|trackPosition|trackType|trackLabel|scoreTrack|scoreValue|markerType|markerZone|points|displayValue|level|stage)$/;
const MARKER_NAME=/score|track|marker|점수|승점|트랙|표식|마커|말판|단계/i;
// Name words that contradict the declared kind (only unambiguous pairs).
const KIND_WORDS:[RegExp,string[]][]=[[/카드|card/i,['card','resource-card','development-card','deck']],[/타일|tile/i,['tile','terrain']],[/토큰|token/i,['token','number-token','marker','counter']],[/주사위|dice|\bdie\b/i,['die']],[/보드|개인판|점수판|board|sheet|시트/i,['board','sheet']]];
const rankOf=(g:any)=>order.find(o=>o.title===g.title||o.english===g.title)?.rank??null;
const games:any[]=[];
for(const pack of packs){
 const gameId=pack.runtime?.source?.gameId??pack.id,spec=specs[gameId],def=photo.find(d=>d.packId===pack.id),cat=catalogs[gameId];
 if(!spec||!def)throw Error('missing source or photo definition: '+pack.id);
 const specAreas:any[]=spec.layout.areas,defAreas:any[]=def.areas;
 const components=(def.components as any[]).map(c=>{
  const rc=pack.runtime.components.find((r:any)=>r.id===c.id),sc=spec.components.find((s:any)=>s.id===c.id);
  const visible=c.properties.map((p:any)=>p.id),manual=c.manualPropertyIds??[];
  const playerTyped=(cat?.components.find((x:any)=>x.id===c.id)?.fields??[]).filter((f:any)=>f.type==='player').map((f:any)=>f.id);
  const ownerProps=[...new Set([...visible,...manual].filter(p=>OWNER_IDS.has(p)).concat(playerTyped))];
  const inSpec=specAreas.filter(a=>a.component_ids.includes(c.id)),inDef=defAreas.filter(a=>a.componentIds.includes(c.id));
  return {id:c.id,name:rc?.name??sc?.name??null,kind:rc?.kind??sc?.kind??null,visible,manual,ownerProps,
   specAreas:inSpec.map(a=>({id:a.id,scope:a.scope,visibility:a.visibility})),photoAreas:inDef.map(a=>({id:a.id,partition:a.partition}))};
 });
 // 1. Components in no area. "spec": in no layout area at all. "photo": in a spec area but in none the photo reading sees (hidden/physical only).
 const noArea=components.filter(c=>!c.specAreas.length&&!c.photoAreas.length).map(c=>({id:c.id,name:c.name,kind:c.kind}));
 const hiddenOnly=components.filter(c=>c.specAreas.length&&!c.photoAreas.length).map(c=>({id:c.id,name:c.name,kind:c.kind,specAreas:c.specAreas.map((a:any)=>a.id)}));
 const specOnlyComponents=spec.components.filter((s:any)=>!components.some(c=>c.id===s.id)).map((s:any)=>s.id);
 // 2. No owner-like property although another component of the same pack has one.
 // "areaGivesOwner": every area the component sits in is a player area, so the area already says whose it is.
 const anyOwner=components.some(c=>c.ownerProps.length);
 const ownerGap=!anyOwner?[]:components.filter(c=>!c.ownerProps.length&&c.kind!=='board'&&c.kind!=='sheet').map(c=>{
  const scopes=c.specAreas.map((a:any)=>a.scope),inPublic=scopes.includes('public'),inPlayer=scopes.includes('player');
  return {id:c.id,name:c.name,kind:c.kind,inPublicArea:inPublic,inPlayerArea:inPlayer,areaGivesOwner:inPlayer&&!inPublic,
   // Strongest signal: the same kind of thing sits both on a shared area and on a player area, and nothing says whose it is.
   signal:!c.specAreas.length?'no-area':inPublic&&inPlayer?'shared-and-player-area':inPublic?'shared-area-only':inPlayer?'player-area-only':'hidden-area-only'};
 });
 const ownerBoards=!anyOwner?[]:components.filter(c=>!c.ownerProps.length&&(c.kind==='board'||c.kind==='sheet')&&c.specAreas.some((a:any)=>a.scope==='public')&&c.specAreas.some((a:any)=>a.scope==='player')).map(c=>c.id);
 // 3. A track/score state field but no marker component.
 const trackFields=(pack.fields as any[]).filter(f=>f.type!=='json'&&!NOT_TRACK.test(f.key)&&(TRACK_FIELD.test(f.key)||TRACK_FIELD.test(f.label??''))).map(f=>({key:f.key,label:f.label,type:f.type,scope:f.scope}));
 const markers=components.filter(c=>c.kind==='marker'||c.kind==='counter'||MARKER_NAME.test(c.id)||MARKER_NAME.test(c.name??'')||[...c.visible,...c.manual].some((p:string)=>MARKER_PROP.test(p))).map(c=>({id:c.id,name:c.name,kind:c.kind,by:c.kind==='marker'||c.kind==='counter'?'kind':MARKER_NAME.test(c.id)||MARKER_NAME.test(c.name??'')?'name':'property'}));
 const strictMarkers=markers.filter(m=>m.by!=='property');
 // 4. Name says one kind of thing, kind says another.
 const kindMismatch=components.flatMap(c=>{const hits=KIND_WORDS.filter(([re])=>re.test(c.name??''));if(!hits.length||hits.some(([,ks])=>ks.includes(c.kind)))return [];return [{id:c.id,name:c.name,kind:c.kind,nameSuggests:hits.map(([,ks])=>ks[0])}];});
 games.push({gameId,packId:pack.id,title:pack.title,rank:rankOf(pack),otherSession:OTHER_SESSION.has(gameId),nativeBridge:def.nativeBridge,
  sourceFile:`${specDir}/${gameId}.json`,componentCount:components.length,
  areas:specAreas.map(a=>({id:a.id,name:a.name,scope:a.scope,visibility:a.visibility,components:a.component_ids,photo:defAreas.some(d=>d.id===a.id)})),
  components,specOnlyComponents,
  checks:{noArea,hiddenOnly,ownerGap,ownerGapPossibleBoards:ownerBoards,packHasOwnerProperty:anyOwner,
   trackFields,markers,trackFieldNoMarker:trackFields.length>0&&markers.length===0,trackFieldNoStrictMarker:trackFields.length>0&&strictMarkers.length===0,kindMismatch}});
}
games.sort((a,b)=>(a.rank??999)-(b.rank??999)||a.gameId.localeCompare(b.gameId));
const count=(f:(g:any)=>boolean)=>games.filter(f).length,sum=(f:(g:any)=>number)=>games.reduce((n,g)=>n+f(g),0);
const strong=(g:any)=>g.checks.ownerGap.filter((o:any)=>o.signal==='shared-and-player-area'||o.signal==='shared-area-only'||o.signal==='no-area');
const summary={packs:games.length,unranked:games.filter(g=>g.rank===null).map(g=>g.gameId),
 noArea:{packs:count(g=>g.checks.noArea.length>0),components:sum(g=>g.checks.noArea.length),ids:games.filter(g=>g.checks.noArea.length).map(g=>g.gameId+': '+g.checks.noArea.map((c:any)=>c.id).join(','))},
 hiddenOnly:{packs:count(g=>g.checks.hiddenOnly.length>0),components:sum(g=>g.checks.hiddenOnly.length)},
 ownerGap:{packsWithNoOwnerPropertyAtAll:games.filter(g=>!g.checks.packHasOwnerProperty).map(g=>g.gameId),packs:count(g=>g.checks.ownerGap.length>0),components:sum(g=>g.checks.ownerGap.length),
  packsWithSharedAreaSignal:count(g=>strong(g).length>0),componentsWithSharedAreaSignal:sum(g=>strong(g).length),
  bySignal:Object.fromEntries(['no-area','shared-and-player-area','shared-area-only','player-area-only','hidden-area-only'].map(s=>[s,sum(g=>g.checks.ownerGap.filter((o:any)=>o.signal===s).length)]))},
 trackFieldNoMarker:{packsWithTrackField:count(g=>g.checks.trackFields.length>0),packs:games.filter(g=>g.checks.trackFieldNoMarker).map(g=>g.gameId),packsNoStrictMarker:games.filter(g=>g.checks.trackFieldNoStrictMarker).map(g=>g.gameId)},
 kindMismatch:{packs:count(g=>g.checks.kindMismatch.length>0),components:sum(g=>g.checks.kindMismatch.length)}};
const out={version:'packs-structure-check-v1',inputs:[specDir,'gamepacks/generated/game-essentials.json','game-photo-definitions/index.json','shared/readouts/catalogs','docs/KeepBoard-게임목록-120종.csv'],
 definitions:{noArea:'component listed in no layout area of the source specification and in no photo-definition area',
  hiddenOnly:'component only in areas the photo reading does not see (shared-secret piles kept physically); not a gap by itself',
  ownerGap:'non-board component with no player-typed property (owner, ownerId, controller, holder, claimedBy, linkedPlayer, assignee, occupiedBy, masterBuilder) in a pack where another component has one; signal says where the component sits',
  trackFieldNoMarker:'pack has a non-scene state field whose key or label reads as a score or track, and no component that is a marker by kind, by name, or by a track-like property; NoStrictMarker ignores the property test',
  kindMismatch:'component name contains a word for one kind (card, tile, token, die, board) while its declared kind is another'},
 summary,games};
fs.writeFileSync(path.join(here,'packs-structure-check.json'),JSON.stringify(out,null,1)+'\n');
console.log(JSON.stringify(summary,null,1));
