import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, Check, Blocks, Dice5, Flag, Hammer, HandCoins, Handshake, Hexagon, ImagePlus, LockKeyhole, NotebookPen, Play, Save, SkipForward, Trophy, Users, VenetianMask, Wheat, type LucideIcon } from 'lucide-react';
import type { AIStatus, Assertion, Evidence, SessionView, Value } from '../shared/types';
import { confirmed } from '../shared/catanSummary';
import { api, readPhoto } from './api';
import { CatanOverview } from './CatanOverview';
import { SceneWorkspace } from './SceneWorkspace';
import { PlayersDialog } from './Dialogs';
import { CameraDialog, PhotoDialog, type PhotoInput } from './Capture';
import { fire, type Mutate } from './Fields';
import { addSavedScanEvidence, createScanBatch, finishScanBatch, type ScanBatch, type ScanRunContext } from './scanBatch';
import { createScanUploadQueue, SCAN_QUEUE_MAX_BYTES, type UploadSnapshot } from './scanUploads';
import { recordScanTiming } from './scanTiming';
import { SCAN_LIMIT } from './scanQuality';
import { Busy, PlayerPiece, formatDate } from './ui';
import { BoardEvent, CurrentTurnMark } from './BoardFeedback';
import { BRAND_IMAGES } from './brandImages';
import {PrivatePin} from './PrivatePin';
import './correction-workspace.css';

interface RunningCapture { batch: ScanBatch }
interface GalleryTransfer { run: RunningCapture; uploads: ReturnType<typeof createScanUploadQueue<PhotoInput, Evidence>>; unread: File[]; snapshot: UploadSnapshot<Evidence>; phase: 'reading' | 'sending' | 'failed' }
interface BatchReadout { context: ScanRunContext; evidenceIds: string[]; state: 'manual' | 'analyzing' | 'done' | 'failed'; error?: string }
type SaveDraft = (() => Promise<void>) | null;
export default function SessionWorkspace({ view, busy, status, mutate, onBack, ownerId, setOwnerId, onToast, onReadyToLeave }: { view: SessionView; busy: boolean; status: AIStatus | null; mutate: Mutate; onBack: () => void; ownerId?: string; setOwnerId: (id?: string) => Promise<void>; onToast: (message: string) => void; onReadyToLeave?: (save: SaveDraft) => void }) {
  const { session } = view;
  const personalCatan = view.pack.id === 'catan-base' && !!ownerId;
  const privateLocked=!!ownerId&&!!view.privacy?.protectedOwnerIds.includes(ownerId)&&!view.privacy?.unlockedOwnerIds.includes(ownerId);
  const [editingPlayers, setEditingPlayers] = useState(false);
  const [cameraRun, setCameraRun] = useState<RunningCapture | null>(null);
  const [lastScan, setLastScan] = useState<BatchReadout | null>(null);
  const analysisInFlight = useRef(new Set<string>());
  const [photo, setPhoto] = useState<{ evidence: Evidence; region?: Assertion['region'] } | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [gallery, setGallery] = useState<GalleryTransfer | null>(null);
  const galleryRef = useRef<GalleryTransfer | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const unload = (event: BeforeUnloadEvent) => { if (galleryRef.current) event.preventDefault(); };
    window.addEventListener('beforeunload', unload);
    return () => { alive.current = false; galleryRef.current?.uploads.stop(); window.removeEventListener('beforeunload', unload); };
  }, []);
  const [working, setWorking] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(0);
  const editorSave = useRef<SaveDraft>(null), contextSave = useRef<SaveDraft>(null), assetSave = useRef<SaveDraft>(null);
  const currentScreen = useRef({ sessionId: session.id, ownerId });
  currentScreen.current = { sessionId: session.id, ownerId };
  const snapshot = session.snapshots.at(-1);
  const locked = busy || working || uploading || !!gallery;
  async function flush() { if (cameraRun || galleryRef.current) throw new Error('사진 전송을 마치거나 실패한 사진을 제외한 뒤 이동해 주세요.'); await editorSave.current?.(); await assetSave.current?.(); await contextSave.current?.(); }
  useEffect(() => { onReadyToLeave?.(flush); return () => onReadyToLeave?.(null); });
  async function changeOwner(id?: string) { setWorking(true); try { await flush();await setOwnerId(id); } finally { setWorking(false); } }
  async function saveBoard() { setWorking(true); try { await flush(); await mutate(() => api.commit(session.id, true), '저장했어요'); if (alive.current) setSaveFeedback(event => event + 1); } finally { setWorking(false); } }
  async function startTurn(playerId: string) { setWorking(true); try { await flush(); await mutate(() => api.nextTurn(session.id, playerId), '새 차례를 시작했어요'); } finally { setWorking(false); } }
  function newCaptureRun(capturedOwner: string | undefined, purpose: 'capture' | 'restore' = 'capture'): RunningCapture {
    setLastScan(null);
    return { batch: createScanBatch({ id: globalThis.crypto?.randomUUID?.() || `scan-${Date.now()}-${Math.random().toString(36).slice(2)}`, sessionId: session.id, captureEpoch: session.captureEpoch, ownerId: capturedOwner, purpose, instruction: '', aiEnabled: !!status?.configured }) };
  }
  function openCamera(options?: { ownerId?: string; purpose?: 'capture' | 'restore' }) {
    setCameraRun(newCaptureRun(options ? options.ownerId : ownerId, options?.purpose));
  }
  async function saveRunPhoto(run: RunningCapture, input: PhotoInput): Promise<Evidence> {
    const context = run.batch.context;
    if (run.batch.finished || run.batch.evidenceIds.length >= SCAN_LIMIT) throw new Error('마쳤거나 6장을 확보한 스캔입니다. 새 스캔을 시작해 주세요.');
    let saved: Evidence | undefined;
    await mutate(async () => {
      const response = await api.evidence(context.sessionId, { ...input, scope: context.ownerId ? 'player' : 'public', ownerId: context.ownerId, expectedCaptureEpoch: context.captureEpoch });
      const evidence = response.session.evidence.find(item => item.id === response.createdEvidenceId);
      if (!evidence) throw new Error('사진 원본 저장 식별자를 확인하지 못했습니다. 원본은 유지되며 자동 분석에 추가하지 않았어요.');
      run.batch = addSavedScanEvidence(run.batch, evidence);
      saved = evidence;
      return response;
    });
    return saved!;
  }
  async function analyzeBatch(batch: Pick<BatchReadout, 'context' | 'evidenceIds'>) {
    const { context, evidenceIds } = batch;
    if (!evidenceIds.length || analysisInFlight.current.has(context.id)) return;
    analysisInFlight.current.add(context.id);
    setLastScan({ context, evidenceIds: [...evidenceIds], state: 'analyzing' });
    try {
      await mutate(() => api.analyze(context.sessionId, { evidenceIds: [...evidenceIds], expectedCaptureEpoch: context.captureEpoch, purpose: context.purpose, instruction: context.instruction }), '사진을 읽었어요. 그림에서 고쳐 주세요');
      setLastScan(current => current?.context.id === context.id ? { ...current, state: 'done', error: undefined } : current);
      if (currentScreen.current.sessionId === context.sessionId && currentScreen.current.ownerId === context.ownerId) {
        requestAnimationFrame(() => document.querySelector('.scene-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    } catch (reason) {
      setLastScan(current => current?.context.id === context.id ? { ...current, state: 'failed', error: reason instanceof Error ? reason.message : 'AI 판독 실패. 원본은 유지됩니다.' } : current);
    } finally { analysisInFlight.current.delete(context.id); }
  }
  async function finishCaptureRun(run: RunningCapture) {
    if (run.batch.analysisClaimed) return;
    const finished = finishScanBatch(run.batch);
    run.batch = finished.batch;
    setCameraRun(current => current === run ? null : current);
    if (!run.batch.evidenceIds.length) return;
    if (finished.evidenceIds.length) await analyzeBatch({ context: run.batch.context, evidenceIds: finished.evidenceIds });
    else setLastScan({ context: run.batch.context, evidenceIds: [...run.batch.evidenceIds], state: 'manual' });
  };

  function showGallery(transfer: GalleryTransfer) { if (alive.current) setGallery({ ...transfer }); }
  async function sendGalleryFiles(transfer: GalleryTransfer, files: File[]) {
    transfer.phase = 'reading'; transfer.unread = []; showGallery(transfer);
    for (const file of files) {
      if (!alive.current) return;
      try {
        const estimatedBytes = Math.ceil(file.size * 8 / 3) + 256;
        if (estimatedBytes + transfer.uploads.snapshot().retainedBytes > SCAN_QUEUE_MAX_BYTES) await transfer.uploads.drain();
        if (estimatedBytes + transfer.uploads.snapshot().retainedBytes > SCAN_QUEUE_MAX_BYTES) throw new Error('사진 전송 대기 공간 부족');
        const start = performance.now();
        const input = await readPhoto(file);
        recordScanTiming({ stage: 'gallery-read', ms: performance.now() - start, photos: 1, bytes: file.size });
        transfer.uploads.enqueue({ ...input, label: file.name }, input.dataUrl.length * 2);
      } catch { transfer.unread.push(file); }
    }
    transfer.phase = 'sending'; showGallery(transfer);
    await finishGallery(transfer);
  }
  async function finishGallery(transfer: GalleryTransfer) {
    await transfer.uploads.drain();
    if (!alive.current) return;
    transfer.snapshot = transfer.uploads.snapshot();
    setUploading(false);
    if (transfer.unread.length || transfer.snapshot.entries.some(e => e.state === 'failed')) {
      transfer.phase = 'failed'; showGallery(transfer); return;
    }
    galleryRef.current = null; setGallery(null);
    await finishCaptureRun(transfer.run);
  }
  async function retryGallery(transfer: GalleryTransfer) {
    setUploading(true); transfer.uploads.retryFailed();
    await sendGalleryFiles(transfer, [...transfer.unread]);
  }
  async function omitGalleryFailures(transfer: GalleryTransfer) {
    transfer.uploads.discardFailed(); transfer.unread = []; await finishGallery(transfer);
  }

  const captureLabel = personalCatan ? '손패 스캔' : '판 스캔';
  const uploadLabel = personalCatan ? '개인 사진 추가' : '사진 추가';
  const currentPlayer = confirmed(session, 'currentPlayer')?.value;
  const hasPhotos = session.evidence.some(item => item.kind !== 'note' && (ownerId ? item.ownerId === ownerId : !item.ownerId));
  return <div className="correction-workspace">
    <header className="correction-heading"><button className="icon-button cw-back" aria-label="내 보드로" disabled={locked} onClick={onBack}><ArrowLeft size={22}/></button><div className="cw-title"><h1>{session.name}</h1><p><span>{view.pack.title}</span><span aria-label={`${session.players.length}명`}><Users size={13} aria-hidden="true"/>{session.players.length}</span><span className={snapshot ? 'cw-saved' : 'cw-unsaved'}>{snapshot ? <><Check size={13} aria-hidden="true"/><span className="sr-only">마지막 저장 </span>{formatDate(snapshot.createdAt)}</> : '저장 전'}</span></p></div>
      <div className="cw-actions">{!privateLocked && <><button className="button secondary small-button" aria-label={captureLabel} disabled={locked} onClick={() => fire(flush().then(() => openCamera()))}><Camera size={18}/><span>{captureLabel}</span></button><button className="button secondary small-button" aria-label={uploadLabel} disabled={locked} onClick={() => upload.current?.click()}><ImagePlus size={18}/><span>{uploadLabel}</span></button></>}<button className="button secondary small-button" aria-label="플레이어 이름과 색" disabled={locked} onClick={() => fire(flush().then(() => setEditingPlayers(true)))}><Users size={18}/><span>플레이어</span></button><button className="button primary small-button cw-save-top" disabled={locked} onClick={() => fire(saveBoard())}><Save size={18}/>저장</button></div>
    </header>
    {saveFeedback > 0 && <BoardEvent key={saveFeedback} kind="save"/>}
    <div className="owner-tabs" role="tablist" aria-label="누구의 기록"><button role="tab" aria-selected={!ownerId} className={!ownerId ? 'active' : ''} disabled={locked} onClick={() => fire(changeOwner(undefined))}><Hexagon size={16}/>공용</button>{session.players.map(player => <button role="tab" key={player.id} aria-selected={ownerId === player.id} className={ownerId === player.id ? 'active' : ''} disabled={locked} onClick={() => fire(changeOwner(player.id))}><PlayerPiece color={player.color} game={view.pack.id} size={24}/>{player.name}{currentPlayer === player.id && <CurrentTurnMark/>}{view.privacy?.protectedOwnerIds.includes(player.id) && <LockKeyhole size={13} aria-label="비밀번호 보호"/>}</button>)}</div>
    {ownerId&&<PrivatePin key={`${ownerId}:${privateLocked}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} beforeChange={flush}/>}
    {!privateLocked&&<div className="cw-grid">
      <div className="cw-main">
        {gallery && <div className="scan-readout" role="status"><span>{gallery.phase === 'reading' ? '사진을 준비하고 있어요…' : `사진 전송 ${gallery.snapshot.entries.filter(e => e.state === 'saved').length}/${gallery.snapshot.entries.length + gallery.unread.length}${gallery.phase === 'failed' ? ' · 보내지 못한 사진이 남아 있어요.' : ' · 보내는 중…'}`}</span>{gallery.phase === 'failed' && <><button className="button text small-button" disabled={busy || uploading} onClick={() => void retryGallery(galleryRef.current!)}>전송 다시 시도</button><button className="button text small-button" disabled={busy || uploading} onClick={() => void omitGalleryFailures(galleryRef.current!)}>실패한 사진 빼고 마치기</button></>}</div>}
        {lastScan && lastScan.context.ownerId === ownerId && <p role="status" className={`scan-readout ${lastScan.state}`}>{lastScan.state === 'analyzing' ? '사진을 읽고 있어요…' : lastScan.state === 'failed' ? '사진은 남아 있어요. 다시 읽거나 직접 고칠 수 있어요.' : lastScan.state === 'manual' ? personalCatan ? '개인 사진을 추가했어요. 보유 수량을 확인해 주세요.' : '사진을 추가했어요. 그림에 부품을 놓아 주세요.' : personalCatan ? '카드 목록과 보유 수량을 확인해 주세요.' : '그림을 확인하고 다른 곳만 고쳐 주세요.'}{lastScan.state === 'failed' && <button className="button text small-button" disabled={locked} onClick={() => void analyzeBatch(lastScan)}>다시 읽기</button>}</p>}
        {!hasPhotos && !gallery && !cameraRun && <section className="capture-start" aria-label={personalCatan ? '내 카드 찍기' : '판 위에서 찍기'}><img src={BRAND_IMAGES.captureGuide} alt="판 위에서 휴대폰을 평행하게 들고 찍는 모습" width={900} height={900} loading="lazy" decoding="async"/><div><div className="button-row"><button className="button primary" disabled={locked} onClick={() => fire(flush().then(() => openCamera()))}><Camera size={18}/>{captureLabel}</button><button className="button secondary" disabled={locked} onClick={() => upload.current?.click()}><ImagePlus size={18}/>{uploadLabel}</button></div></div></section>}
        {personalCatan && <CatanOverview key={`assets:${ownerId}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onOwner={id => fire(changeOwner(id))} onReadyToSave={save => { assetSave.current = save; }}/>}
        <SceneWorkspace key={`scene:${ownerId || 'public'}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onReadyToSave={save => { editorSave.current = save; }} onEvidence={(evidence, region) => setPhoto({ evidence, region })}/>
      </div>
      <aside className="cw-side" aria-label="차례와 메모">
        <QuickContext onStartTurn={id => fire(startTurn(id))} key={ownerId || 'public'} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onReadyToSave={save => { contextSave.current = save; }}/>
        {!personalCatan && <CatanOverview key={`assets:${ownerId || 'public'}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onOwner={id => fire(changeOwner(id))} onReadyToSave={save => { assetSave.current = save; }}/>}
      </aside>
    </div>}
    <footer className="quick-save" aria-label="주요 동작">{!privateLocked && <><button className="button secondary" disabled={locked} onClick={() => fire(flush().then(() => openCamera()))}><Camera size={22}/><span>{captureLabel}</span></button><button className="button secondary" disabled={locked} onClick={() => upload.current?.click()}><ImagePlus size={22}/><span>{uploadLabel}</span></button></>}<button className="button secondary" disabled={locked} onClick={() => fire(flush().then(() => setEditingPlayers(true)))}><Users size={22}/><span>플레이어</span></button><button className="button primary" disabled={locked} onClick={() => fire(saveBoard())}><Save size={22}/><span>저장</span></button></footer>
    {editingPlayers && <PlayersDialog players={session.players} onClose={() => setEditingPlayers(false)} onSave={players => mutate(() => api.update(session.id, { players }), '플레이어 이름과 색을 바꿨어요')}/>}

    <input hidden ref={upload} type="file" accept="image/*" multiple onChange={async event => {
      const files = Array.from(event.target.files || []); event.target.value = ''; if (!files.length) return;
      setUploading(true); const run = newCaptureRun(ownerId);
      try {
        await flush();
        const transfer = { run, unread: [], snapshot: { entries: [], active: false, retainedBytes: 0 }, phase: 'reading' } as unknown as GalleryTransfer;
        transfer.uploads = createScanUploadQueue(input => saveRunPhoto(run, input), snapshot => { transfer.snapshot = snapshot; showGallery(transfer); });
        galleryRef.current = transfer; showGallery(transfer);
        if (files.length > SCAN_LIMIT) onToast(`처음 ${SCAN_LIMIT}장을 추가해요`);
        await sendGalleryFiles(transfer, files.slice(0, SCAN_LIMIT));
      } catch (reason) { setUploading(false); onToast(reason instanceof Error ? reason.message : '사진을 추가하지 못했어요.'); }
    }}/>
    {cameraRun && <CameraDialog key={cameraRun.batch.context.id} onClose={() => void finishCaptureRun(cameraRun)} onCapture={input => saveRunPhoto(cameraRun, input)}/>}
    {photo && <PhotoDialog evidence={photo.evidence} region={photo.region} onClose={() => setPhoto(null)} onCrop={async input => { await mutate(() => api.evidence(session.id, { ...input, scope: photo.evidence.scope, ownerId: photo.evidence.ownerId, sourceEvidenceId: photo.evidence.id }), '확대한 사진을 추가했어요'); }}/>} 
    {(busy || working || uploading) && <div className="mutation-indicator" role="status"><Busy label={lastScan?.state === 'analyzing' ? '사진을 읽고 있어요' : uploading || cameraRun ? '사진을 보내고 있어요' : '저장하고 있어요'}/></div>}
  </div>;
}

const PHASE_ICONS: Record<string, LucideIcon> = { await_roll: Dice5, production: Wheat, robber_move: VenetianMask, robber_steal: HandCoins, trade: Handshake, build: Hammer, action: Blocks, end_turn: SkipForward, setup: Flag, finished: Trophy };
// Off the main turn loop: the 7/robber branch and the before/after-game bookends.
const sidePhase = (value: string) => /robber|seven/.test(value) || value === 'setup' || value === 'finished';

// Turn HUD: players in turn order with the current and next seat marked, the phase as steps, one memo line.
function QuickContext({ view, ownerId, busy, mutate, onReadyToSave, onStartTurn }: { onStartTurn: (id: string) => void; view: SessionView; ownerId?: string; busy: boolean; mutate: Mutate; onReadyToSave: (save: SaveDraft) => void }) {
  const { session, pack } = view;
  const current = String(confirmed(session, 'currentPlayer')?.value ?? '');
  const currentPhase = String(confirmed(session, 'turn.phase')?.value ?? '');
  const savedNote = session.notes[ownerId || 'public'] || '';
  const [player, setPlayer] = useState(current), [phase, setPhase] = useState(currentPhase), [note, setNote] = useState(savedNote);
  const edits = useRef({ player: false, phase: false, note: false });
  useEffect(() => { if (!edits.current.player) setPlayer(current); if (!edits.current.phase) setPhase(currentPhase); if (!edits.current.note) setNote(savedNote); }, [current, currentPhase, savedNote]);
  const dirty = player !== current || phase !== currentPhase || note !== savedNote;
  useEffect(() => { onReadyToSave(dirty ? async () => {
    const answers: { field: string; value: Value }[] = [];
    if (!ownerId && player !== current) answers.push({ field: 'currentPlayer', value: player || null });
    if (!ownerId && phase !== currentPhase) answers.push({ field: 'turn.phase', value: phase || null });
    await mutate(() => api.update(session.id, { answers, ...(note !== savedNote ? { notes: { [ownerId || 'public']: note } } : {}) })); edits.current = { player: false, phase: false, note: false };
  } : null); return () => onReadyToSave(null); });
  const phases = pack.fields.find(f => f.key === 'turn.phase')?.options ?? [];
  const seat = session.players.findIndex(p => p.id === player);
  const next = seat >= 0 && session.players.length > 1 ? session.players[(seat + 1) % session.players.length].id : '';
  const choosePlayer = (id: string) => { edits.current.player = true; setPlayer(id); };
  const choosePhase = (value: string) => { edits.current.phase = true; setPhase(value); };
  const memo = <label className="turn-memo"><NotebookPen size={17} aria-hidden="true"/><span className="sr-only">{ownerId ? '내 메모' : '짧은 메모'}</span><textarea rows={1} value={note} disabled={busy} onChange={event => { edits.current.note = true; setNote(event.target.value); }} placeholder={ownerId ? '내 메모' : '메모'}/></label>;
  if (ownerId) return <section className="quick-context turn-hud" aria-label="내 메모">{memo}</section>;
  return <section className="quick-context turn-hud" aria-label="차례와 메모">
    <div className="turn-head"><h3>차례</h3>{pack.id === 'catan-base' && <button className="button primary small-button turn-start" disabled={busy || !player} onClick={() => onStartTurn(player)}><Play size={15} fill="currentColor"/>새 차례</button>}</div>
    <div className="turn-players" role="radiogroup" aria-label={player ? '누구 차례인가요?' : '누구 차례인가요? 모름'} inert={busy}>
      {session.players.map(p => <button key={p.id} type="button" role="radio" aria-checked={player === p.id} className={player === p.id ? 'is-turn' : p.id === next ? 'is-next' : ''} title={player === p.id ? '다시 누르면 모름' : undefined} onClick={() => choosePlayer(player === p.id ? '' : p.id)}><PlayerPiece color={p.color} game={pack.id} size={24}/><span>{p.name}</span>{player === p.id ? <CurrentTurnMark/> : p.id === next && <small>다음</small>}</button>)}
    </div>
    {phases.length > 0 && <div className="turn-phase" role="radiogroup" aria-label="어디까지 했나요?" inert={busy}>
      {[phases.filter(o => !sidePhase(o.value)), phases.filter(o => sidePhase(o.value))].map((group, row) => group.length > 0 && <div key={row} className={row ? 'turn-side' : 'turn-steps'}>
        {group.map(option => { const Icon = PHASE_ICONS[option.value]; return <button key={option.value} type="button" role="radio" aria-checked={phase === option.value} aria-label={option.label} title={option.label} className={`${phase === option.value ? 'active' : ''} ${/robber|seven/.test(option.value) ? 'is-branch' : ''}`} onClick={() => choosePhase(phase === option.value ? '' : option.value)}>{Icon ? <Icon size={17}/> : <b>{option.value === 'seven_discard' ? '7' : phases.indexOf(option) + 1}</b>}</button>; })}
      </div>)}
      <p className="turn-phase-label" aria-live="polite">{phases.find(o => o.value === phase)?.label ?? '단계 모름'}</p>
    </div>}
    {memo}
  </section>;
}
