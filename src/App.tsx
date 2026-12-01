import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, Hexagon, LayoutGrid, LoaderCircle, Plus, Search, MoreHorizontal, Trash2, Undo2, X } from 'lucide-react';
import type { AIStatus, GamePack, Session, SessionView } from '../shared/types';
import { api } from './api';
import { CreateDialog, LibraryDialog } from './Dialogs';
import { fire, type Mutate } from './Fields';
import SessionWorkspace from './SessionWorkspace';
import { Busy, Empty, formatDate } from './ui';

type Dialog = 'create' | 'library' | null;

export default function App() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [packs, setPacks] = useState<GamePack[]>([]);
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [view, setView] = useState<SessionView | null>(null);
  const [ownerId, setOwnerIdState] = useState<string | undefined>(new URLSearchParams(location.search).get('player') || undefined);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'saved' | 'trash'>('all');
  const [deleteUndo, setDeleteUndo] = useState<string[]>([]);
  const leaveWorkspace = useRef<(() => Promise<void>) | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef(0);
  const liveView = useRef(view); liveView.current = view;
  const showToast = useCallback((message: string) => { setToast(message); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 4200); }, []);
  const refreshPacks = async () => setPacks(await api.packs());
  const updateUrl = (sessionId?: string, playerId?: string) => {
    const url = new URL(location.href);
    url.searchParams.delete('step');
    if (sessionId) url.searchParams.set('session', sessionId); else url.searchParams.delete('session');
    if (sessionId && playerId) url.searchParams.set('player', playerId); else url.searchParams.delete('player');
    history.replaceState({}, '', url);
  };
  const setOwnerId = (id?: string) => { setOwnerIdState(id); updateUrl(view?.session.id, id); };
  const receive = (next: SessionView) => {
    liveView.current = next;
    setView(next);
    setSessions(current => [{ ...next.session, deletedAt: current.find(item => item.id === next.session.id)?.deletedAt }, ...current.filter(item => item.id !== next.session.id)]);
  };
  const open = async (id: string) => {
    setBusy(true); setError('');
    try { const next = await api.session(id); receive(next); updateUrl(id, ownerId); requestAnimationFrame(() => window.scrollTo({ top: 0 })); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '판을 열지 못했어요.'); } finally { setBusy(false); }
  };
  const created = async (next: SessionView) => { await leaveWorkspace.current?.(); receive(next); setDialog(null); setOwnerIdState(undefined); updateUrl(next.session.id); requestAnimationFrame(() => window.scrollTo({ top: 0 })); };
  const mutate: Mutate = async (task, message) => {
    pending.current += 1; setBusy(true); setError('');
    try { receive(await task()); if (message) showToast(message); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '저장하지 못했어요.'); throw reason; }
    finally { pending.current -= 1; setBusy(pending.current > 0); }
  };
  const back = () => fire((async () => { await leaveWorkspace.current?.(); setView(null); setOwnerIdState(undefined); updateUrl(); setSessions(await api.sessions(true)); })());

  async function hideBoards(id?: string) {
    setBusy(true); setError(''); setToast('');
    try { const result = id ? await api.removeSession(id) : await api.archiveSessions(); setDeleteUndo(result.ids); setSessions(await api.sessions(true)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '판을 삭제하지 못했어요.'); }
    finally { setBusy(false); }
  }
  async function restoreBoards(ids: string[]) {
    setBusy(true); setError('');
    try { await api.restoreSessions(ids); setSessions(await api.sessions(true)); setDeleteUndo([]); showToast('판을 복원했어요'); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '판을 복원하지 못했어요.'); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      setLoading(true); setError('');
      try {
        const results = await Promise.all([api.sessions(true), api.packs(), api.status()]);
        if (cancelled) return;
        setSessions(results[0]); setPacks(results[1]); setStatus(results[2]);
        const id = new URLSearchParams(location.search).get('session');
        if (id) { const next = await api.session(id); if (!cancelled) setView(next); }
      } catch (reason) { if (!cancelled) setError(reason instanceof Error ? reason.message : '서버에 연결하지 못했어요.'); }
      finally { if (!cancelled) setLoading(false); }
    };
    void initialize();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (view && ownerId && !view.session.players.some(player => player.id === ownerId)) {
      setOwnerIdState(undefined);
      updateUrl(view.session.id);
    }
  }, [view?.session.id, ownerId]);

  useEffect(() => {
    if (!view?.session.id) return;
    let cancelled = false;
    let inFlight = false;
    const timer = setInterval(async () => {
      if (inFlight || pending.current || dialog || document.hidden || document.querySelector('[role="dialog"]')) return;
      const active = document.activeElement;
      if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return;
      inFlight = true;
      try {
        const next = await api.session(view.session.id);
        if (!cancelled && !pending.current && liveView.current?.session.id === next.session.id && liveView.current.session.updatedAt !== next.session.updatedAt) receive(next);
      } catch { /* Keep local work visible; a subsequent mutation reports server errors. */ }
      finally { inFlight = false; }
    }, 4500);
    return () => { cancelled = true; clearInterval(timer); };
  }, [view?.session.id, dialog]);

  const liveSessions = sessions.filter(session => !session.deletedAt);
  const visibleSessions = sessions.filter(session => (filter === 'trash' ? !!session.deletedAt : !session.deletedAt) && (!search || `${session.name} ${packs.find(pack => pack.id === session.gamePackId)?.title || ''}`.toLowerCase().includes(search.toLowerCase())) && (filter !== 'saved' || session.snapshots.length > 0));
  const openExample = () => fire(mutate(() => api.create({ example: true }), '카탄 예시를 열었어요').then(() => { const next = liveView.current; if (next) updateUrl(next.session.id); }));
  const closeMenu = (event: { currentTarget: HTMLElement }) => event.currentTarget.closest('details')?.removeAttribute('open');
  const listTitle = filter === 'trash' ? '삭제한 판' : filter === 'saved' ? '저장한 판' : '내 판';
  return <div className="app-shell">
    <aside className="sidebar"><button className="brand" onClick={back} aria-label="KeepBoard 내 판"><span className="brand-icon"><Hexagon size={26} strokeWidth={2.25}/><span/></span>KeepBoard</button><nav aria-label="메인 메뉴"><button className={!view ? 'active' : ''} onClick={back}><LayoutGrid size={20}/>내 판<span className="nav-count">{liveSessions.length}</span></button><button onClick={() => setDialog('library')}><BookOpen size={20}/>게임 목록</button></nav></aside>
    <main className={`main-content ${view ? 'in-session' : ''}`}>
      {loading ? <div className="loading-screen" role="status"><LoaderCircle className="spin" size={28}/><p>불러오는 중…</p></div> : view ? <SessionWorkspace key={view.session.id} view={view} busy={busy} status={status} mutate={mutate} onBack={back} ownerId={ownerId} setOwnerId={setOwnerId} onToast={showToast} onReadyToLeave={save => { leaveWorkspace.current = save; }}/> : <>
        <header className="home-head">
          {filter === 'all' ? <h1>{listTitle}</h1> : <div className="home-head-back"><button className="icon-button" aria-label="내 판 전체" onClick={() => setFilter('all')}><ArrowLeft size={22}/></button><h1>{listTitle}</h1></div>}
          <div className="home-actions">
            <details className="board-menu"><summary className="icon-button" aria-label="판 메뉴"><MoreHorizontal size={22}/></summary><div className="menu-panel">
              <button onClick={event => { closeMenu(event); setDialog('library'); }}><BookOpen size={18}/>게임 목록</button>
              {filter !== 'saved' && <button onClick={event => { closeMenu(event); setFilter('saved'); }}><Check size={18}/>저장한 판만</button>}
              {filter !== 'trash' && <button onClick={event => { closeMenu(event); setFilter('trash'); }}><Undo2 size={18}/>삭제한 판</button>}
              <button className="menu-danger" disabled={busy || !liveSessions.length} onClick={event => { closeMenu(event); void hideBoards(); }}><Trash2 size={18}/>전체 삭제</button>
            </div></details>
            <button className="button primary home-new" disabled={busy || !packs.length} onClick={() => setDialog('create')}><Plus size={20}/>새 판</button>
          </div>
        </header>
        {(liveSessions.length > 5 || search) && <label className="search-box"><Search size={18}/><input type="search" aria-label="판 찾기" placeholder="판 이름이나 게임…" autoComplete="off" name="board-search" value={search} onChange={event => setSearch(event.target.value)}/>{search && <button className="icon-button" aria-label="검색 지우기" onClick={() => setSearch('')}><X size={18}/></button>}</label>}
        {visibleSessions.length ? <ul className="board-list">{visibleSessions.map(session => {
          const pack = packs.find(item => item.id === session.gamePackId);
          const evidence = session.evidence.find(item => item.scope === 'public' && !item.ownerId);
          const saved = session.snapshots.at(-1);
          return <li className="board-row" key={session.id}>
            <button className="board-open" disabled={busy || !!session.deletedAt} onClick={() => void open(session.id)}>
              <img className="board-thumb" src={evidence?.url || '/demo-board.svg'} alt="" width={72} height={72} loading="lazy" decoding="async"/>
              <span className="board-text"><strong>{session.name}</strong><span className="board-meta">{pack?.title || session.gamePackId}{session.example ? ' 예시' : ''}</span><span className="board-meta"><span className="player-colors" aria-label={`${session.players.length}명`}>{session.players.map(player => <span key={player.id} style={{ background: player.color }}/>)}</span><time dateTime={saved?.createdAt || session.updatedAt}>{saved ? `${formatDate(saved.createdAt)} 저장` : formatDate(session.updatedAt)}</time></span></span>
            </button>
            {session.deletedAt ? <button className="button secondary small-button" disabled={busy} onClick={() => void restoreBoards([session.id])}><Undo2 size={18}/>복원</button> : <button className="icon-button board-delete" aria-label={`${session.name} 삭제`} disabled={busy} onClick={() => void hideBoards(session.id)}><Trash2 size={18}/></button>}
          </li>;
        })}</ul> : <Empty title={search ? '찾는 판이 없어요' : filter === 'trash' ? '삭제한 판 없음' : filter === 'saved' ? '저장한 판 없음' : '아직 판이 없어요'} action={search || filter !== 'all' ? undefined : <div className="button-row"><button className="button primary" disabled={!packs.length || busy} onClick={() => setDialog('create')}><Plus size={20}/>새 판</button><button className="button secondary" disabled={!packs.length || busy} onClick={openExample}>카탄 예시 열기</button></div>}/>}
      </>}
      {error && <div className="error-banner" role="alert"><p>{error}</p><button className="icon-button" aria-label="닫기" onClick={() => setError('')}><X size={20}/></button></div>}
    </main>
    {dialog === 'create' && <CreateDialog packs={packs} onClose={() => setDialog(null)} onCreated={created}/>}
    {dialog === 'library' && <LibraryDialog packs={packs} onClose={() => setDialog(null)} onChanged={refreshPacks}/>}
    {deleteUndo.length > 0 && <div className="delete-undo" role="status"><span>판 {deleteUndo.length}개 삭제</span><button disabled={busy} onClick={() => void restoreBoards(deleteUndo)}><Undo2 size={18}/>되돌리기</button></div>}
    {toast && !deleteUndo.length && <div className="toast" role="status"><Check size={18}/>{toast}</div>}
    {busy && !view && <div className="mutation-indicator" role="status"><Busy/></div>}
  </div>;
}
