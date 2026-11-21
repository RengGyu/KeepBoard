import {effectiveRuleValues,type EffectiveRuleValue} from '../shared/ruleValues';
import type {GenericPiece} from '../shared/genericRecord';
import type {GamePack} from '../shared/types';
import type {ArtMapping} from './artResolver';
import {GameComponentArt} from './GameComponentArt';
import {pieceSymbolFor,pieceSymbolHref} from './realBoards';
import {readoutColor,readoutDieArt} from './pieceReadoutArt';
import {compactFaceContent,compactFaceForPiece,compactPropertyLabel,compactCategoryText,compactFaceHeight,pieceFaceValues,type CompactFaceContext} from './pieceFaceValues';
import {CompactName} from './CompactName';
import {CardNameCaption} from './CardNameCaption';
import {compactFaceParts,categoryFaceAttributes} from './CompactFaceParts';
import './piece-face-values.css';
/** A null style is a known category, not a guessed first commercial subtype. Never writes to the record. */
export function GenericPieceArt({pack,piece,mapping,size=52,symbols,requestedPropertyIds,artPending=false,compact=false,effectiveValues,ruleEffective=false,displayContext}:{pack:GamePack;piece:GenericPiece;mapping?:ArtMapping;size?:number;symbols?:string[];requestedPropertyIds?:readonly string[];artPending?:boolean;compact?:boolean;effectiveValues?:Record<string,EffectiveRuleValue>;ruleEffective?:boolean;displayContext?:CompactFaceContext}){
 const values=effectiveValues??(compact||ruleEffective?effectiveRuleValues({piece,valueDomains:pack.restorationProfile?.stateTemplate?.valueDomains[piece.componentId??'']}):undefined),displayValues=values?Object.fromEntries(Object.entries(values).map(([id,v])=>[id,v.status==='known'?v.value:null])):undefined;
 const component=pack.runtime?.components.find(c=>c.id===piece.componentId);
 const gameId=pack.runtime?.source.gameId;
 const rawFaceValues=pieceFaceValues(pack,piece,requestedPropertyIds,values),card=component?.kind==='card',compactContent=compact?compactFaceForPiece(pack,piece,{requestedPropertyIds,effectiveValues:values,context:displayContext}):undefined,content=compactContent??compactFaceContent(rawFaceValues,card);
 const faceValues=compactContent?.rows??rawFaceValues;
 if(compact&&content.back)return <span className="piece-face-values is-compact-face is-back-face" aria-label="뒷면" style={{'--piece-size':`${size}px`,'--compact-face-height':'44px'} as import('react').CSSProperties}><span className="piece-face-content"><CompactName data-compact-name>뒷면</CompactName></span></span>;
 const die=symbols?readoutDieArt(pack,piece,symbols,displayValues):undefined;
 if(die&&gameId){
  const label=`${component!.name} · 색 ${readoutColor(die.colorName)?.label??'미확인'} · 눈 ${die.number??'미확인'}`;
  return <svg className="real-piece" viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={label} style={{color:die.color??'#d8dde5'}}>{die.symbol?<use href={pieceSymbolHref(gameId,die.symbol)}/>:<><rect x="13" y="13" width="94" height="94" rx="20" fill={die.color??'#d8dde5'} stroke="#16305c" strokeWidth="5"/><text x="60" y="62" textAnchor="middle" dominantBaseline="middle" fill={die.colorName==='black'?'#ffffff':'#16305c'} fontSize={die.number===null?16:48} fontWeight="700">{die.number??'눈 미확인'}</text>{!die.colorName&&<text x="60" y="102" textAnchor="middle" fill="#16305c" fontSize="11">색 미확인</text>}</>}</svg>;
 }
 const compactUnknowns=content.unknownBadges;
 const basisLabel=(id:string)=>values?.[id]?.basis==='rule'?' · 칸 규칙':'';
 const fullLabel=faceValues.map(f=>f.label+' '+(f.unknown?'미확인':f.text)+basisLabel(f.id)).join(' · ');
 const face=(art:import('react').ReactNode)=>faceValues.length||compact?<span className={'piece-face-values'+(compact?' is-compact-face':'')+(card?' is-card-face':component?.kind==='tile'?' is-tile-face':' is-token-face')} aria-label={(card&&content.identityText?content.identityText+' · ':'')+fullLabel} style={{'--piece-size':`${size}px`,'--compact-face-height':`${compactFaceHeight(content)}px`,'--piece-color':faceValues.find(f=>f.color)?.color??'#eef1f4'} as import('react').CSSProperties}><span className="piece-face-art" aria-hidden="true">{art}</span><span className="piece-face-content">
  {compact?<>
   {content.parts.length?compactFaceParts(content.parts):content.identityText&&<CompactName {...categoryFaceAttributes(content.title)} data-compact-name data-compact-property={content.title?.id} className={'piece-card-title'+(!content.title?' is-unconfirmed':'')+(content.numericTitle?' is-number-title':'')} data-compact-value={content.numericTitle?'primary':undefined} title={(content.identityText??'이름 미확인')+(content.title?basisLabel(content.title.id):'')}>{content.identityText}</CompactName>}
   {content.identityChip&&<span {...categoryFaceAttributes(content.identityChip)} className="compact-identity-chip" data-compact-identity={content.identityChip.id} data-compact-category={content.categoryChip?content.identityChip.id:undefined} title={content.identityChip.rawText??content.identityChip.text} aria-label={content.identityChip.label+' '+(content.identityChip.rawText??content.identityChip.text)}>{content.identityChip.categoryPresentation?compactCategoryText(content.identityChip):content.identityChip.rawText??content.identityChip.text}</span>}
   {content.main&&<span className="is-number is-primary" title={content.main.label+basisLabel(content.main.id)}><small>{content.main.label}</small><strong data-compact-value="primary" data-compact-property={content.main.id} style={{fontSize:Math.min(22,Math.max(10,72/content.main.text.length))}}>{content.main.text}</strong></span>}
   {content.auxiliary.map(f=><span key={f.id} className={"is-auxiliary"+(f===content.preservedName?" is-preserved-name":"")} title={f.label+' · '+(f.id==='cardType'?f.rawText??f.text:f.text)+basisLabel(f.id)}>{!(f===content.preservedName&&f.id.toLowerCase()==='printedname')&&<small>{compactPropertyLabel(f.label)}</small>}<strong data-compact-property={f.id} data-compact-value={f===content.preservedName?undefined:"auxiliary"} data-compact-preserved-name={f===content.preservedName?f.id:undefined}>{f.text}</strong></span>)}
   {compactUnknowns.length>0&&<span className="is-unknown compact-unknowns" data-compact-unknown-properties={JSON.stringify(compactUnknowns.map(f=>f.id))} aria-label={compactUnknowns.map(f=>f.label+' 미확인').join(' · ')} title={compactUnknowns.map(f=>f.label+' 미확인').join(' · ')}><strong>미확인 {compactUnknowns.length}</strong></span>}
   {!card&&!faceValues.some(f=>!f.unknown&&!f.absent)&&!content.unknowns.length&&<span className="compact-category"><strong>{component?'속성 미확인':'종류 미확인'}</strong></span>}
  </>:faceValues.map(f=><span key={f.id} className={f.unknown?'is-unknown':f.numeric?'is-number':f.color?'is-color':'is-text'} title={f.label+(values?.[f.id]?.basis==='rule'?' · 칸 규칙':'')}><small>{f.label}</small><CardNameCaption pieceId={piece.id} propertyId={card&&(content.title?.id===f.id||content.preservedName?.id===f.id)?f.id:undefined}><strong data-compact-property={f.id} data-compact-name={card&&(content.title?.id===f.id||content.preservedName?.id===f.id)||undefined}>{f.unknown?'속성 미확인':f.text}</strong></CardNameCaption></span>)}
 </span></span>:art;
 if(artPending)return face(<GameComponentArt kind="unknown" label={(component?.name??'구성물')+' · 그림 확인 중'} size={size}/>);
 // A completed real board ships symbols for pieces that had no dedicated art; they replace the neutral category shape.
 const symbol=!piece.variant&&component&&symbols?pieceSymbolFor(symbols,component.id):undefined;
 if(symbol&&gameId)return face(<svg className="real-piece" viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={piece.label||component!.name}><use href={pieceSymbolHref(gameId,symbol)}/></svg>);
 if(compact&&!component)return face(null);
 if(piece.variant||!component)return face(<GameComponentArt game={pack.runtime?.source.gameId} mapping={mapping} componentId={piece.componentId??'__unknown'} kind="unknown" variant={piece.variant??undefined} label={piece.label||component?.name||'미확인 실물'} size={size}/>);
 const asset=component.kind==='card'?'common.card-shell':component.kind==='tile'||component.kind==='board'?'common.area-zone':component.kind==='die'||component.kind==='dice'||component.kind==='cube'?'common.cube':'common.token-shell';
 const neutral:ArtMapping={game_id:'display-category',name_ko:'종류 대표 그림',name_en:'Category',components:[{component_id:component.id,name:component.name,kind:component.kind,status:'common-reuse',owner_color_supported:false,color_role:'fixed-semantic',variants:[{name:'category-only',layers:[{asset_id:asset}]}]}]};
 return compact?face(null):face(<GameComponentArt game={pack.runtime?.source.gameId} mapping={neutral} componentId={component.id} kind={component.kind} variant="category-only" size={size} label={component.name+' · 종류 대표 그림'}/>);
}
