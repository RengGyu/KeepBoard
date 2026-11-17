// Frozen bc68514 selector oracle. Update only with an explicit baseline change.
import type {FaceRow,CompactFaceContext} from '../../src/pieceFaceValues';
const identityKey=(value:string)=>value.trim().toLocaleLowerCase();
export function bc68514CompactFaceContent(rows:FaceRow[],card:boolean,context?:CompactFaceContext,face?:unknown){
 const back=face==='back',known=rows.filter(f=>!f.unknown&&!f.absent),visible=known.filter(f=>!f.color);
 const nameField=(f:FaceRow)=>/^(printedName|name|title)$/i.test(f.id)||/이름/.test(f.label);
 const namePriority=(f:FaceRow)=>['printedname','name','title'].indexOf(f.id.toLocaleLowerCase())<0?3:['printedname','name','title'].indexOf(f.id.toLocaleLowerCase());
 const title=visible.filter(nameField).sort((a,b)=>namePriority(a)-namePriority(b))[0];
 const identifying=(f:FaceRow)=>(f.type==='text'||f.type==='enum')&&f.rawText!==null&&!f.literalNumberText&&!f.numeric&&!/(?:colou?r|suit)/i.test(f.id)&&!/색/.test(f.label);
 const kindEqual=(f:FaceRow)=>context?.componentNames.some(name=>[f.text,f.rawText].some(value=>value!==null&&identityKey(value)===identityKey(name)));
 const identityChip=visible.find(f=>!nameField(f)&&identifying(f)&&!kindEqual(f));
 const numbers=visible.filter(f=>f!==title&&(f.type==='integer'||f.numeric||f.literalNumberText));
 const primary=numbers.find(f=>/^(number|dieValue|value|printedValue)$/i.test(f.id)||/숫자|눈 값/.test(f.label))??numbers[0];
 const numericTitle=!!title&&primary?.text===title.text,main=numericTitle?undefined:primary;
 const auxiliary=numbers.filter(f=>f!==primary).slice(0,1),unknowns=rows.filter(f=>f.unknown),needsName=card||rows.some(nameField);
 return {title:back?undefined:title,numericTitle:!back&&numericTitle,main:back?undefined:main,auxiliary:back?[]:auxiliary,unknowns:back?[]:unknowns,unknownBadges:back?[]:unknowns.filter(f=>!(needsName&&!title&&nameField(f))),back,identityText:back?'뒷면':title?.text??(needsName?'이름 미확인':undefined),identityChip:back?undefined:identityChip};
}
