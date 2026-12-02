// Home header: a small hex village that settles onto the table, one tile at a time (DESIGN.md
// "작은 육각 마을", after Dorfromantik). Fixed layout, drawn once; no looping motion.
type Land = 'field' | 'forest' | 'meadow' | 'village' | 'water';
const R = 15, W = Math.sqrt(3) * R, SQ = 0.62, T = 5;
const LANDS: Land[] = ['meadow', 'forest', 'field', 'meadow', 'village', 'forest', 'water', 'field'];

function layout() {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tiles: { x: number; y: number; land: Land }[] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = -1; col < 16; col++) {
      const x = col * W + (row % 2 ? W / 2 : 0), y = 18 + row * R * 1.5 * SQ;
      const dx = (x - 195) / 190, dy = (row - 2) / 2.6;
      if (dx * dx + dy * dy > 1 - rand() * 0.18) continue;
      tiles.push({ x, y, land: LANDS[Math.floor(rand() * LANDS.length)] });
    }
  }
  return tiles.sort((a, b) => a.y - b.y || a.x - b.x);
}
const TILES = layout();
const hex = (dy = 0) => {
  const p = [[0, -R], [W / 2, -R / 2], [W / 2, R / 2], [0, R], [-W / 2, R / 2], [-W / 2, -R / 2]];
  return 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${(y * SQ + dy).toFixed(1)}`).join('L') + 'Z';
};
const FACE = hex(), EDGE = hex(T), TOP = `M${(-W / 2).toFixed(1)} 0L${(-W / 2).toFixed(1)} ${(-R / 2 * SQ).toFixed(1)}L0 ${(-R * SQ).toFixed(1)}L${(W / 2).toFixed(1)} ${(-R / 2 * SQ).toFixed(1)}L${(W / 2).toFixed(1)} 0Z`;

function Detail({ land, i }: { land: Land; i: number }) {
  if (land === 'forest') return <g className="hs-trees">{[-6, 1, 7].map((x, k) => <path key={k} d={`M${x} ${-9 + (k % 2) * 2}l4 8h-8Z`}/>)}</g>;
  if (land === 'village') return <g className="hs-house"><path className="hs-wall" d="M-5 -2h9v-5l-4.5-4-4.5 4Z"/><path className="hs-roof" d="M-6.5 -6.5 -0.5 -12 5.5 -6.5Z"/></g>;
  if (land === 'field') return <path className="hs-rows" d={i % 2 ? 'M-8 -3h16M-6 1h12' : 'M-9 -1h18M-6 3h12'}/>;
  return null;
}

export function HomeScene() {
  return <div className="home-scene" aria-hidden="true">
    <svg viewBox="0 0 390 96" preserveAspectRatio="xMidYMid meet" focusable="false">
      {TILES.map((t, i) => <g key={i} transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})`}>
        <g className={`hs-tile hs-${t.land}`} style={{ animationDelay: `${i * 28}ms` }}>
          <path className="hs-edge" d={EDGE}/><path className="hs-face" d={FACE}/><path className="hs-top" d={TOP}/>
          <Detail land={t.land} i={i}/>
        </g>
      </g>)}
    </svg>
  </div>;
}
