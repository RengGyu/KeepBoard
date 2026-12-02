// A game without a photo gets a small game box: lid on top, the game's first letter on the front.
// The tone comes from the game id, so the same game always gets the same box.
const BOX_TONES = 6;
export function boxTone(gameId: string) {
  let hash = 5381;
  for (const ch of gameId) hash = ((hash * 33) ^ ch.charCodeAt(0)) >>> 0;
  return hash % BOX_TONES;
}
export function BoxTile({ title, gameId, className = '' }: { title: string; gameId: string; className?: string }) {
  return <span className={`box-tile ${className}`.trim()} data-tone={boxTone(gameId)} aria-hidden="true"><span className="box-tile-lid"/><b>{title.trim().charAt(0) || '·'}</b></span>;
}
