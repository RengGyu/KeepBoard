// A game without a photo gets a hex tile (Dorfromantik-style land tile, see DESIGN.md): two flat faces,
// a solid edge underneath, and the game's first letter. The tone comes from the game id, so the same
// game always gets the same tile.
const BOX_TONES = 6;
export function boxTone(gameId: string) {
  let hash = 5381;
  for (const ch of gameId) hash = ((hash * 33) ^ ch.charCodeAt(0)) >>> 0;
  return hash % BOX_TONES;
}
export function BoxTile({ title, gameId, className = '' }: { title: string; gameId: string; className?: string }) {
  return <span className={`box-tile ${className}`.trim()} data-tone={boxTone(gameId)} aria-hidden="true">
    <svg className="box-tile-hex" viewBox="0 0 52 56" focusable="false">
      <path className="bt-edge" d="M26 6 48 18.5v22L26 53 4 40.5v-22Z"/>
      <path className="bt-face" d="M26 2 48 14.5v22L26 49 4 36.5v-22Z"/>
      <path className="bt-top" d="M26 2 48 14.5v11H4v-11Z"/>
    </svg>
    <b>{title.trim().charAt(0) || '·'}</b>
  </span>;
}
