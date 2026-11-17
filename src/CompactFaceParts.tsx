import {CompactName} from './CompactName';
import type {CompactFacePart} from './pieceFaceValues';

/** A physical component's authored parts, never a guessed split or separate selectable pieces. */
export function compactFaceParts(parts:readonly CompactFacePart[]){
 return <span className="compact-face-parts" style={{'--compact-part-count':parts.length} as import('react').CSSProperties}>
  {parts.map(part=><span className="compact-face-part" data-compact-part={part.id} key={part.id} aria-label={part.label}>
   {part.categories.map(row=><CompactName key={row.id} data-compact-name data-compact-property={row.id} className={row.unknown?'is-unconfirmed':''} title={row.label}>{row.unknown?row.label+' 미확인':row.text}</CompactName>)}
   {part.numbers.map(row=><span className="compact-part-number" key={row.id} title={row.label} aria-label={row.label+' '+(row.unknown?'미확인':row.text)}><strong data-compact-value={row.unknown?undefined:'part'} data-compact-property={row.id}>{row.unknown?'?':row.text}</strong><small>{row.label}</small></span>)}
  </span>)}
 </span>;
}
