import {CompactName} from './CompactName';
import {compactCategoryText,type CompactFacePart,type FaceRow} from './pieceFaceValues';

/** The colored semantic cell binds the displayed shorthand to its exact original value. */
export function categoryFaceAttributes(row:FaceRow|undefined){
 const value=row?.categoryPresentation;if(!row||!value)return {};
 const luminance=(hex:string)=>hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0),background=luminance(value.color),ink=luminance('#16305c');
 return {'data-compact-category-color':value.color,'data-compact-property':row.id,'data-compact-category-value':value.literal,style:{backgroundColor:value.color,color:(background+.05)/(ink+.05)>=1.05/(background+.05)?'#16305c':'#ffffff'}};
}

/** A physical component's authored parts, never a guessed split or separate selectable pieces. */
export function compactFaceParts(parts:readonly CompactFacePart[]){
 return <span className="compact-face-parts" style={{'--compact-part-count':parts.length} as import('react').CSSProperties}>
  {parts.map(part=><span className="compact-face-part" data-compact-part={part.id} key={part.id} aria-label={part.label} {...(part.categories.length===1?categoryFaceAttributes(part.categories[0]):{})}>
   {part.categories.map(row=><CompactName key={row.id} data-compact-name data-compact-property={row.id} data-compact-category-value={row.rawText??undefined} className={row.unknown?'is-unconfirmed':''} title={row.label+' · '+(row.rawText??row.text)} {...(part.categories.length>1?categoryFaceAttributes(row):{})}>{row.unknown?row.label+' 미확인':compactCategoryText(row)}</CompactName>)}
   {part.numbers.map(row=><span className="compact-part-number" key={row.id} title={row.label} aria-label={row.label+' '+(row.unknown?'미확인':row.text)}><strong data-compact-value={row.unknown?undefined:'part'} data-compact-property={row.id}>{row.unknown?'?':row.text}</strong><small>{row.label}</small></span>)}
  </span>)}
 </span>;
}
