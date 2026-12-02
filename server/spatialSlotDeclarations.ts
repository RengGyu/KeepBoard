// Existing pinned assets, supported static imports for local/cloud packaging.
// Capacity and direction are product validation only; never appended to requests.
import { createHash } from "node:crypto";
import {
  compileSpatialSlotDeclarations,
  type SpatialSlotDeclaration,
} from "../shared/spatialSlotPolicy";
import type { ObservationRequest } from "../shared/lightweightRecognition";
import asset0 from "../public/game-art/real-boards/agricola/board.json";
import asset1 from "../public/game-art/real-boards/akropolis/board.json";
import asset2 from "../public/game-art/real-boards/apiary/board.json";
import asset3 from "../public/game-art/real-boards/avalon/board.json";
import asset4 from "../public/game-art/real-boards/azul/board.json";
import asset5 from "../public/game-art/real-boards/blokus/board.json";
import asset6 from "../public/game-art/real-boards/calico/board.json";
import asset7 from "../public/game-art/real-boards/codenames/board.json";
import asset8 from "../public/game-art/real-boards/dixit/board.json";
import asset9 from "../public/game-art/real-boards/dominion/board.json";
import asset10 from "../public/game-art/real-boards/five-tribes/board.json";
import asset11 from "../public/game-art/real-boards/galaxy-trucker/board.json";
import asset12 from "../public/game-art/real-boards/galaxy-trucker/variants/board-II.json";
import asset13 from "../public/game-art/real-boards/galaxy-trucker/variants/board-III.json";
import asset14 from "../public/game-art/real-boards/galaxy-trucker/variants/board-L.json";
import asset15 from "../public/game-art/real-boards/halligalli/board.json";
import asset16 from "../public/game-art/real-boards/hanabi/board.json";
import asset17 from "../public/game-art/real-boards/isle-of-cats/board.json";
import asset18 from "../public/game-art/real-boards/istanbul/board.json";
import asset19 from "../public/game-art/real-boards/just-one/board.json";
import asset20 from "../public/game-art/real-boards/king-of-tokyo/board.json";
import asset21 from "../public/game-art/real-boards/kingdomino/board.json";
import asset22 from "../public/game-art/real-boards/lost-cities/board.json";
import asset23 from "../public/game-art/real-boards/machi-koro/board.json";
import asset24 from "../public/game-art/real-boards/patchwork/board.json";
import asset25 from "../public/game-art/real-boards/sagrada/board.json";
import asset26 from "../public/game-art/real-boards/seven-wonders-duel/board.json";
import asset27 from "../public/game-art/real-boards/seven-wonders-duel/variants/board-age-2.json";
import asset28 from "../public/game-art/real-boards/seven-wonders-duel/variants/board-age-3.json";
import asset29 from "../public/game-art/real-boards/six-nimmt/board.json";
import asset30 from "../public/game-art/real-boards/space-base/board.json";
import asset31 from "../public/game-art/real-boards/splendor-duel/board.json";
import asset32 from "../public/game-art/real-boards/splendor/board.json";
import asset33 from "../public/game-art/real-boards/star-realms/board.json";
import asset34 from "../public/game-art/real-boards/terraforming-mars/board.json";
import asset35 from "../public/game-art/real-boards/tiny-towns/board.json";
const assets = [
  {
    asset: asset0,
    assetPath: "public/game-art/real-boards/agricola/board.json",
    assetSHA:
      "abc399349b5d786d50279071b35f0514cc1a9f967ae92932524c00adb6a3ce08",
    contentSHA:
      "733f412eec26c2df553fd71d4af6f8c6f82cd0ad75071f62165054d22386d68a",
  },
  {
    asset: asset1,
    assetPath: "public/game-art/real-boards/akropolis/board.json",
    assetSHA:
      "d7bd3c161a364a8df33a7cbb3393237007a99f6fb3aca7621caad709b01ba660",
    contentSHA:
      "c577a56a58fb93d938844cd46125b655f22886a88e584c3b5403ed921a823bad",
  },
  {
    asset: asset2,
    assetPath: "public/game-art/real-boards/apiary/board.json",
    assetSHA:
      "97296d31ab58d2f2c752d4492f793b190d06fd5c00cb31f92140594bc85c2519",
    contentSHA:
      "f79c2fbd7cade3d420450ded5628dd5678c631281a6e12debf3cfeb35a41bf07",
  },
  {
    asset: asset3,
    assetPath: "public/game-art/real-boards/avalon/board.json",
    assetSHA:
      "bd572d6cf1f24744e0e15023d666babb0ab29c45ba1a7d117f7edd082f804206",
    contentSHA:
      "d67af885422a07aee56989154b3183e04271cdda7890134fe4970eb2a858dec2",
  },
  {
    asset: asset4,
    assetPath: "public/game-art/real-boards/azul/board.json",
    assetSHA:
      "abde07fd09835972419b1d488648717abac0fb56c0171376c7bc8c36e23e5575",
    contentSHA:
      "d579a3b9b46d9e359ed66422efaea9d3e5222c0861ccb5e2cbdbf0c0e7630151",
  },
  {
    asset: asset5,
    assetPath: "public/game-art/real-boards/blokus/board.json",
    assetSHA:
      "bd45f671b20771536d1afb6c919fda55ad218200f6ac01f553f64312255bd91e",
    contentSHA:
      "03d1d7d90b5466ffbefcbecdde6d65f26c8269cf049fc260bb0710138617f46f",
  },
  {
    asset: asset6,
    assetPath: "public/game-art/real-boards/calico/board.json",
    assetSHA:
      "942b7e19292081e44873b9c868b8f41052b984e17a417e4f847db861f67a4f34",
    contentSHA:
      "7de57ac7bf06ec1c7e8bbbcea2d5b4fb7c83f12848d3a4f5562c7a5d9ef2787c",
  },
  {
    asset: asset7,
    assetPath: "public/game-art/real-boards/codenames/board.json",
    assetSHA:
      "9020b6fbdd60c50b7a11cfc3944f332b4f67fa2484a645bba2a01aae78c736d8",
    contentSHA:
      "d1db9ac6c8ff22115df091fa3278b03ac78dfb1c8b428d6bc5d00cb891e13319",
  },
  {
    asset: asset8,
    assetPath: "public/game-art/real-boards/dixit/board.json",
    assetSHA:
      "f453a9d6184ae9d8ce78fc3485703eee0e197c6f2a32f16572d667cdaf24806e",
    contentSHA:
      "28f17bd0c1132c9940793c711b865507461878c02a2e9e95d5af98efff1750d7",
  },
  {
    asset: asset9,
    assetPath: "public/game-art/real-boards/dominion/board.json",
    assetSHA:
      "e93b830423749ae0940c763d11a41473d42cde0f2abc70efdf331f288eafedc4",
    contentSHA:
      "130da5c9d072dae47d581fbdf07083e9f23ea0059126d6246915bdbce2b71495",
  },
  {
    asset: asset10,
    assetPath: "public/game-art/real-boards/five-tribes/board.json",
    assetSHA:
      "9915c18bfc3353fb2abb4a68eb4463bb0ecb7df8863b87c33fa7de20ae3d36e8",
    contentSHA:
      "d53c4637246329f952ae45cbd2799fbea7df99cbe47f8030618df48b5a8a46c9",
  },
  {
    asset: asset11,
    assetPath: "public/game-art/real-boards/galaxy-trucker/board.json",
    assetSHA:
      "a15d4fb2894cc954a9c462525293ee3040b423d5ff9b5a23b1a79edacb4f472b",
    contentSHA:
      "a86931f626ab6d3d8ac869b97ad6ef5870d254871876ed0679f18effa1424ec3",
  },
  {
    asset: asset12,
    assetPath:
      "public/game-art/real-boards/galaxy-trucker/variants/board-II.json",
    assetSHA:
      "80886af9e1c69a17aace02d4bbafc46b578588cadf06ea9b2de871aa493956e7",
    contentSHA:
      "b949ae4b06f79a37932b1d010686e88fb7b04a0f91481aa83b0c806ad534511f",
  },
  {
    asset: asset13,
    assetPath:
      "public/game-art/real-boards/galaxy-trucker/variants/board-III.json",
    assetSHA:
      "05783582828225570b8b8319ecc0db32f6b76a516080f36dbed4442dc1723841",
    contentSHA:
      "c8603a4b592b7d8050ed7a0dcdb9317929678acca56a50489404d738bbe6b1e1",
  },
  {
    asset: asset14,
    assetPath:
      "public/game-art/real-boards/galaxy-trucker/variants/board-L.json",
    assetSHA:
      "f631c3910220cca561818dd67aa0a0f83e1dc39b7d5c8794e740269a6a0a1484",
    contentSHA:
      "ce267f331d65eb637ac628aacc7f40802ed89fd203bf1eb44930665bfdaa5e76",
  },
  {
    asset: asset15,
    assetPath: "public/game-art/real-boards/halligalli/board.json",
    assetSHA:
      "b9c1f5b52c826a300753a0d7d7478759d937490d9606d1d79b40f9d6bda4a10e",
    contentSHA:
      "14699ae35890261252f229f9a15d8e9afff522a1ce77961e1046a982a8e1dce1",
  },
  {
    asset: asset16,
    assetPath: "public/game-art/real-boards/hanabi/board.json",
    assetSHA:
      "5aca1e6b56fc6df4bda7f54a028631a58ca802b6524fbe0d8a4c46d84f62b1e4",
    contentSHA:
      "39c7629988c795ccbf7441116fdb82032b4bf8b34c9a1bf6021a698bb90f6a1d",
  },
  {
    asset: asset17,
    assetPath: "public/game-art/real-boards/isle-of-cats/board.json",
    assetSHA:
      "187dd3e863c5b4545e70f0dc8d99ef3648802ef392b8ef3ea1a46d5aca528300",
    contentSHA:
      "b08b73b026c5999b1fa599d110197fcc734245c86074b3af6144d6ce7ac71daa",
  },
  {
    asset: asset18,
    assetPath: "public/game-art/real-boards/istanbul/board.json",
    assetSHA:
      "8489431b10436b0783f6e554106734813bcc7c72e213e5b3883761033da87029",
    contentSHA:
      "baab0fa3a124c171867385bf182282af2ba99f3d98dfea57816c413b67cc3d2b",
  },
  {
    asset: asset19,
    assetPath: "public/game-art/real-boards/just-one/board.json",
    assetSHA:
      "ad418667c522cdcf665b2f6b9a9f9ece1ec8799e3f2d25e48b2112a5abdc2d01",
    contentSHA:
      "4ec10f1efed002da00e8d565cd2592e0cdcedddcc53323fa875e3c86be6ed28b",
  },
  {
    asset: asset20,
    assetPath: "public/game-art/real-boards/king-of-tokyo/board.json",
    assetSHA:
      "fbb4185c4c2e31fb92ebd40d05205f41ac204795be2f01f0cb5b8ec9cca84ced",
    contentSHA:
      "15ba262483a0608a6613d16d8162573979d1c611e243e5cd24edf18dc5acfac4",
  },
  {
    asset: asset21,
    assetPath: "public/game-art/real-boards/kingdomino/board.json",
    assetSHA:
      "7854e470beacf1a2b37e4b57f7705456f6ad5182cda73f172ef22025506b8e03",
    contentSHA:
      "d2bf1960961e93880f54994ec431719f3b6c82d52e48e970fd48a4013821e51c",
  },
  {
    asset: asset22,
    assetPath: "public/game-art/real-boards/lost-cities/board.json",
    assetSHA:
      "615e9a35070cee32e49ebd6f5c8ed62a4f046969109b66bd66c31ec29e52c106",
    contentSHA:
      "897b2a1e51240c124dffd22b9b8c42ac0323c22c2dbcd3b59d0518920a517a92",
  },
  {
    asset: asset23,
    assetPath: "public/game-art/real-boards/machi-koro/board.json",
    assetSHA:
      "b2cc92f021e0754d80dfab80a086fb38e85196e4d4afef718bef7a5e982dea3d",
    contentSHA:
      "de44baf9078193682f17c2beaa20d9b0cad1595517dc21da45a8011858541f0e",
  },
  {
    asset: asset24,
    assetPath: "public/game-art/real-boards/patchwork/board.json",
    assetSHA:
      "0c60ee7958c9a3b894640b6ee292fb82136d14d79001e2c61742c92188ae09ee",
    contentSHA:
      "15ba643c37b6279326924e454ec01ef2762ed6fe6c829c0745ae2a78557bed8d",
  },
  {
    asset: asset25,
    assetPath: "public/game-art/real-boards/sagrada/board.json",
    assetSHA:
      "f1bd8e939cd57cb5bbc32b3a0297ac756058db2b092bde79170505d5002ada10",
    contentSHA:
      "42c5fb1403394d43e809dd19be99598f68961ba458afbbe62f61f1af0ad3ded7",
  },
  {
    asset: asset26,
    assetPath: "public/game-art/real-boards/seven-wonders-duel/board.json",
    assetSHA:
      "5fa912c9c53b24710156ec28273bd0ffbd480a4d4ff4ebe3b4f772ba0a76e54c",
    contentSHA:
      "92c427a2579ca5cb1be20488fda04d1b8228f5a79d245845cf0388b3072d24eb",
  },
  {
    asset: asset27,
    assetPath:
      "public/game-art/real-boards/seven-wonders-duel/variants/board-age-2.json",
    assetSHA:
      "cfff4c7a44ad363a0e752015515b899e9191be613a9f825e1c45f31470d66bf6",
    contentSHA:
      "199d6ad397a8d51ffba5019a8da333efa05b1954660498b412bb37e176e262ce",
  },
  {
    asset: asset28,
    assetPath:
      "public/game-art/real-boards/seven-wonders-duel/variants/board-age-3.json",
    assetSHA:
      "45b34fcad53ff865803b23176b9d43db1d07391d28997d240ab5913e994b729d",
    contentSHA:
      "a9a258cbe2d9fe04a8f18e4688a81b8fd303d8738dfa5d4fd4e5155a0c30846c",
  },
  {
    asset: asset29,
    assetPath: "public/game-art/real-boards/six-nimmt/board.json",
    assetSHA:
      "862217c4959daa4b058e22d7e455bfb464838ad93bccebc32d95790e460f9fca",
    contentSHA:
      "7d31173ab4888bda08308c643d59c6d2428895821b5d90ee7a742a3f974bedf8",
  },
  {
    asset: asset30,
    assetPath: "public/game-art/real-boards/space-base/board.json",
    assetSHA:
      "2f76e26368576024bed22393d8ff64076439148d722a8ac708a6bb9a57d19a25",
    contentSHA:
      "7d75ca321e34f0e5a21f32eeeebd1baf8f20a5ce9cc5b3c6498e54d53ef06167",
  },
  {
    asset: asset31,
    assetPath: "public/game-art/real-boards/splendor-duel/board.json",
    assetSHA:
      "db42a40e85fb3c0f8ecf4ab9445324ad03cb817682cd015f997c4cc3fc8a8fc1",
    contentSHA:
      "6fcc714705168212428d2e900d4ee7ec7e173324c4881e2d7f1bdd8aa19c26cc",
  },
  {
    asset: asset32,
    assetPath: "public/game-art/real-boards/splendor/board.json",
    assetSHA:
      "f7ee022f562b95bcde99b1796748eaf08b95115bd3fd47bc618015100b68385b",
    contentSHA:
      "b7a61422adadb5ec866c4843e5a1a73f882d03f530f2514e1d9f6aa11dd27004",
  },
  {
    asset: asset33,
    assetPath: "public/game-art/real-boards/star-realms/board.json",
    assetSHA:
      "2bf2f56279af9099dc2683b8aef6358ad6425805a081dab5623cfc679292c18b",
    contentSHA:
      "79e142e0b804b4c12dcc14542bf189c1f2a3eefe6e010ee980a3a47f1cdae435",
  },
  {
    asset: asset34,
    assetPath: "public/game-art/real-boards/terraforming-mars/board.json",
    assetSHA:
      "582085b04983ed78c223b9aed297e09aa85c53ad49baf55882ab45a587462826",
    contentSHA:
      "28e4ceeb7e1ccbb9641d0e9ff436c8f83344920506bd3a196e49baff0ebada06",
  },
  {
    asset: asset35,
    assetPath: "public/game-art/real-boards/tiny-towns/board.json",
    assetSHA:
      "d77e8528b4fb9a1d5514030ce307265d9ee8a789d424cbe5ed15fcfb2b77bd28",
    contentSHA:
      "909fb937f31e618db3cc4865096f921a64483025063a6f6309120aaf93fb993f",
  },
];
const cache = new Map<string, SpatialSlotDeclaration[]>();
export function spatialSlotDeclarationsForFrames(
  frameSHAs: readonly string[],
): SpatialSlotDeclaration[] {
  const result: SpatialSlotDeclaration[] = [];
  for (const hash of new Set(frameSHAs)) {
    let declarations = cache.get(hash);
    if (!declarations) {
      const row = assets.find((row) => row.assetSHA === hash);
      if (!row) continue;
      if (
        createHash("sha256").update(JSON.stringify(row.asset)).digest("hex") !==
        row.contentSHA
      )
        throw Error("공간 슬롯 선언 자산의 내용 pin을 확인하세요.");
      declarations = compileSpatialSlotDeclarations(row.asset, row);
      cache.set(hash, declarations);
    }
    result.push(...declarations);
  }
  return result;
}
export function spatialSlotDeclarations(request: ObservationRequest) {
  return spatialSlotDeclarationsForFrames(
    request.spatial?.frames.map((frame) => frame.sourceSHA) ?? [],
  );
}
