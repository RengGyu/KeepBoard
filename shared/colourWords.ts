/** 색을 적은 글자(영어·한국어)를 색 낱말로 읽는다. 채점기(tools/photo-map/pinScore.ts)와 판독 합치기가 함께 쓴다. 게임을 모른다. */
const COLOURS:[string,RegExp][]=[
 ['yellow',/yellow|gold|노랑|노란|금색|황금|황색/],['white',/white|clear|transparent|ivory|흰|하양|하얀|백색|투명/],['black',/black|onyx|검정|검은|흑색/],
 ['red',/\bred|crimson|빨강|빨간|적색|붉은/],['blue',/blue|파랑|파란|청색|하늘|남색/],['green',/green|teal|초록|녹색|연두|청록/],['purple',/purple|violet|magenta|보라|자주/],
 ['pink',/pink|pearl|분홍|핑크|진주/],['brown',/brown|갈색|밤색/],['orange',/orange|주황/],['grey',/gr[ae]y|silver|회색|은색/],['natural',/natural|wood|\btan\b|beige|나무|원목|베이지/]];
/** 색 글자를 색 낱말 묶음으로. 모르는 표현이면 빈 묶음. */
export function colourTokens(text:string|null|undefined){const s=(text??'').toLowerCase();return new Set(COLOURS.filter(([,re])=>re.test(s)).map(([id])=>id));}
/** 합치기에 쓰는 색 이름: 같은 색 낱말이면 같은 글자가 된다(brown, 갈색, dark brown). 아는 색 낱말이 없으면 모르는 색(null)이다. */
export function colourName(text:string|null|undefined):string|null{const t=[...colourTokens(text)].sort();return t.length?t.join('+'):null;}
