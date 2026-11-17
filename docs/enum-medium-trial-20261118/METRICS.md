# 선언 분류 색 적용 측정

`tools/compact-ui-metrics.mjs` v1.10은 기존 v1.9 지표의 의미를 유지하고 `categoryColorApplication`만 추가한다. 핵심 사실 분모·노출, 자체/고정 텍스트 잘림, 의도적 말줄임, 이동판 일부 노출, 빈 면적 계산은 변경하지 않는다.

입력은 optional `presentationMetadata[JSON.stringify([assertionId,pieceId])].categories`다.

```js
[{propertyId, rawValue, status: 'known' /* 또는 'unknown' */,
  color: '#RRGGBB', label: '짧은 표시명', paletteDeclared: true}]
```

색·짧은 라벨은 선언의 exact literal/alias resolver와 effective value로 계산하여 전달한다. 측정기는 사진에서 값·정답·별칭을 추정하지 않는다. `color`/`label`은 매핑이 없으면 생략한다. `paletteDeclared`는 해당 속성의 팔레트 선언 존재 여부다.

표시된 `[data-compact-property]`, identity/category 속성 DOM 중 정확한 assertion+piece+property metadata에 연결된 **분류 셀**만 센다. 같은 속성의 색 부모와 내부 텍스트는 바깥 셀 하나로 합친다. 별도 형제 셀이나 별도 실물 표시 인스턴스는 각각 센다. hidden/닫힌 상세는 제외하며, 기존 `displayed()`와 같이 일반 화면 밖/스크롤 내용도 포함할 수 있다. viewport 노출률이 아니다.

알려진 값의 `knownColored`는 다음이 모두 맞는 셀이다.

- metadata `status:'known'`, `paletteDeclared:true`, expected color 존재.
- `data-compact-category-value`와 원 `rawValue`가 정확히 같음. 대소문자 접기·별칭 추론 없음.
- `data-compact-category-color`, expected color, 실제 computed `backgroundColor`가 같은 CSS 색이며 실제 배경이 투명하지 않음.

일반 유색 배경이나 다른 속성/다른 qualified 실물의 같은 색은 성공이 아니다. 별칭 값도 외부 resolver가 전달한 원 literal 그대로 비교한다.

| 출력 | 뜻 |
|---|---|
| `total` | 실제 표시된 metadata 연결 분류 셀 수 |
| `knownColored` | 위 조건을 만족하는 알려진 값의 색 적용 셀 |
| `knownUncolored` | 알려진 값이지만 정확한 색 적용 조건을 만족하지 않은 셀 |
| `unknown` | metadata가 미상인 셀. known 분류와 분리 |
| `knownUncoloredNoPalette` | 속성 팔레트가 선언되지 않음 |
| `knownUncoloredUnmatchedLiteral` | 팔레트는 있으나 원 literal의 expected color가 없음 |
| `knownUncoloredExpectedColorMissingOrWrong` | expected color가 있으나 원 literal marker·색 marker·실제 배경 적용이 빠지거나 다름 |

`total = knownColored + knownUncolored + unknown`이며 `knownUncolored`는 위 세 하위 이유의 합이다. 색 누락은 인식 오류 수가 아니다. `cells`에는 qualified ID·원 값/상태·팔레트/expected color·실제 marker/background·텍스트·사각형·상세 reason을 보존한다. metadata가 없으면 `metadataProvided:false`, 새 count는 전부 0이며 기존 counts는 그대로다.

검증은 기존 실제 DOM fixture 76개와 새 `categoryColorBrowserTest` 15개, 합계 91개다. canonical/외부 exact alias, 미선언·미매핑·미상, 숨김·다른 qualified binding, 부모/텍스트 중복, 형제 셀, 잘못된 색/원 literal, arbitrary background와 읽기 전용 동작을 다룬다. Node 직렬화와 실제 Chrome 기하 검사는 별도 근거로 기록한다. 이는 computed CSS 적용 감사이며 실제 픽셀 가림이나 새 사진 정확도 인증이 아니다.
