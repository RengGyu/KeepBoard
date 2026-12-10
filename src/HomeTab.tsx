import {ChevronRight, LogIn, Plus} from 'lucide-react';
import type {GameCatalogEntry} from '../shared/gameEssentials';
import type {SessionSummary} from '../shared/sessionSummary';

/* Home answers one question: start a new board, or pick up the last one. The board list itself
   lives only in 보관함, so home shows at most one board to continue and a link to the rest.
   No CSS import here, so node tests can render it directly. */
const when = (date: string) => new Date(date).toLocaleString('ko-KR', {month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'});

export function HomeTab({sessions, packs, busy, onCreate, onJoin, onOpen, onArchive, onExample}: {
  sessions: SessionSummary[]; packs: GameCatalogEntry[]; busy: boolean;
  onCreate: () => void; onJoin: () => void; onOpen: (id: string) => void; onArchive: () => void; onExample: () => void;
}) {
  const live = sessions.filter(session => !session.deletedAt);
  const last = live[0];
  const rest = live.length - 1;
  return <div className="home home-tab">
    <div className="home-lead">
      <h1 className="home-title">지금 하는 판을 남겨 둘까요?</h1>
      <p className="home-hint">사진으로 남겨 두면 다음에 그대로 다시 차릴 수 있어요.</p>
      <button type="button" className="button primary home-create" disabled={busy || !packs.length} onClick={onCreate}><Plus size={18} aria-hidden="true"/>새 보드</button>
      <button type="button" className="text-link home-join" onClick={onJoin}><LogIn size={16} aria-hidden="true"/>초대 코드로 참가</button>
    </div>
    {last ? <section className="home-continue" aria-labelledby="continue-title">
      <h2 id="continue-title" className="home-label">이어 하기</h2>
      <button type="button" className="home-last" data-session={last.id} disabled={busy} onClick={() => onOpen(last.id)}>
        {last.thumbnail && <img src={last.thumbnail} alt="" width={56} height={56} decoding="async"/>}
        <span className="home-last-text"><strong className="home-last-name">{last.name}</strong><span>{packs.find(pack => pack.id === last.gamePackId)?.title || last.gamePackId} · <time dateTime={last.updatedAt}>{when(last.updatedAt)}</time></span></span>
        <ChevronRight size={20} aria-hidden="true"/>
      </button>
      {rest > 0 && <button type="button" className="text-link home-more" onClick={onArchive}>보관함에서 {rest}개 더 보기</button>}
    </section> : <section className="home-continue is-empty" aria-labelledby="continue-title">
      <h2 id="continue-title" className="home-label">이어 할 판이 아직 없어요</h2>
      <p className="home-hint">처음이라면 예시 판으로 둘러볼 수 있어요.</p>
      <button type="button" className="text-link" disabled={busy || !packs.length} onClick={onExample}>카탄 예시 열기</button>
    </section>}
  </div>;
}
