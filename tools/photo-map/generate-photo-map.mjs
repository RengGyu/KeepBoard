// 사진 맵 선언(gamepacks/policies/photo-map.json)을 만든다. 게임별 칸 자산 대신
// "어떤 구성물로 격자를 맞추는지"와 인쇄된 타일 목록만 둔다. 타일 목록은 자산에서 그대로 옮기고 자산 SHA로 묶는다
// (자산이 바뀌면 tests/asset-pins.test.ts가 실패해 다시 만들게 된다).
// 실행: node tools/photo-map/generate-photo-map.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=v=>createHash('sha256').update(v).digest('hex');
const TI4='public/game-art/real-boards/twilight-imperium-4/board.json';
const bytes=readFileSync(TI4),board=JSON.parse(bytes.toString());
const tiles=board.tableModel.printedFacts.systems.map(s=>({
 id:s.id,type:s.type,planets:s.planets.map(p=>p.name),
 ...(s.anomaly.length?{anomaly:s.anomaly}:{}),...(s.wormhole.length?{wormhole:s.wormhole}:{}),...(s.faction?{faction:s.faction}:{}),
}));
const out={
 version:'photo-map-v1',
 note:'18회차: 손으로 그린 칸 자산 없이 사진에서 맵을 만든다. lattice 구성물의 상자 중심으로 격자를 맞추고(shared/hexLatticeFit.ts), occupant 구성물은 아래쪽 중심이 놓인 칸에 넣는다. 위치는 모두 추정이다. 선언이 없는 게임·영역은 원사진 위 실제 위치로 표시한다.',
 maps:[{
  gameId:'twilight-imperium-4',areaId:'galaxy',lattice:'hex',
  tileComponentId:'systems',occupantComponentIds:['units','command'],standingComponentIds:['units'],groupedComponentIds:['units','cards'],countColumns:[{componentId:'command',label:'명령'},{componentId:'trade',label:'교역품'}],
  origin:{tileId:'18',label:'Mecatol Rex'},
  catalogue:{assetPath:TI4,assetSHA:sha(bytes),pointer:'/tableModel/printedFacts/systems',tiles},
 }],
};
writeFileSync('gamepacks/policies/photo-map.json',JSON.stringify(out,null,1)+'\n');
console.log(JSON.stringify({maps:out.maps.length,tiles:tiles.length}));
