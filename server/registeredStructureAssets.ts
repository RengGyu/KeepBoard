// Supported static imports keep the canonical JSON assets in local/cloud bundles without a CWD dependency.
// This module is loaded only for the explicit registered-structures mode.
import routeMap from '../public/game-art/real-boards/ticket-to-ride/board.json';
import kingdomGrid from '../public/game-art/real-boards/kingdomino/board.json';
import habitatMat from '../public/game-art/real-boards/wingspan/board.json';
import wall from '../public/game-art/real-boards/azul/board.json';
import window from '../public/game-art/real-boards/sagrada/board.json';
import words from '../public/game-art/real-boards/codenames/board.json';
import wonder from '../public/game-art/real-boards/seven-wonders/board.json';
import quilt from '../public/game-art/real-boards/patchwork/board.json';
import cities from '../public/game-art/real-boards/pandemic/board.json';
const assets:Record<string,unknown>={
 'public/game-art/real-boards/patchwork/board.json':quilt,
 'public/game-art/real-boards/pandemic/board.json':cities,
 'public/game-art/real-boards/seven-wonders/board.json':wonder,
 'public/game-art/real-boards/azul/board.json':wall,
 'public/game-art/real-boards/sagrada/board.json':window,
 'public/game-art/real-boards/codenames/board.json':words,
 'public/game-art/real-boards/ticket-to-ride/board.json':routeMap,
 'public/game-art/real-boards/kingdomino/board.json':kingdomGrid,
 'public/game-art/real-boards/wingspan/board.json':habitatMat,
};
export function registeredStructureAsset(path:string):unknown{
 if(!Object.hasOwn(assets,path))throw Error('등록 구조의 정식 자산을 찾을 수 없습니다.');
 return assets[path];
}
