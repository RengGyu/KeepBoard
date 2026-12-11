# Gemini 판독기 연결 설계 (2026-12-12, 설계만)

상태: 설계 문서다. 앱 코드 변경, 유료 판독, 커밋은 하지 않았다. 근거는 24회차 기록(`docs/goal-twenty-fourth/LOG.md`), 지금 코드, Gemini 공식 문서(2026-12-12 확인)다.

## 결론
**공통 하나로 묶고 모델별 설정표만 바꾸는 구조로 된다.** 요청 문장, 답 양식, 해석은 모든 모델이 같다. 모델마다 갈라지는 것은 설정값 다섯 가지뿐이다.

근거:
- 24회차에서 3.1 Flash-Lite와 3.8 Flash는 같은 요청 본문을 그대로 받았다(400 없음, 양식대로 답함). 바꾼 것은 모델 이름과 생각 단계뿐이다.
- 2.5 Flash-Lite가 멈춘 원인은 판독 능력이 아니라 답 양식 지정 자리 하나였다.
- 공식 문서에서 모델별로 다른 것은 생각 단계의 허용 값과 기본값뿐이다. 사진 해상도 값은 Gemini 3·4 공통이다.

## 무엇이 공통이고 무엇이 갈라지나

| 항목 | 어디서 정하나 | 비고 |
|---|---|---|
| 요청 문장(종류 목록, 낱개 우선 등 규칙) | 공통 | Claude와도 같다 |
| 답 양식(종류마다 필수 칸, 줄 모양) | 공통 | Claude와도 같다 |
| 해석(줄 → 종류·상자·개수·값) | 공통 | Claude 해석기를 그대로 쓴다 |
| 좌표 문장과 좌표 변환 | 제공자(Gemini) | `[ymin,xmin,ymax,xmax]` 0~1000 |
| 스키마 방언(`$ref` 풀기 등) | 제공자(Gemini) | |
| 답 칸 이름(압축 코드 / `box_2d`·`label`) | 제공자(Gemini) | 시험 변수, 모델별 아님 |
| 생각 단계 | **모델별** | 허용 값이 다르다(아래 표) |
| 답 양식 지정 자리 | **모델별** | 2.5 계열만 다른 것으로 보인다(미검증) |
| 사진 해상도 값과 지정 자리 | **모델별** | `ultra_high`는 사진 조각마다 지정 |
| 출력 한도, 시간 한도 | **모델별** | |
| 단가(장부용) | **모델별** | 3.8 Flash는 2027-01부터 2배 |

모델별 생각 단계(공식 문서 표):

| 모델 | 기본 | 허용 값 |
|---|---|---|
| gemini-3.8-flash | medium | low, medium, high |
| gemini-3.6-flash | medium | minimal, low, medium, high |
| gemini-3.5-flash-lite | minimal | minimal, low, medium, high |
| gemini-3.1-flash-lite | minimal | minimal, low, medium, high |
| gemini-2.5-flash-lite | 꺼짐 | low, medium, high |

## 구조 (세 층)

```
[공통 계약]  요청 재료 + 답 양식 + 해석
     │        (지금 claudeListWire.ts, claudePixelBoxes.ts,
     │         terraCompact.ts에 있는 모델 중립 부분)
     ▼
[제공자 어댑터]  Claude 어댑터 │ Gemini 어댑터
     │        봉투, 좌표 문장, 스키마 방언, 답 꺼내기, 오류 분류
     ▼
[모델 프로필 표]  모델마다 한 줄의 설정
```

### 1. 공통 계약
- 입력: 사진, 종류 목록, 규칙 문장, 종류별 칸 스키마.
- 출력: 평평한 줄 목록(종류, 상자 0~1 비율, 개수, 값). 뒤쪽(핀·목록·채점)은 제공자를 모른다.
- 새로 만들지 않는다. 지금 Claude 판독기가 쓰는 함수(`byKindPrompt`, `byKindSchema`, `compactTerraKinds`, Claude 해석기)를 그대로 부른다. 24회차 시험 스크립트가 이미 이 방식으로 돌았다.
- 파일 이름에 `claude`가 붙어 있지만 내용은 모델 중립이다. 이름 바꾸기는 하지 않는다(예전 요청 해시를 지키기 위해).

### 2. Gemini 어댑터 (`server/ai/geminiBoxReader.ts`, 새 파일 제안)
하는 일은 봉투뿐이다.
- 요청 만들기: 공통 문장에서 좌표 문장 한 줄만 Gemini 형식으로 바꾼다. 스키마의 `$ref`를 풀어 쓴다. 프로필의 설정값을 자리에 맞게 넣는다.
- 보내기: 전송 방식(지금 `generateContent`)을 한 함수에 가둔다. 공식 문서가 구조화 출력을 Interactions API 기준으로 설명하고 있어, 나중에 바꾸더라도 이 함수만 바뀐다.
- 답 꺼내기: 글자 꺼내기, `finishReason`, 사용량(입력·출력·생각 토큰).
- 좌표 되돌리기: 0~1000 → 공통 해석기가 받는 형식.
- 오류를 조용히 넘기지 않는다: 양식 밖 답(2.5 Flash-Lite 사례), 빈 답, 429, 거절은 각각 다른 까닭으로 실패 처리한다. 자동 재시도 0, 다른 모델로 자동 대체 없음(기존 원칙).
- 예전 `geminiGameReader.ts`(kind `gemini-game-observation-v1`)는 고치지 않는다. 예전 세션 재현용으로 남긴다.

### 3. 모델 프로필 표 (`server/ai/geminiProfiles.ts`, 새 파일 제안)
모델마다 한 줄. 코드 상수로 둔다(환경변수 아님). 저장된 세션이 판독기 정보를 고정해 두어야 하기 때문이다.

```ts
// 설계 예시. 값은 시험으로 정한다.
{ id:'gemini-3.5-flash-lite@1',
  model:'gemini-3.5-flash-lite',
  thinking:{level:'medium'},          // 허용 값 검사
  schemaAt:'responseFormat',          // 또는 'responseSchema'
  media:{level:'high', at:'config'},  // 'ultra_high'면 at:'part'
  maxOutputTokens:32768, timeoutMs:120000,
  price:{in:0.30, out:2.50},          // 장부용
  split:null,                         // 'by-kind'면 종류별로 나눠 보냄
  answerKeys:'compact' }              // 또는 'native'(box_2d, label)
```

- 서버 시작 때 프로필을 검사한다(그 모델이 허용하지 않는 생각 단계면 시작 실패).
- 새 모델 추가 = 표에 한 줄 + 시범 판독. 코드 분기 추가 없음.

## 판독기 정보(저장되는 것)
새 kind `gemini-box-observation-v1`을 둔다. 들어가는 것: 프로필 id, 모델, 생각 단계, 해상도, 양식 자리, `boxWire:'norm-yxyx-1000'`, `listWire`, `valueWire`, `split`, `answerKeys`, 한도, 재시도 0.
- 저장된 세션은 이 정보를 그대로 써서 다시 해석한다. 프로필 값을 바꾸려면 id의 번호를 올린다(`@1` → `@2`).
- Claude의 판독기 정보와 예전 Gemini 정보는 바뀌지 않는다. 예전 요청 해시 테스트가 그대로 통과해야 한다.

## Claude 판독기와 함께 두는 방식
- 분기는 한 곳(`hostedReader.ts`의 `hostedReaderFor`)에 한 줄 더한다.
- 기본 판독기는 서버 한 곳의 상수로 정한다. 화면은 서버가 알려 준 기본값을 쓴다. 지금은 화면 코드가 "Claude가 되면 Claude"로 고른다(`SessionWorkspace.tsx:125`). 이 줄을 서버 기본값을 따르게 바꾼다.
- 두 판독기는 같은 공통 계약을 쓰므로 채점 스크립트와 재생 스크립트를 함께 쓴다.
- Claude는 기본에서 내려오더라도 지우지 않는다. 비교 기준이자 되돌릴 자리다.
- `AGENTS.md`는 "앱의 유료 판독은 Claude API를 기본으로 한다"고 적고 있다. 기본값을 Gemini로 바꾸는 것은 사용자 결정이 있어야 하고, 그때 이 줄과 키 규칙(`KEEPBOARD_GEMINI_GAME_API_KEY_FILE`)을 함께 고친다.

## 종류별로 나눠 묻기(시험 변수)의 자리
- 어댑터 안에서만 한다. 프로필 `split:'by-kind'`면 종류 하나짜리 스키마로 요청을 여러 개 동시에 보내고, 줄을 이어 붙여 공통 해석기로 넘긴다.
- 서로 다른 종류의 줄이 같은 물건을 가리키면(상자 겹침 0.4 이상) 둘 다 남기지 않고 "?" 표시 한 줄로 둔다. 이 규칙도 판독기 정보에 고정한다.
- 사진은 자르지 않는다.

## 시험과 설정의 대응
시험 변형은 모두 프로필 표의 줄로 표현된다. 코드 분기를 늘리지 않는다.

| 시험할 것 | 프로필에서 바꾸는 곳 |
|---|---|
| 생각 단계 올리기 | `thinking.level` |
| 종류별로 나눠 묻기 | `split` |
| 해상도 올리기 | `media.level`, `media.at` |
| Gemini 기본 답 칸 이름 | `answerKeys` |
| 2.5 Flash-Lite 양식 자리 | `schemaAt` |
| 3.5 Flash-Lite 추가 | 줄 하나 추가 |

## 만들 때의 순서(허락 뒤)
1. 프로필 표와 검사, 판독기 정보 타입.
2. Gemini 어댑터(24회차 `read.mts`의 변환을 옮김)와 테스트: 요청 해시 고정, 좌표 왕복, 예전 요청 불변.
3. `hostedReaderFor` 분기. 기본 판독기는 그대로 Claude.
4. 시범 판독으로 프로필 값을 정함.
5. 새 사진 검증을 통과하면 서버 기본값만 바꿈.

## 미검증
- 2.5 Flash-Lite가 어느 자리의 양식 지정을 듣는지(문서에는 Interactions API의 `response_format`만 설명돼 있다).
- `ultra_high` 해상도가 Flash-Lite 계열에서 되는지(문서 표는 "Gemini 4와 3 모델"이라고만 적는다).
- `generateContent`의 `generationConfig.responseFormat`이 계속 유지되는지.
- 생각을 켰을 때 종류 건너뛰기가 실제로 사라지는지(Sonnet에서의 유추다).

## 참고
- 공식 문서: structured-output, thinking, media-resolution, models (ai.google.dev/gemini-api/docs/…)
- 코드: `server/ai/geminiGameReader.ts`, `claudeGameReader.ts`, `claudeListWire.ts`, `claudePixelBoxes.ts`, `hostedReader.ts`, `shared/lightweightRecognition.ts`
- 시험용 변환의 원본: `docs/goal-twenty-fourth/scripts/read.mts`

## 25회차에 만들면서 고친 점 (2026-12-12)
만든 것: `server/ai/geminiProfiles.ts`(설정표), `server/ai/geminiBoxReader.ts`(어댑터), `shared/lightweightRecognition.ts`의 `GeminiBoxReaderIdentity`, `hostedReaderFor` 분기, `tests/gemini-box-reader.test.ts`.

| 초안 | 만든 것 | 이유 |
|---|---|---|
| 단가를 프로필 한 줄에 둔다 | 단가는 모델별 사실표(`GEMINI_MODELS`)에 날짜와 함께 둔다 | 3.8 Flash는 2027-01-01에 값이 바뀐다. 설정 이름을 바꾸지 않고 날짜로 고르게 했다 |
| `media:{level, at}` | `media: HIGH|ULTRA_HIGH` 하나 | 자리는 값에서 정해진다(ULTRA_HIGH는 사진 조각, HIGH는 전체 설정). 둘을 따로 두면 안 되는 짝이 생긴다 |
| `schemaAt:'responseSchema'` | `'responseFormat'` 또는 `'responseJsonSchema'` | 2.5 계열의 예전 자리는 `responseMimeType`+`responseJsonSchema`다. OpenAPI식 `responseSchema`는 스키마를 고쳐 써야 해서 넣지 않았다 |
| 프로필에 없던 것 | `reads: 1|2` | "두 번 읽어 합치기"도 설정표의 한 칸으로 표현했다(Claude 판독기의 합치기 함수 그대로) |
| 종류별로 나눠 물을 때 서로 다른 종류의 줄이 겹치면 "?" 한 줄 | 두 줄 다 남긴다 | 해석기와 채점에 "종류 모름" 줄이 없다. 한쪽을 지우는 것은 추측이다. 겹친 줄은 틀린 표시로 채점된다 |
| 서버 시작 때 모든 프로필 검사 | 판독기를 만들 때 그 프로필을 검사 | 기본 설정을 아직 정하지 않아 서버가 미리 만들 판독기가 없다 |
| `hostedReaderFor` 분기 + 화면이 서버 기본값을 따르게 | 분기만. 고정한 판독기 정보가 있어야 만든다 | 기본 판독기는 Claude 그대로 두라는 지시. 종류 이름만으로는 만들지 않는다(기본 설정 미정) |
| 끊긴 답 처리 미정 | 출력 한도에서 끊긴 답은 실패(`truncated`) | 끊긴 JSON은 상자를 되돌릴 수 없다. 부분 답을 쓰지 않는다 |

그대로인 것: 세 층 구조, 공통 계약(Claude 판독의 요청·양식·해석 함수를 그대로 부름), 새 kind `gemini-box-observation-v1`, `boxWire:'norm-yxyx-1000'`, 자동 재시도 0, 실패 까닭 구분(한도·계정·양식 거절·차단·양식 밖 답·빈 답·끊김·연결), 예전 `geminiGameReader.ts`는 그대로.
