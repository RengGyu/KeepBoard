import type {GamePack} from '../shared/types';
import type {PhotoDefinition} from '../shared/lightweightRecognition';
/**
 * 간단 화면의 종류(componentId) 규격(2026-12-17 사용자 지적: 타일이 미사일 모양 말로, 전투기가 승점·카드로 바뀌면 안 된다).
 * 물리 분류는 게임팩 runtime.components[].kind(tile·piece·token·card·board·marker·die …)에서 온다. 모든 게임의 모든 촬영 정의 종류에 값이 있다.
 * 카탄만 종류 이름을 그대로 kind로 쓰므로, 일반 분류의 하위임이 분명한 것만 묶는다(지형=타일, 숫자 토큰=토큰, 도로·개척지·도시·도둑=말, 자원·발전 카드=카드).
 * 그 밖의 이름(harbor·deck·container·zone·sheet·counter 등)은 자기 이름 하나가 분류다(애매하면 덜 보인다). 'unknown'은 분류 없음.
 */
const ALIAS:Record<string,string>={terrain:'tile','number-token':'token',road:'piece',settlement:'piece',city:'piece',robber:'piece','resource-card':'card','development-card':'card'};
/** 한 종류의 물리 분류. 모르면(종류 없음·'unknown'·게임팩에 없음) null. */
export function kindCategory(pack:Pick<GamePack,'runtime'>|undefined,componentId:string|null|undefined):string|null{
 const kind=componentId?pack?.runtime?.components.find(c=>c.id===componentId)?.kind:undefined;
 return !kind||kind==='unknown'?null:ALIAS[kind]??kind;
}
/**
 * 조각 하나를 바꿀 수 있는 종류: 읽은 종류와 물리 분류가 같고, 촬영 정의에서 같은 영역에 함께 놓이는 것(후보 순서 유지).
 * 기준은 사람이 고치기 전의 읽은 종류다(고쳐도 기준이 흔들리지 않고 원래 종류로 늘 돌아갈 수 있다).
 * 읽은 종류의 분류를 모르면(종류 미확인) 제한할 근거가 없으므로 후보 전부를 그대로 준다(지금까지와 같음).
 */
export function compatibleKinds({pack,definition,readKind,candidates}:{pack:Pick<GamePack,'runtime'>|undefined;definition?:Pick<PhotoDefinition,'areas'>;readKind:string|null;candidates:readonly string[]}):string[]{
 const category=kindCategory(pack,readKind);if(!category)return [...candidates];
 const areas=(definition?.areas??[]).filter(a=>a.componentIds.includes(readKind!));
 return candidates.filter(id=>id===readKind||kindCategory(pack,id)===category&&(!areas.length||areas.some(a=>a.componentIds.includes(id))));
}
/**
 * 판 위 층(작을수록 밑): 판·구역 → 타일 → 카드 → 토큰·표식 → 말·주사위. 분류를 모르면 토큰 층(타일보다 위라 눌리고, 말보다 밑).
 * 같은 층 안에서는 읽은 순서를 지킨다(SimpleBoardView). 고르기·종류 바꾸기로 층이 바뀌지 않는다(종류는 같은 분류 안에서만 바뀐다).
 */
const LAYER:Record<string,number>={board:0,zone:0,sheet:0,container:0,tile:1,harbor:2,card:2,deck:2,token:3,marker:3,counter:3,piece:4,die:4};
export function boardLayer(category:string|null):number{return category===null?3:LAYER[category]??3;}
