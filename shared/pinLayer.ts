import type {ObservationBox} from './lightweightRecognition';
/**
 * 핀 층(19회차): 읽은 물건을 칸에 넣지 않고, 읽은 상자의 가운데에 그대로 꽂는다.
 * 게임별 자료가 필요 없다. 상자가 없거나 사진을 모르는 물건은 버리지 않고 unplaced로 돌려준다.
 */
export interface PinItem {assertionId:string;pieceId:string;evidenceId:string|null;box:ObservationBox|null}
export interface Pin {assertionId:string;pieceId:string;evidenceId:string;box:ObservationBox;x:number;y:number}
export interface PinLayer {photos:{evidenceId:string;pins:Pin[]}[];unplaced:PinItem[]}

const usable=(b:ObservationBox|null):b is ObservationBox=>!!b&&[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>0&&b.height>0;

export function pinLayer(items:readonly PinItem[],photoIds:readonly string[]):PinLayer{
 const byPhoto=new Map(photoIds.map(id=>[id,[] as Pin[]])),unplaced:PinItem[]=[];
 for(const i of items){
  const pins=i.evidenceId?byPhoto.get(i.evidenceId):undefined;
  if(!pins||!usable(i.box)){unplaced.push(i);continue;}
  pins.push({assertionId:i.assertionId,pieceId:i.pieceId,evidenceId:i.evidenceId!,box:i.box,x:i.box.x+i.box.width/2,y:i.box.y+i.box.height/2});
 }
 return {photos:[...byPhoto].filter(([,pins])=>pins.length).map(([evidenceId,pins])=>({evidenceId,pins})),unplaced};
}
