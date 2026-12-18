import {liveRecordingAssertions} from '../shared/currentRecording';
import {PhotoBoardRegistration} from './PhotoBoardRegistration';
import {questionsForSession} from '../shared/userBoardQuestions';
import {restorationScenesForView} from '../shared/sceneProjection';
import {editVisibleBoard} from './api';
import type {BoardAnswerInput,BoardQuestion} from '../shared/userBoardTypes';
import {UnplacedSlotReview} from './SpatialPieceDetails';
import { newClientId, sha256Hex } from './browserCrypto';
import {registeredStructureDeclaration} from '../shared/registeredStructureDeclaration';
import {componentRecord} from '../shared/componentLinking';
import {ClipboardPhotoPaste} from './testOnly/ClipboardPhotoPaste';
import {drawingEnabled} from '../shared/releaseSupport';
import {PhotoRecordPanel,PhotoPreservation,recordPhotos} from './PhotoRecordPanel';
import {isHostedReader} from '../shared/lightweightRecognition';
import {ScanObservationResults,ScanProgressPreview} from './ScanObservationResults';
import {rereadPhotoRegion} from './photoRegionReread';
import type {LocalReaderSelection,LocalReaderCapabilities,PhotoReaderSelection} from '../shared/lightweightRecognition';
import {validatePhotoFrame,type ConfirmedPhotoFrame} from '../shared/photoGeometry';
import {LightweightReaderControls,sceneReadingSelection,selectedTemplateMode,stateTemplateReadingSelection,type SceneReadingProtocol,type StateTemplateReadingMode} from './LightweightReaderControls';
import {CatanPhotoFrame,CatanOverview,SceneWorkspace,RummikubWorkspace} from './nativeScreens';
import {usePhotoDefinition,selectPhotoReadingArea,loadPhotoDefinitions,photoDefinitionFor} from './photoDefinitions';
import {PhotoCaptureGuide,captureGuideText} from './PhotoCaptureGuide';
import {captureProfile,captureAreas,type CaptureTarget} from '../shared/photoCapture';
import {analysisJobMessage} from './analysisJobMessage';
import {createJobStatusPolling} from './jobStatusPolling';
import {numericJobMessage} from './numericReaderStatus';
import {activeAnalysisJob,type AnalysisJob} from '../shared/analysisJobs';
import { useEffect, useRef, useState } from 'react';
import {useSavedReadingReveal} from './useSavedReadingReveal';
import {restoredReadingIntent} from '../shared/saveIntent';
import {photoMapFor} from '../shared/photoMapProjection';
import './table-save.css';
import { ArrowLeft, Camera, Check, Hexagon, ImagePlus, LockKeyhole, MoreHorizontal, NotebookPen, Plus, Save, Users, X } from 'lucide-react';
import type { AIStatus, Assertion, Evidence, SessionView, Value } from '../shared/types';
import { confirmed } from '../shared/catanSummary';
import { api, readPhoto,type ScanUploadTicket,type ScanUploadReady } from './api';
import {GameEssentials} from './GameEssentials';
import {PhysicalPreservation} from './PreservationControls';
import {photoReadingNotices,photoMapUnreadPhotos,photoMapPendingPhotos,analysisJobResultsLoaded} from './photoReadingNotice';
import {commonReadFailure,READ_FAILURE_TEXT} from '../shared/readFailure';
import {simpleRead,boardReadStarted,epochHasRead,lastReadEpoch} from './simpleBoard';
import {readFixes,fixesUpdate,stampAdded,FIX_NOTE_KEY,type SimpleFixes} from './simpleFixes';
import {createFixSaveQueue,type FixSaveQueue} from './fixSaveQueue';
import {readHands,handsUpdate,handKinds} from './simpleHands';
import {SimpleBoardContent} from './SimpleBoardSections';
import {InviteSection,inviteAllowed} from './RoomInviteSection';
import {RoomHandsSection,handFromRead} from './RoomHands';
import {handsResourceSync,tallyUpdate,turnField,turnUpdate} from './simpleBoardParts';
import {PhotoReadingNotices} from './PhotoReadingNotice.tsx';
import {type ReadingCorrectionTarget} from './areaReadingGaps';
import { PlayersDialog } from './Dialogs';
import { OwnerColors } from './OwnerColors';
import { CameraDialog, PhotoDialog, type PhotoInput } from './Capture';
import { fire, type Mutate } from './Fields';
import { addSavedScanEvidence, createScanBatch, finishScanBatch, type ScanBatch, type ScanRunContext } from './scanBatch';
import { createScanUploadQueue, SCAN_QUEUE_MAX_BYTES, type UploadSnapshot } from './scanUploads';
import { recordScanTiming } from './scanTiming';
import { SCAN_LIMIT } from './scanQuality';
import { Busy, PlayerPiece, formatDate } from './ui';
import { BoardEvent, CurrentTurnMark } from './BoardFeedback';
import {PrivatePin} from './PrivatePin';
import {PHOTO_INPUT_SAVE_OPTIONS,type RummikubSaveOptions} from './rummikubSavePolicy';
import {canRecognizePhotos} from '../shared/recognition';
import {RoomInvite,RoomProfile,RoomPublicBoard} from './RoomEntry';
import {latestSnapshot} from '../shared/rooms';
import './correction-workspace.css';

// TEST_ONLY clipboard-photo-paste: Vite removes this branch from production.
const TEST_ONLY_CLIPBOARD_PHOTO_PASTE=typeof import.meta.env!=='undefined'&&import.meta.env.DEV;

type ReaderMode='existing'|'local'|'gemini'|'luna'|'terra'|'claude';
const isHostedMode=(mode:ReaderMode|undefined)=>mode==='gemini'||mode==='luna'||mode==='terra'||mode==='claude';
const templateCapableMode=(mode:ReaderMode)=>mode==='terra';
// Keep a stalled capability lookup from holding a photo-only save indefinitely.
async function capabilitiesForSave(pending:Promise<LocalReaderCapabilities|null>){
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try{
    return await Promise.race([pending,new Promise<null>(resolve=>{timeout=setTimeout(()=>resolve(null),5000);})]);
  }finally{clearTimeout(timeout);}
}
interface RunningCapture { reader?:PhotoReaderSelection;readingMode:ReaderMode;batch: ScanBatch; captureTarget?:CaptureTarget; guidance?:string; staged?:Map<string,ScanUploadReady>; photoIds?:Map<PhotoInput,string>;tickets?:Map<string,ScanUploadTicket> }
interface GalleryTransfer { run: RunningCapture; uploads: ReturnType<typeof createScanUploadQueue<PhotoInput, Evidence|ScanUploadReady>>; unread: File[]; snapshot: UploadSnapshot<Evidence|ScanUploadReady>; phase: 'reading' | 'sending' | 'failed' }
interface BatchReadout { reader?:PhotoReaderSelection;readingMode?:ReaderMode;captureTarget?:CaptureTarget; context: ScanRunContext; evidenceIds: string[]; state: 'manual' | 'analyzing' | 'done' | 'failed'; error?: string; candidateCount?: number }
export function rummikubReadoutMessage(state: BatchReadout['state'], candidateCount?: number) {
  if (state === 'analyzing') return '사진을 읽고 있어요…';
  if (state === 'manual') return '사진을 보관했어요.';
  if (state === 'failed') return '사진 읽기에 실패했어요.';
  return candidateCount === 0 ? '새 타일이 없어요.' : '';
}
type SaveDraft = ((options?:RummikubSaveOptions) => Promise<void>) | null;
const FIX_SAVE_FAILED='고친 내용을 저장하지 못했어요. 다시 해 주세요.';
export default function SessionWorkspace({ view, busy, status, mutate, onBack, onNewBoard, ownerId, setOwnerId, onToast, onReadyToLeave, layout='full' }: { /** simple: 모든 게임이 쓰는 간단 화면(앱 기본). full: 예전의 전체 기록 화면. */layout?:'simple'|'full'; view: SessionView; busy: boolean; status: AIStatus | null; mutate: Mutate; onBack: () => void; onNewBoard?: () => void; ownerId?: string; setOwnerId: (id?: string) => Promise<void>; onToast: (message: string) => void; onReadyToLeave?: (save: SaveDraft) => void }) {
  const { session } = view;
  const [fullScreen,setFullScreen]=useState(false);
  const drawing=drawingEnabled(view.pack);
  const readonlyPublic=!!view.roomAccess&&!ownerId&&view.roomAccess.role!=='host';
  const [showInvite,setShowInvite]=useState(false);
  const personalCatan = view.pack.id === 'catan-base' && !!ownerId;
  const personalRummikub = view.pack.id === 'rummikub' && !!ownerId;
  const generic= view.pack.runtime?.support.recording==='generic';
  // Photo-map games (TI4): one "테이블 저장" entry — public scene, up to the photo limit, save and read start on "완료".
  const photoMapGame=!!photoMapFor(view.pack.runtime?.source.gameId??view.pack.id);
  // Photo-only screens do not mount the drawing organizer; keep their upload/retry tools reachable.
  const organizeRecordTools=generic&&drawing;
  // Only owners who actually set a PIN are locked; without one, scanning and editing start right away.
  const privateLocked=!!ownerId&&!!view.privacy?.protectedOwnerIds.includes(ownerId)&&!view.privacy?.unlockedOwnerIds.includes(ownerId);
  const [editingPlayers, setEditingPlayers] = useState(false);
  const [cameraRun, setCameraRun] = useState<RunningCapture | null>(null);
  // Photo-map: "완료" registers the photos, then this flag runs the existing Save once from a fresh render (no stale closure).
  const [autoSave,setAutoSave]=useState(false);
  const [tableSaveRequested,setTableSaveRequested]=useState(false);
  const [captureAreaId,setCaptureAreaId]=useState('');
  const [localCaptureAreaId,setLocalCaptureAreaId]=useState('');
  // Turn and memo stay one tap away on narrow screens (the board and save come first); the wide layout keeps them open beside the board.
  const [wide,setWide]=useState(()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia('(min-width:1101px)').matches);
  const [contextOpen,setContextOpen]=useState<boolean|null>(null);
  const [photoToolsOpen,setPhotoToolsOpen]=useState<boolean|null>(null);
  const readingKey=session.assertions.filter(a=>a.ownerId===ownerId&&(!!a.observationReceipts?.length||a.basis==='observation'&&a.evidenceIds.length>0)).at(-1)?.id;
  useEffect(()=>{if(readingKey)setPhotoToolsOpen(false);},[readingKey]);
  useEffect(()=>{if(typeof window==='undefined'||typeof window.matchMedia!=='function')return;const query=window.matchMedia('(min-width:1101px)'),change=()=>setWide(query.matches);query.addEventListener?.('change',change);return()=>query.removeEventListener?.('change',change);},[]);
  const [readers,setReaders]=useState<LocalReaderCapabilities|null>(null);
  const readerLookup=useRef<{sessionId:string; result:Promise<LocalReaderCapabilities|null>}|null>(null);
  const gemini=readers?.readers.find(r=>r.kind==='gemini-game-observation-v1'),geminiAvailable=!!gemini?.available;
  // Keep the production reader fixed unless the user explicitly changes the optional settings.
  const [readerMode,setReaderModeState]=useState<ReaderMode>('terra'),readerChosen=useRef(false);
  const setReaderMode=(mode:ReaderMode)=>{readerChosen.current=true;setReaderModeState(mode);};
  const [selectedTemplateReading,setStateTemplateReading]=useState<StateTemplateReadingMode>();
  const registration=!ownerId&&!localCaptureAreaId?registeredStructureDeclaration(view.pack):undefined;
  const registeredStructuresAvailable=!!registration;
  const stateTemplateReading=selectedTemplateMode(selectedTemplateReading, registeredStructuresAvailable,true,registration?.defaultEnabled);
  const [sceneReading,setSceneReading]=useState(false),[sceneProtocol,setSceneProtocol]=useState<SceneReadingProtocol>('scene-reading-v1');
  const [gapCorrection,setGapCorrection]=useState<ReadingCorrectionTarget>();
  const luna=readers?.readers.find(r=>r.kind==='luna-game-observation-v1'),lunaAvailable=!!luna?.available,terra=readers?.readers.find(r=>r.kind==='terra-high-game-observation-v1'),terraAvailable=!!terra?.available,claude=readers?.readers.find(r=>r.kind==='claude-game-observation-v1'),claudeAvailable=!!claude?.available;
  const hostedMode=drawing&&isHostedMode(readerMode),hostedAvailable=readerMode==='claude'?claudeAvailable:readerMode==='terra'?terraAvailable:readerMode==='luna'?lunaAvailable:geminiAvailable;
  // Claude becomes the default as soon as its key is connected, unless the user already picked a reader.
  useEffect(()=>{if(claudeAvailable&&!readerChosen.current)setReaderModeState('claude');},[claudeAvailable]);
  // A scoped scan keeps every selected current-epoch photo as a separate reading unit.
  const scoped=drawing&&readerMode!=='existing';
  const [localTask,setLocalTask]=useState<LocalReaderSelection['task']>();
  const [localInputMode,setLocalInputMode]=useState<NonNullable<LocalReaderSelection['inputMode']>>('original');
  const [frame,setFrame]=useState<ConfirmedPhotoFrame|null>(null),[framePhoto,setFramePhoto]=useState<{photo:Evidence;sha:string}|null>(null);
  const {definition,loading:definitionLoading,error:definitionError}=usePhotoDefinition(view.pack,drawing&&scoped);
  const localAvailable=!!readers?.readers.find(r=>r.kind==='local-observation-v1')?.available;
  const localSelection=definition?selectPhotoReadingArea(view.pack,definition,{ownerId,areaId:localCaptureAreaId,publicScene:hostedMode}):undefined;
  const localArea=localSelection?.area;
  const supportedLocalArea=!!localSelection?.supported;
  const numberCapability=readers?.readers.find(r=>r.kind==='local-observation-v1')?.tasks?.find(t=>t.task==='catan-numerals-v1');
  const numericScope=view.pack.id==='catan-base'&&definition?.nativeBridge==='catan'&&definition.gameId==='catan'&&definition.gameId===view.pack.runtime?.source?.gameId&&!ownerId&&localArea?.id==='board'&&localArea.partition==='common_public';
  const canUseCatanFrame=readerMode==='local'&&view.pack.id==='catan-base'&&!ownerId&&localArea?.id==='board'&&localArea.partition==='common_public';
  useEffect(()=>{
    if(!drawing)return;
    let active=true;
    const result=api.recognitionReaders().catch(()=>null);
    readerLookup.current={sessionId:session.id,result};
    result.then(capabilities=>{if(active)setReaders(capabilities);});
    return()=>{active=false;};
  },[session.id,drawing]);
  const [pendingRead,setPendingRead]=useState<Pick<BatchReadout,'context'|'evidenceIds'|'captureTarget'|'reader'|'readingMode'>|null>(null);
  const scopedPending=pendingRead?.context.sessionId===session.id&&pendingRead.context.ownerId===ownerId?pendingRead:null;
  useEffect(()=>{setPhotoToolsOpen(null);setCaptureAreaId('');setLocalCaptureAreaId('');setLocalTask(undefined);setLocalInputMode('original');setPendingRead(null);setFrame(null);setFramePhoto(null);setGapCorrection(undefined);setAutoSave(false);},[session.id,ownerId]);
  const [lastScan, setLastScan] = useState<BatchReadout | null>(null);
  const analysisInFlight = useRef(new Set<string>());
  const saveReadClaims=useRef(new Set<string>()),saveInFlight=useRef(false);
  const savedPhotoTargets=useRef(new Map<string,{sessionId:string;epoch:string;ownerId?:string;reader:PhotoReaderSelection}>());
  const discoveredJobs=useRef<Promise<{job:AnalysisJob|null}|null>>(Promise.resolve(null)),latestAnalysisJob=useRef<AnalysisJob|null>(null);
  const [scanProgress,setScanProgress]=useState<import('../shared/analysisJobs').ScanProgress|null>(null);
  const [serverJob,setServerJob]=useState<AnalysisJob|null>(null);
  const visibleJob=serverJob?.sessionId===session.id&&serverJob.ownerId===ownerId?serverJob:null;
  const [jobConnectionLost,setJobConnectionLost]=useState(false);
  const [jobAutoPaused,setJobAutoPaused]=useState(false);
  async function flushVisiblePreview(job:AnalysisJob){
    if(!session.saveIntents?.some(i=>i.staged?.provisional?.jobId===job.id&&!i.staged.final))return;
    await editorSave.current?.(PHOTO_INPUT_SAVE_OPTIONS);
    await essentialsSave.current?.();
  }
  const jobRefresh=useRef({mutate,flushVisiblePreview});jobRefresh.current={mutate,flushVisiblePreview};
  const refreshedJobs=useRef(new Set<string>());
  const jobPolling=useRef<ReturnType<typeof createJobStatusPolling>|null>(null);
  useEffect(()=>{let active=true;const received=new Set<number>();let partial:import('../shared/analysisJobs').ScanProgress|null=null;let pendingProgress:import('../shared/analysisJobs').ScanProgress|null=null;let requestedJob:AnalysisJob|null=null;const capturedEpoch=session.captureEpoch;
    let refreshedPreview:string|undefined;const sawActive=new Set<string>(),openedAssertions=session.assertions;
    let refreshing:Promise<unknown>=Promise.resolve();
    const refreshBoard=()=>refreshing=refreshing.catch(()=>{}).then(()=>jobRefresh.current.mutate(async()=>{
      if(!active)throw Error('지난 화면');const v=await api.session(session.id);
      if(!active||v.session.captureEpoch!==capturedEpoch)throw Error('촬영 단계 변경');return v;
    }));
    setScanProgress(null);setServerJob(null);latestAnalysisJob.current=null;setJobConnectionLost(false);setJobAutoPaused(false);if(privateLocked)return;
    const poller=createJobStatusPolling({
      read:async()=>{if(isHostedReader(requestedJob?.reader)&&activeAnalysisJob(requestedJob)){pendingProgress=await api.scanProgress(session.id,requestedJob.id,ownerId,partial?.jobId===requestedJob.id?[...received]:[]);return pendingProgress.job??requestedJob;}const lookup=api.analysisJobs(session.id,ownerId);discoveredJobs.current=lookup.then(r=>({job:r.jobs[0]??null}),()=>null);const response=await lookup,job=response.jobs[0]??null;
        if(isHostedReader(job?.reader)&&activeAnalysisJob(job)&&job.captureEpoch===capturedEpoch){
          pendingProgress=await api.scanProgress(session.id,job.id,ownerId,partial?.jobId===job.id?[...received]:[]);
        }return job;},
      onJob:job=>{if(!active)return;requestedJob=job;latestAnalysisJob.current=job;if(job&&activeAnalysisJob(job))sawActive.add(job.id);
        if(job&&['failed','interrupted'].includes(job.state)&&partial?.jobId===job.id&&partial.captureEpoch===capturedEpoch){partial={...partial,job};setScanProgress(partial);}
        else if(!job||!activeAnalysisJob(job)){setScanProgress(null);partial=null;received.clear();}
        else if(pendingProgress?.jobId===job.id&&pendingProgress.captureEpoch===capturedEpoch){
          const p=pendingProgress;if(partial?.jobId!==job.id){partial=null;received.clear();}
          p.units=p.units.map(u=>({...u,receipts:u.receipts??partial?.units.find(old=>old.index===u.index)?.receipts}));for(const u of p.units)if(u.receipts)received.add(u.index);partial=p;setScanProgress(p);
        }else if(partial?.jobId!==job.id){setScanProgress(null);partial=null;received.clear();}
        setServerJob(job);setJobConnectionLost(false);setJobAutoPaused(false);
        if(job?.photoStage==='provisional'&&activeAnalysisJob(job)&&refreshedPreview!==job.id){
          refreshedPreview=job.id;void refreshBoard().catch(()=>{refreshedPreview=undefined;});
        }},
      // 보드를 열 때 이미 끝나 있던 작업은 방금 불러온 기록에 결과가 들어 있다: 보드를 다시 불러오지 않는다(출시 준비 1단계, 막힌 곳 5).
      onCompleted:async job=>{if(refreshedJobs.current.has(job.id))return;if(!sawActive.has(job.id)&&analysisJobResultsLoaded(openedAssertions,ownerId,job.evidenceIds)){refreshedJobs.current.add(job.id);return;}refreshedJobs.current.add(job.id);try{await refreshing;await jobRefresh.current.flushVisiblePreview(job);await refreshBoard();}catch(error){refreshedJobs.current.delete(job.id);throw error;}},
      onError:reason=>{setJobAutoPaused(reason==='auto-limit');setJobConnectionLost(true);},
      visible:()=>typeof document==='undefined'||!document.hidden,
      subscribeVisibility:change=>{if(typeof document==='undefined')return()=>{};document.addEventListener('visibilitychange',change);return()=>document.removeEventListener('visibilitychange',change);},
      schedule:(check,delay)=>setTimeout(check,delay),cancel:timer=>clearTimeout(timer),
    });
    jobPolling.current=poller;poller.start();return()=>{active=false;poller.stop();if(jobPolling.current===poller)jobPolling.current=null;};
  },[session.id,ownerId,privateLocked,session.captureEpoch]);
  const [photo, setPhoto] = useState<{ evidence: Evidence; region?: Assertion['region'] } | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const detailTarget=useRef<import('../shared/scanObservation').ScanTarget|null>(null);
  const [uploading, setUploading] = useState(false);
  const [gallery, setGallery] = useState<GalleryTransfer | null>(null);
  const galleryRef = useRef<GalleryTransfer | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    // 2026-12-18: 고친 내용을 아직 저장하는 중이어도 떠나기 전에 묻는다.
    const unload = (event: BeforeUnloadEvent) => { if (galleryRef.current || fixQueue.current?.busy()) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', unload);
    return () => { alive.current = false; galleryRef.current?.uploads.stop(); window.removeEventListener('beforeunload', unload); };
  }, []);
  const [working, setWorking] = useState(false);
  // Keep the selected owner tab visible by scrolling the strip sideways only; never move the page vertically.
  const ownerTabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = ownerTabs.current, active = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!strip || !active) return;
    const left = active.offsetLeft, right = left + active.offsetWidth;
    if (left < strip.scrollLeft) strip.scrollTo({ left: Math.max(0, left - 12) });
    else if (right > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: right - strip.clientWidth + 12 });
  }, [ownerId]);
  const [saveFeedback, setSaveFeedback] = useState(0);
  const dockRoot = useRef<HTMLDivElement>(null);
  const [dockOpen, setDockOpen] = useState<string | null>(null);
  const [dockKeys, setDockKeys] = useState('');
  // Which dock panels exist on this board and which one is open (they open closed or open by their own defaults).
  useEffect(() => {
    const root = dockRoot.current?.closest('.correction-workspace'); if (!root) return;
    const present = ['scan', 'context', 'players'].filter((_, index) => root.querySelector([ '.cw-mobile-photo-tools', '.cw-context', '.cw-side > .catan-overview > details' ][index])).join(',');
    setDockKeys(current => current === present ? current : present);
    const openKey = ['scan', 'context', 'players'].find((_, index) => root.querySelector<HTMLDetailsElement>([ '.cw-mobile-photo-tools', '.cw-context', '.cw-side > .catan-overview > details' ][index])?.open) ?? null;
    setDockOpen(current => current === openKey ? current : openKey);
  });
  const editorSave = useRef<SaveDraft>(null), contextSave = useRef<SaveDraft>(null), assetSave = useRef<SaveDraft>(null), essentialsSave=useRef<SaveDraft>(null), preservationSave=useRef<SaveDraft>(null);
  const currentScreen = useRef({ sessionId: session.id, ownerId, captureEpoch:session.captureEpoch });
  currentScreen.current = { sessionId: session.id, ownerId, captureEpoch:session.captureEpoch };
  const snapshot = latestSnapshot(session,ownerId??'public');
  const visibleIntentId=visibleJob?.saveIntentId??snapshot?.saveIntentId;
  const visibleIntent=session.saveIntents?.find(i=>i.id===visibleIntentId&&i.scopeKey===(ownerId??'public')&&i.captureEpoch===session.captureEpoch)??restoredReadingIntent(session,ownerId??'public');
  const {workspace,waitForSavedReading}=useSavedReadingReveal(visibleIntent,session.assertions,{screenKey:`${session.id}:${ownerId??'public'}:${session.stage==='restore'?'restore':'record'}:${session.captureEpoch}`,scopeKey:ownerId??'public',enabled:generic&&drawing&&!privateLocked});
  // 간단 화면 고치기(2026-12-17): 화면은 바로 바꾸고 저장은 뒤에서 하나씩 한다(마지막 상태만 이어서). 판을 잠그지 않는다.
  // 저장 묶음이 끝나면 마지막 응답을 앱에 넘긴다(fixSync 동안의 busy는 판을 잠그지 않는다). 실패하면 서버가 받은 값으로 되돌린다.
  const [localFixes,setLocalFixes]=useState<SimpleFixes|null>(null),[fixSync,setFixSync]=useState(false);
  const fixEnv=useRef({mutate,onToast});fixEnv.current={mutate,onToast};
  const fixQueue=useRef<FixSaveQueue<SimpleFixes>|null>(null);
  fixQueue.current??=createFixSaveQueue<SimpleFixes,SessionView>({confirmed:readFixes(session),save:next=>api.update(session.id,fixesUpdate(next)),
    onChange:local=>{if(alive.current)setLocalFixes(local);},
    onSettled:async({saved,failed})=>{
      if(failed&&alive.current)fixEnv.current.onToast(FIX_SAVE_FAILED);
      if(!saved||!alive.current)return;
      setFixSync(true);try{await fixEnv.current.mutate(async()=>saved);}catch{/* 앱이 오류를 보인다 */}finally{if(alive.current)setFixSync(false);}
    }});
  const fixNote=session.notes?.[FIX_NOTE_KEY];
  useEffect(()=>{const queue=fixQueue.current!;if(!queue.busy())queue.reset(readFixes(session));},[fixNote]);
  const flushFixes=()=>fixQueue.current!.flush();
  /** 고친 내용 저장이 실패했으면 멈춘다(2026-12-18: 되돌린 값으로 이어서 저장·뒤로 가기가 진행되던 것). 실패 토스트는 저장 줄이 이미 띄웠다. */
  async function requireFixesSaved(){if(!await flushFixes())throw new Error(FIX_SAVE_FAILED);}
  const locked = busy&&!fixSync || working || uploading || !!gallery&&gallery.phase!=='failed';
  async function flush(options?:RummikubSaveOptions) { if (cameraRun || galleryRef.current&&galleryRef.current.phase!=='failed') throw new Error('사진 전송을 마치거나 실패한 사진을 제외한 뒤 이동해 주세요.'); await requireFixesSaved(); await editorSave.current?.(options); await essentialsSave.current?.(); await assetSave.current?.(); await contextSave.current?.(); await preservationSave.current?.(); }
  useEffect(() => { onReadyToLeave?.(()=>flush(PHOTO_INPUT_SAVE_OPTIONS)); return () => onReadyToLeave?.(null); });
  async function changeOwner(id?: string) { setWorking(true); try { await flush(PHOTO_INPUT_SAVE_OPTIONS);await setOwnerId(id); } finally { setWorking(false); } }
  function sameSaveScope(){
    const current=currentScreen.current;
    return alive.current&&current.sessionId===session.id&&current.ownerId===ownerId&&current.captureEpoch===session.captureEpoch;
  }
  async function saveBoard() {
    if(saveInFlight.current)return;saveInFlight.current=true;setWorking(true);
    const follow=waitForSavedReading();
    try{
      await flush();const reading=await prepareSavedReading();let saved:SessionView|undefined;
      await mutate(async()=>{saved=await api.commit(session.id,true,reading&&isHostedReader(reading.reader)?{reader:reading.reader,evidenceIds:reading.evidenceIds,...(reading.reader.kind==='terra-high-game-observation-v1'&&(!reading.reuseOnly||session.saveIntents?.find(i=>i.id===reading.key)?.staged)?{stages:'terra-low-high-v1' as const}:{})}:undefined,ownerId);return saved;},'저장했어요');
      if(alive.current)setSaveFeedback(event=>event+1);
      if(!sameSaveScope())return;
      follow(saved?.saveIntentId);
      if(!reading||reading.reuseOnly)return;
      const intent=saved?.saveIntentId,key=intent??reading.key;
      if(saveReadClaims.current.has(key))return;
      saveReadClaims.current.add(key);saveReadClaims.current.add(reading.key);const run=newCaptureRun(ownerId,'capture',true,true);
      if(intent)run.batch.context.id=intent;
      await analyzeBatch({reader:reading.reader,readingMode:readerMode,captureTarget:run.captureTarget,context:run.batch.context,evidenceIds:reading.evidenceIds},true,intent);
    }finally{saveInFlight.current=false;setWorking(false);}
  }
  /** 이어서 저장(사용자 결정 2026-12-16): 같은 보드에서 새 촬영 단계를 연다. 지난 단계의 판독·사진·저장본은 그대로 남는다. 지금 단계에 더한 부품에는 단계를 적어 새 목록에 섞이지 않게 한다. */
  async function continueBoard() { setWorking(true); try { await flush(); const f=fixQueue.current!.confirmed(); if(f.added.some(a=>!a.epoch)) await mutate(()=>api.update(session.id,fixesUpdate(stampAdded(f,session.captureEpoch)))); await mutate(() => api.nextTurn(session.id), '이어서 찍을 수 있어요'); } finally { setWorking(false); } }
  async function startTurn(playerId: string) { setWorking(true); try { await flush(); await mutate(() => api.nextTurn(session.id, playerId), '새 차례를 시작했어요'); } finally { setWorking(false); } }
  const regionReadInFlight=useRef(false);
  const mayRereadRegion=drawing&&!readonlyPublic&&!privateLocked&&!locked&&hostedMode&&hostedAvailable&&!(visibleJob&&activeAnalysisJob(visibleJob));
  async function rereadRegion(source:Evidence,input:PhotoInput){
    if(!mayRereadRegion||regionReadInFlight.current)return;
    const reader=resolveReader(readerMode,false,false);if(!isHostedReader(reader))throw Error('선택한 판독기를 준비한 뒤 다시 시도해 주세요.');
    regionReadInFlight.current=true;setWorking(true);
    const current=()=>alive.current&&currentScreen.current.sessionId===session.id&&currentScreen.current.ownerId===ownerId&&currentScreen.current.captureEpoch===session.captureEpoch;
    try{const response=await rereadPhotoRegion({sessionId:session.id,epoch:session.captureEpoch,ownerId,source,input,reader,requestId:newClientId(),current,flush,mutate});
      if(current()){setServerJob(response.job);jobPolling.current?.accept(response.job);}
    }finally{regionReadInFlight.current=false;if(current())setWorking(false);}
  }
  // Built from the definition table itself (not hook state) so a photo added the moment the board opens still starts its read.
  function resolveReader(mode:ReaderMode,useFrame:boolean,fullPhoto=true):PhotoReaderSelection|undefined{
    if(!drawing||mode==='existing')return undefined;
    const def=photoDefinitionFor(view.pack);if(!def)return undefined;
    const {area,supported,readingTarget}=selectPhotoReadingArea(view.pack,def,{ownerId,areaId:localCaptureAreaId,publicScene:isHostedMode(mode)});
    if(!area||!supported)return undefined;
    const framed=mode==='local'&&useFrame&&canUseCatanFrame&&currentFrame?{frame:currentFrame}:{};
    // Claude는 모든 게임을 똑같이 상자 전용으로 읽는다: 판 규칙·칸 주소·상태 틀을 보내지 않는다(19회차 사용자 결정).
    if(mode==='claude')return {...(readingTarget?{readingTarget}:{}),readMode:'boxes',kind:'claude-game-observation-v1',definitionSHA:def.definitionSHA,areaId:area.id};
    return isHostedMode(mode)?{...sceneReadingSelection(sceneReading,sceneProtocol),...(templateCapableMode(mode)?stateTemplateReadingSelection(selectedTemplateMode(selectedTemplateReading,registeredStructuresAvailable,fullPhoto,registration?.defaultEnabled)):{}),...(readingTarget?{readingTarget}:{}),kind:mode==='terra'?'terra-high-game-observation-v1':mode==='luna'?'luna-game-observation-v1':'gemini-game-observation-v1',definitionSHA:def.definitionSHA,areaId:area.id,...framed}:{kind:'local-observation-v1',definitionSHA:def.definitionSHA,areaId:area.id,inputMode:localTask?localInputMode:'original',...(localTask?{task:localTask}:{}),...framed};
  }
  const resolveReaderRef=useRef(resolveReader);resolveReaderRef.current=resolveReader;
  function newCaptureRun(capturedOwner: string | undefined, purpose: 'capture' | 'restore' = 'capture', useFrame=false,explicitRead=false,fullPhoto=true): RunningCapture {
    setLastScan(null);
    const profile=captureProfile(view.pack),area=captureAreas(view.pack,capturedOwner).find(a=>a.id===(scoped?localCaptureAreaId:captureAreaId));
    const mayRead=drawing&&explicitRead,mode=drawing?readerMode:'existing',reader=resolveReader(mode,useFrame,fullPhoto&&!detailTarget.current);
    return {reader,readingMode:mode, guidance:profile&&!photoMapGame?`${view.pack.title} · ${area?.name??'전체'}: ${captureGuideText(view.pack,area)}`:undefined,...(profile&&area?{captureTarget:{version:1 as const,gameId:profile.gameId,sourceSHA:profile.sourceSHA,areaId:area.id}}:{}),batch: createScanBatch({ id: globalThis.crypto?.randomUUID?.() || `scan-${Date.now()}-${Math.random().toString(36).slice(2)}`, sessionId: session.id, captureEpoch: session.captureEpoch, ownerId: capturedOwner, purpose, instruction: '', aiEnabled: mayRead&&(hostedMode?hostedAvailable:scoped?localEnabled&&(!localTask||localInputMode!=='catan-atlas'||useFrame):!!status?.configured&&canRecognizePhotos(view.pack,capturedOwner)) }) };
  }
  function openCamera(options?: { ownerId?: string; purpose?: 'capture' | 'restore' }) {
    setCameraRun(newCaptureRun(options ? options.ownerId : ownerId, options?.purpose));
  }
  async function saveRunPhoto(run: RunningCapture, input: PhotoInput): Promise<Evidence|ScanUploadReady> {
    const context = run.batch.context;
    if (run.batch.finished || run.batch.evidenceIds.length >= SCAN_LIMIT) throw new Error(`마쳤거나 ${SCAN_LIMIT}장을 확보한 스캔입니다. 새 스캔을 시작해 주세요.`);
    if(isHostedMode(run.readingMode as ReaderMode)){
      run.photoIds??=new Map();let clientPhotoId=run.photoIds.get(input);if(!clientPhotoId){clientPhotoId='photo-'+run.photoIds.size;run.photoIds.set(input,clientPhotoId);}
      const ready=run.staged?.get(clientPhotoId);if(ready)return ready;
      const stage=await api.stageScanPhoto(context.sessionId,context.id,clientPhotoId,{...input,captureTarget:run.captureTarget,scope:context.ownerId?'player':'public',ownerId:context.ownerId,expectedCaptureEpoch:context.captureEpoch},run.tickets?.get(clientPhotoId));
      (run.staged??=new Map()).set(clientPhotoId,stage);return stage;
    }
    let saved: Evidence | undefined;
    await mutate(async () => {
      const response = await api.evidence(context.sessionId, { ...input, captureTarget:run.captureTarget,scope: context.ownerId ? 'player' : 'public', ownerId: context.ownerId, expectedCaptureEpoch: context.captureEpoch });
      const evidence = response.session.evidence.find(item => item.id === response.createdEvidenceId);
      if (!evidence) throw new Error('사진 원본 저장 식별자를 확인하지 못했습니다. 원본은 유지되며 자동 분석에 추가하지 않았어요.');
      run.batch = addSavedScanEvidence(run.batch, evidence);
      saved = evidence;
      return response;
    });
    return saved!;
  }
  async function analyzeBatch(batch: Pick<BatchReadout, 'context' | 'evidenceIds' | 'captureTarget' | 'reader' | 'readingMode'>,sameStaticState=false,saveIntentId?:string) {
    const {context,evidenceIds,captureTarget,readingMode}=batch;let {reader}=batch;if(!drawing)return;if(!evidenceIds.length||analysisInFlight.current.has(context.id))return;
    if(evidenceIds.length>1&&!sameStaticState&&readingMode==='existing'){setPendingRead(batch);return;}
    if(readingMode!=='existing'&&!reader){await loadPhotoDefinitions(view.pack).catch(()=>undefined);reader=resolveReaderRef.current(readingMode as ReaderMode,false);}
    if(readingMode!=='existing'&&!reader)throw new Error('이 저장본의 촬영 정의가 맞지 않아 선택한 판독을 시작하지 않았어요. 원본은 보관돼요.');
    setPendingRead(null);analysisInFlight.current.add(context.id);setLastScan(null);
    try{const response=await api.startAnalysisJob(context.sessionId,{requestId:context.id,...(saveIntentId?{saveIntentId}:{}),evidenceIds:[...evidenceIds],expectedCaptureEpoch:context.captureEpoch,purpose:context.purpose,instruction:context.instruction,captureTarget,reader,sameStaticState:readingMode!=='existing'||sameStaticState,scope:context.ownerId?'owner':'public',ownerId:context.ownerId});if(alive.current&&currentScreen.current.sessionId===context.sessionId&&currentScreen.current.ownerId===context.ownerId&&currentScreen.current.captureEpoch===context.captureEpoch&&response.job.captureEpoch===context.captureEpoch){setServerJob(response.job);jobPolling.current?.accept(response.job);}}
    catch(reason){if(alive.current&&currentScreen.current.sessionId===context.sessionId&&currentScreen.current.ownerId===context.ownerId&&currentScreen.current.captureEpoch===context.captureEpoch)setLastScan({context,captureTarget,reader,readingMode,evidenceIds:[...evidenceIds],state:'failed',error:reason instanceof Error?reason.message:'사진 읽기를 시작하지 못했어요.'});throw reason;}
    finally{analysisInFlight.current.delete(context.id);}
  }
  // Save is the single automatic reading trigger. Durable uploads themselves never start a provider job.
  async function prepareSavedReading(){
    if(!editable||privateLocked||!drawing||!readingPhotos.length)return;
    const discovered=await discoveredJobs.current;
    if(!discovered){onToast('사진은 저장해요. 작업 상태를 확인한 뒤 저장하면 판독을 이어갈 수 있어요.');return;}
    if(!sameSaveScope())return;
    await loadPhotoDefinitions(view.pack).catch(()=>undefined);
    if(!sameSaveScope())return;
    let reader=resolveReader(readerMode,true,false);
    const job=latestAnalysisJob.current??discovered.job,currentJob=job?.sessionId===session.id&&job.ownerId===ownerId&&job.captureEpoch===session.captureEpoch?job:null;
    if(currentJob&&activeAnalysisJob(currentJob)){
      const intent=session.saveIntents?.find(i=>i.id===currentJob.saveIntentId),saved=latestSnapshot(session,ownerId??'public');
      const sameIds=(a:readonly string[],b:readonly string[])=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
      const savedPhotos=saved?.evidence.filter(e=>e.kind==='photo'&&e.captureEpoch===session.captureEpoch&&e.ownerId===ownerId&&e.scope===(ownerId?'player':'public')).map(e=>e.id)??[];
      const sameTarget=!!intent&&isHostedReader(reader)&&reader.kind===intent.reader.kind&&reader.definitionSHA===intent.definitionSHA&&JSON.stringify(reader.readingTarget??null)===JSON.stringify(intent.reader.readingTarget??null)&&(reader.readingTarget?.mode==='public-scene'||reader.areaId===intent.reader.areaId)&&JSON.stringify(reader.frame??null)===JSON.stringify(intent.reader.frame??null);
      if(intent&&sameTarget&&intent.scopeKey===(ownerId??'public')&&intent.captureEpoch===session.captureEpoch&&intent.packVersion===view.pack.version&&intent.sourceSHA===view.pack.runtime?.source.sha256&&saved?.saveIntentId===intent.id&&sameIds(currentJob.evidenceIds,intent.evidenceIds)&&sameIds(readingPhotos.map(p=>p.id),savedPhotos)&&intent.evidenceIds.every(id=>readingPhotos.some(p=>p.id===id)))return {reader:intent.reader,evidenceIds:[...intent.evidenceIds],key:intent.id,reuseOnly:true};
      return;
    }
    let readerReady=localEnabled;
    if(isHostedReader(reader)){
      // The Save click can precede React's capability/definition render.
      const kind=reader.kind;
      const lookup=readerLookup.current;
      const capabilities=lookup?.sessionId===session.id?await capabilitiesForSave(lookup.result):null;
      if(!sameSaveScope())return;
      readerReady=!!capabilities?.readers.some(option=>option.kind===kind&&option.available);
    }
    if(scoped&&!readerReady||!scoped&&!status?.configured){onToast('사진은 저장해요. 판독기가 준비되지 않아 판독은 시작하지 않아요.');return;}
    if(readerMode!=='existing'&&!reader)return;
    const receipts=session.assertions.filter(a=>a.ownerId===ownerId).flatMap(a=>a.observationReceipts??[]).filter(r=>r.request.scope.ownerId===(ownerId??null)&&r.request.scope.captureEpoch===session.captureEpoch&&(!reader||(r.request.definitionSHA===reader.definitionSHA&&JSON.stringify(r.request.readingTarget??null)===JSON.stringify(isHostedReader(reader)?reader.readingTarget??null:null)&&r.request.areaId===reader.areaId)));
    const ids=readingPhotos.filter(p=>!currentJob?.evidenceIds?.includes(p.id)&&!receipts.some(r=>r.request.images.some(image=>image.evidenceId===p.id))).slice(-SCAN_LIMIT).map(p=>p.id);
    if(!ids.length)return;
    // Keep an explicitly chosen supplementary target across upload→Save, only for its exact source batch.
    const targets=ids.map(id=>savedPhotoTargets.current.get(id));
    if(isHostedReader(reader)&&targets.every(t=>t&&t.sessionId===session.id&&t.epoch===session.captureEpoch&&t.ownerId===ownerId&&isHostedReader(t.reader)&&t.reader.kind===reader!.kind&&t.reader.definitionSHA===reader!.definitionSHA&&t.reader.areaId===reader!.areaId)){
      const selections=targets.map(t=>isHostedReader(t!.reader)?t!.reader.target:undefined);
      if(selections[0]&&selections.every(t=>JSON.stringify(t)===JSON.stringify(selections[0])))reader={...reader,target:selections[0]};
    }
    // Apply the measured default only after the exact batch and any supplementary target are known.
    if(selectedTemplateReading===undefined && stateTemplateReading && templateCapableMode(readerMode) && isHostedReader(reader)
      && reader.readingTarget?.mode==='public-scene' && !reader.target
      && readingPhotos.every(photo=>!ids.includes(photo.id)||!photo.sourceEvidenceId)){
      reader={...reader,...stateTemplateReadingSelection(stateTemplateReading)};
    }
    const key=JSON.stringify([session.id,ownerId??null,session.captureEpoch,reader??readerMode,[...ids].sort()]);
    if(saveReadClaims.current.has(key))return;
    return {reader,evidenceIds:ids,key,reuseOnly:false};
  }
  async function readStoredPhotos() {
    setWorking(true);
    try {
      if(scoped&&!localEnabled)throw new Error('선택한 판독기·촬영 부분·현재 사진을 확인해 주세요. 원본은 보관돼요.');
      await flush(PHOTO_INPUT_SAVE_OPTIONS);
      const photos=readingPhotos.slice(-SCAN_LIMIT);
      const run = newCaptureRun(ownerId,'capture',true,true,photos.every(photo=>!photo.sourceEvidenceId));
      const ids=photos.map(photo=>photo.id);
      await analyzeBatch({reader:run.reader,readingMode:run.readingMode,captureTarget:run.captureTarget,context:run.batch.context,evidenceIds:ids});
    } finally { setWorking(false); }
  }
  /** save=false: 사진만 등록한다. 사진 맵 게임은 저장을 눌렀을 때만(save) 자동 저장·판독을 시작한다(유료 판독은 사용자가 누를 때만). */
  async function finishCaptureRun(run: RunningCapture, save=true) {
    if (run.batch.analysisClaimed) return;
    if(isHostedMode(run.readingMode as ReaderMode)&&run.staged?.size){
      await mutate(async()=>{const ids=[...(run.photoIds?.values()??[])].filter(id=>run.staged!.has(id)),response=await api.registerScanPhotos(run.batch.context.sessionId,run.batch.context.id,ids,run.batch.context.captureEpoch);
        for(const clientId of ids){const e=response.session.evidence.find(e=>e.id===run.staged!.get(clientId)!.evidenceId);if(e&&!run.batch.evidenceIds.includes(e.id))run.batch=addSavedScanEvidence(run.batch,e);}return response;});
    }
    if(isHostedReader(run.reader)&&run.reader.target)for(const id of run.batch.evidenceIds)savedPhotoTargets.current.set(id,{sessionId:run.batch.context.sessionId,epoch:run.batch.context.captureEpoch,ownerId:run.batch.context.ownerId,reader:run.reader});
    const finished = finishScanBatch(run.batch);
    run.batch = finished.batch;
    setCameraRun(current => current === run ? null : current);
    if (!run.batch.evidenceIds.length) return;
    if (photoMapGame && save) setAutoSave(true);
    if (finished.evidenceIds.length) await analyzeBatch({ reader:run.reader,readingMode:run.readingMode,captureTarget:run.captureTarget,context: run.batch.context, evidenceIds:finished.evidenceIds });
    else setLastScan(null);
  };

  async function prepareFrame(){
    const source=readingPhotos.at(-1);if(!canUseCatanFrame||!source||!definition)return;
    const response=await fetch(source.url,{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw new Error('기준점을 지정할 원본을 열지 못했어요.');
    setFramePhoto({photo:source,sha:await sha256Hex(await response.arrayBuffer())});
  }
  function showGallery(transfer: GalleryTransfer) { if (alive.current) setGallery({ ...transfer }); }
  async function sendGalleryFiles(transfer: GalleryTransfer, files: File[]) {
    transfer.phase = 'reading'; transfer.unread = []; showGallery(transfer);
    const prepared:PhotoInput[]=[];
    for (const file of files) {
      if (!alive.current) return;
      try {
        const estimatedBytes = Math.ceil(file.size * 8 / 3) + 256;
        if (estimatedBytes + transfer.uploads.snapshot().retainedBytes > SCAN_QUEUE_MAX_BYTES) await transfer.uploads.drain();
        if (estimatedBytes + transfer.uploads.snapshot().retainedBytes > SCAN_QUEUE_MAX_BYTES) throw new Error('사진 전송 대기 공간 부족');
        const start = performance.now();
        const input = await readPhoto(file);
        recordScanTiming({ stage: 'gallery-read', ms: performance.now() - start, photos: 1, bytes: file.size });
        if(isHostedMode(transfer.run.readingMode as ReaderMode)){if(prepared.reduce((n,i)=>n+i.dataUrl.length*2,0)+input.dataUrl.length*2>SCAN_QUEUE_MAX_BYTES)throw Error('사진 전송 대기 공간 부족');prepared.push({...input,label:file.name});}
        else transfer.uploads.enqueue({ ...input, label: file.name }, input.dataUrl.length * 2);
      } catch { transfer.unread.push(file); }
    }
    if(prepared.length){const run=transfer.run,context=run.batch.context;run.photoIds??=new Map();
      for(const input of prepared)if(!run.photoIds.has(input))run.photoIds.set(input,'photo-'+run.photoIds.size);
      const tickets=await api.scanUploadTickets(context.sessionId,context.id,context.captureEpoch,prepared.map(input=>{const {dataUrl,...meta}=input;return {clientPhotoId:run.photoIds!.get(input),...meta,contentType:dataUrl.match(/^data:([^;,]+)/)?.[1],captureTarget:run.captureTarget,scope:context.ownerId?'player':'public',ownerId:context.ownerId,expectedCaptureEpoch:context.captureEpoch};}));
      run.tickets??=new Map();for(const ticket of tickets.items)run.tickets.set(ticket.clientPhotoId,ticket);
      for(const input of prepared)transfer.uploads.enqueue(input,input.dataUrl.length*2);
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
      transfer.phase = 'failed'; showGallery(transfer);if(isHostedMode(transfer.run.readingMode as ReaderMode)&&transfer.run.staged?.size&&!transfer.run.batch.finished)await finishCaptureRun(transfer.run,false);return;
    }
    try{await finishCaptureRun(transfer.run,false);galleryRef.current=null;setGallery(null);}catch{transfer.phase='failed';showGallery(transfer);}
  }
  async function retryGallery(transfer: GalleryTransfer) {
    if(transfer.run.batch.context.ownerId!==ownerId||transfer.run.batch.context.sessionId!==session.id)throw Error('이 사진의 촬영 영역에서 다시 시도하세요.');
    if(transfer.run.batch.finished)transfer.run=newCaptureRun(ownerId,transfer.run.batch.context.purpose);
    setUploading(true); transfer.uploads.retryFailed();
    await sendGalleryFiles(transfer, [...transfer.unread]);
  }
  async function omitGalleryFailures(transfer: GalleryTransfer) {
    transfer.uploads.discardFailed(); transfer.unread = []; await finishGallery(transfer);
  }

  async function addGalleryFiles(files:File[]) {
    if(!files.length||!editable||locked||cameraRun||galleryRef.current)return;
    setUploading(true); const run = newCaptureRun(ownerId);
    if(detailTarget.current&&isHostedReader(run.reader))run.reader={...run.reader,target:detailTarget.current};detailTarget.current=null;
    try {
      await flush(PHOTO_INPUT_SAVE_OPTIONS);
      const transfer = { run, unread: [], snapshot: { entries: [], active: false, retainedBytes: 0 }, phase: 'reading' } as unknown as GalleryTransfer;
      transfer.uploads = createScanUploadQueue(input => saveRunPhoto(transfer.run, input), snapshot => { transfer.snapshot = snapshot; showGallery(transfer); },undefined,isHostedMode(run.readingMode as ReaderMode)?6:1);
      galleryRef.current = transfer; showGallery(transfer);
      if (files.length > SCAN_LIMIT) onToast(`처음 ${SCAN_LIMIT}장을 추가해요`);
      await sendGalleryFiles(transfer, files.slice(0, SCAN_LIMIT));
    } catch (reason) { setUploading(false); onToast(reason instanceof Error ? reason.message : '사진을 추가하지 못했어요.'); }
  }

  const captureLabel = personalRummikub ? '받침대 찍기' : personalCatan ? '손패 찍기' : ownerId ? '개인 사진 찍기' : '판 찍기';
  const uploadLabel = ownerId ? '개인 사진 추가' : '사진 추가';
  const savedLabel = recordPhotos(session,ownerId).length?'사진 저장됨':snapshot?`마지막 저장 ${formatDate(snapshot.createdAt)}`:'아직 저장 전';
  const currentPlayer = confirmed(session, 'currentPlayer')?.value;
  const currentPhotos = session.evidence.filter(item => item.kind === 'photo' && item.captureEpoch === session.captureEpoch && (ownerId ? item.scope === 'player' && item.ownerId === ownerId : item.scope === 'public' && !item.ownerId));
  const scopePhotos=session.evidence.filter(item=>item.kind==='photo'&&(ownerId?item.scope==='player'&&item.ownerId===ownerId:item.scope==='public'&&!item.ownerId));
  const storedPhotos=scopePhotos.filter(item=>item.captureEpoch===scopePhotos.at(-1)?.captureEpoch);
  const readingPhotos=scoped?currentPhotos:generic?storedPhotos:currentPhotos;
  const savedFrames=session.assertions.flatMap(a=>a.observationReceipts??[]).map(r=>r.frame).filter((f):f is ConfirmedPhotoFrame=>!!f);
  const latestPhoto=readingPhotos.at(-1);
  const currentFrame=[frame,...savedFrames.reverse()].find(f=>f?.sourceEvidenceId===latestPhoto?.id&&f?.definitionSHA===definition?.definitionSHA)??null;
  const localEnabled=supportedLocalArea&&!definitionLoading&&!definitionError&&(hostedMode?hostedAvailable:localTask?numericScope&&!!numberCapability?.available&&!!numberCapability.profile&&(localInputMode!=='catan-atlas'||!!currentFrame):localAvailable);
  const hasPhotos = session.evidence.some(item => item.kind !== 'note' && (ownerId ? item.ownerId === ownerId : !item.ownerId));
  const owner = ownerId ? session.players.find(player => player.id === ownerId) : undefined;
  const editable = !privateLocked && !readonlyPublic;
  const capture = () => fire(flush(PHOTO_INPUT_SAVE_OPTIONS).then(() => openCamera()));
  const tableSave=photoMapGame&&generic&&drawing&&editable;
  const tableReading=!!visibleJob&&activeAnalysisJob(visibleJob);
  // From a private tab the button first returns to the public board, then opens the camera there.
  function startTableSave(){
    if(!tableSave||locked||cameraRun||gallery||tableReading)return;
    if(ownerId){setTableSaveRequested(true);fire(changeOwner(undefined).catch(reason=>{setTableSaveRequested(false);throw reason;}));return;}
    capture();
  }
  useEffect(()=>{if(!tableSaveRequested||ownerId||locked||cameraRun)return;setTableSaveRequested(false);capture();},[tableSaveRequested,ownerId,locked,cameraRun]);
  useEffect(()=>{if(!autoSave||!photoMapGame||cameraRun||gallery||locked)return;setAutoSave(false);fire(saveBoard());},[autoSave,photoMapGame,cameraRun,gallery,locked]);
  const failedEvidenceIds=[...(lastScan?.state==='failed'&&lastScan.context.sessionId===session.id&&lastScan.context.ownerId===ownerId&&lastScan.context.captureEpoch===session.captureEpoch?lastScan.evidenceIds:[]),...(visibleJob?.state==='failed'&&visibleJob.sessionId===session.id&&visibleJob.ownerId===ownerId&&visibleJob.captureEpoch===session.captureEpoch?visibleJob.evidenceIds:[])];
  const photoNotices=photoReadingNotices({pack:view.pack,assertions:session.assertions,evidence:recordPhotos(session,ownerId),ownerId,failedEvidenceIds});
  const readingDone=scanProgress&&visibleJob&&scanProgress.jobId===visibleJob.id?scanProgress.units.filter(u=>['completed','failed','interrupted'].includes(u.state)).length:undefined;
  const readingTotal=scanProgress&&visibleJob&&scanProgress.jobId===visibleJob.id?scanProgress.total:visibleJob?.evidenceIds?.length;
  // 사진 맵 게임: 읽기가 실패했거나 실물이 하나도 남지 않은 사진만 "못 읽음"으로 센다(빈 속성은 세지 않음).
  const unreadMapPhotos=photoMapGame&&!ownerId&&!tableReading?photoMapUnreadPhotos({assertions:session.assertions,evidence:recordPhotos(session,ownerId),ownerId,attemptedEvidenceIds:visibleJob&&!activeAnalysisJob(visibleJob)?visibleJob.evidenceIds??[]:[],failedEvidenceIds}):[];
  const unreadPhotos=unreadMapPhotos.length;
  // 못 읽은 까닭: 방금 끝난 작업의 실패한 단위에 남은 까닭 한 줄. 모르면 비운다.
  const unreadFailure=unreadPhotos>0&&visibleJob&&!activeAnalysisJob(visibleJob)?visibleJob.failureReason??commonReadFailure(visibleJob.scanBundle?.units):undefined,unreadReason=unreadFailure?READ_FAILURE_TEXT[unreadFailure]:'';
  /** 못 읽은 사진만 같은 사진으로 다시 읽는다(사용자가 누를 때만, 유료). 이미 읽은 사진은 다시 보내지 않는다. */
  async function rereadUnreadPhotos(ids:string[]=unreadMapPhotos.map(photo=>photo.id)){
    if(!ids.length||tableReading)return;
    setWorking(true);
    try{await flush(PHOTO_INPUT_SAVE_OPTIONS);const run=newCaptureRun(ownerId,'capture',true,true);await analyzeBatch({reader:run.reader,readingMode:run.readingMode,captureTarget:run.captureTarget,context:run.batch.context,evidenceIds:ids});}
    finally{setWorking(false);}
  }
  // 올렸지만 아직 저장을 누르지 않은 사진: 판독(유료)은 아래 "저장"을 눌러야 시작한다.
  const pendingMapPhotos=photoMapGame&&!ownerId&&!tableReading&&!cameraRun&&!gallery&&!autoSave&&!working?photoMapPendingPhotos({assertions:session.assertions,evidence:recordPhotos(session,ownerId),ownerId,captureEpoch:session.captureEpoch,attemptedEvidenceIds:visibleJob?.evidenceIds??[]}):[];
  const tableSaveBar=<section className="table-save" aria-label="테이블 저장">
    <button type="button" className="button primary table-save-button" disabled={locked||!!cameraRun||!!gallery||tableReading} onClick={startTableSave}><Camera size={22} aria-hidden="true"/>테이블 저장</button>
    {tableReading&&!ownerId&&<p className="table-save-status" role="status">{readingDone!==undefined&&readingTotal?`읽는 중 ${readingDone}/${readingTotal}`:'읽는 중'}</p>}
    {pendingMapPhotos.length>0&&<div className="table-save-pending"><p className="table-save-status" role="status">사진 {pendingMapPhotos.length}장 · 저장하면 읽어요</p><button type="button" className="button primary table-save-read" disabled={locked} onClick={()=>fire(saveBoard())}><Save size={20} aria-hidden="true"/>저장</button></div>}
    {unreadPhotos>0&&<div className="table-save-unread-box"><p className="table-save-status"><button type="button" className="button text small-button table-save-unread" onClick={()=>setPhoto({evidence:unreadMapPhotos[0]})}>{unreadPhotos}장 못 읽음</button></p>
      {unreadReason&&<p className="table-save-reason" role="status">{unreadReason}</p>}
      <div className="button-row"><button type="button" className="button primary table-save-reread" disabled={locked||!hostedAvailable} onClick={()=>fire(rereadUnreadPhotos())}>다시 읽기</button><button type="button" className="button secondary table-save-retake" disabled={locked} onClick={startTableSave}>다시 찍기</button></div></div>}
  </section>;
  // Phone dock: the panels under the board open from one row of chips, one at a time, instead of
  // stacking full-width disclosure rows. It drives the existing <details> elements, so their state stays theirs.
  const dockItems = [
    { key: 'scan', selector: '.cw-mobile-photo-tools', label: '스캔·사진', Icon: Camera },
    { key: 'context', selector: '.cw-context', label: ownerId ? '내 메모' : '차례·메모', Icon: NotebookPen },
    { key: 'players', selector: '.cw-side > .catan-overview > details', label: '플레이어', Icon: Users },
  ];
  const toggleDock = (key: string) => {
    const root = dockRoot.current?.closest('.correction-workspace'); if (!root) return;
    let opened: HTMLElement | null = null;
    for (const item of dockItems) {
      const panel = root.querySelector<HTMLDetailsElement>(item.selector); if (!panel) continue;
      const open = item.key === key ? !panel.open : false;
      if (panel.open !== open) panel.open = open;
      if (open) opened = panel;
    }
    setDockOpen(opened ? key : null);
    if (opened) requestAnimationFrame(() => opened?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  // Photo tools and their status lines travel together: above the board on phones, at the top of the side column on wide screens.
  const stagedSave=visibleIntent?.staged;
  const finalSources=stagedSave?.final?.sources;
  const stagedLabel=finalSources?.includes('low')
    ? finalSources.includes('high')?'최종 · 일부 사진은 빠른 판독으로 저장':'최종 · 정확 판독 실패, 빠른 판독으로 저장'
    : finalSources?.includes('high')?'최종 · 정확 판독'
    : stagedSave?.provisional&&!finalSources?'임시 · 정확 판독 중'
    : visibleJob?.photoStage==='reading'?'사진 판독 중':'';
  const photoStage=stagedLabel?(finalSources?'final':stagedSave?.provisional?'provisional':'reading'):undefined;
  const nativeBoard=<>{view.pack.id === 'rummikub' ? <RummikubWorkspace correctionTarget={gapCorrection} key={`scene:${ownerId || 'public'}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onReadyToSave={save => { editorSave.current = save; }} onEvidence={(evidence, region) => setPhoto({ evidence, region })} hasPhotos={hasPhotos} captureLabel={captureLabel} onCapture={gallery || cameraRun ? undefined : () => fire(flush(PHOTO_INPUT_SAVE_OPTIONS).then(() => openCamera()))} onOpenPublic={() => fire(changeOwner(undefined))} onReread={drawing&&(scoped?localEnabled:status?.configured) && currentPhotos.length > 0 && !(visibleJob&&activeAnalysisJob(visibleJob)) ? () => fire(readStoredPhotos()) : undefined}/>
          : !generic && <SceneWorkspace correctionTarget={gapCorrection} key={`scene:${ownerId || 'public'}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onReadyToSave={save => { editorSave.current = save; }} onReadDetail={drawing&&hostedMode&&hostedAvailable?(target)=>{detailTarget.current=target;upload.current?.click();}:undefined} onEvidence={(evidence, region) => setPhoto({ evidence, region })}/>}</>;

  const hasExistingRecord=session.assertions.some(a=>a.ownerId===ownerId);
  const originalPhotos=drawing&&hasExistingRecord?<details className="restoration-original-photos"><summary>원사진 보기</summary><PhotoRecordPanel view={view} ownerId={ownerId} onEvidence={(evidence,region)=>setPhoto({evidence,region})}/></details>:<PhotoRecordPanel view={view} ownerId={ownerId} onEvidence={(evidence,region)=>setPhoto({evidence,region})}/>;
  const firstCapture=!photoMapGame&&generic&&drawing&&editable&&!hasPhotos&&!gallery&&!cameraRun&&!session.assertions.some(a=>a.status==='accepted'&&a.ownerId===ownerId&&(componentRecord(a)?.pieces.length??0)>0);
  const photoActions=<div className="cw-photo-actions"><button className="button secondary small-button" aria-label={captureLabel} disabled={locked} onClick={capture}><Camera size={18}/><span>{view.pack.id === 'rummikub' ? personalRummikub ? '받침대' : '판 찍기' : captureLabel}</span></button><button className="button secondary small-button" aria-label={uploadLabel} disabled={locked} onClick={() => upload.current?.click()}><ImagePlus size={18}/><span>{view.pack.id === 'rummikub' ? '사진' : uploadLabel}</span></button></div>;
  const photoTools = editable ? <>
        <div className="cw-photo-bar" role="group" aria-label="사진 찍기와 읽기">{photoActions}
        {!photoMapGame&&<PhotoCaptureGuide pack={view.pack} ownerId={ownerId} areaId={scoped?hostedMode&&!ownerId&&!localCaptureAreaId?'':localArea?.id??localCaptureAreaId:captureAreaId} onChange={scoped?id=>{setLocalCaptureAreaId(id);setLocalTask(undefined);setLocalInputMode('original');}:setCaptureAreaId} disabled={locked||!!cameraRun}/>}
        {drawing&&<LightweightReaderControls registeredStructuresAvailable={registeredStructuresAvailable} stateTemplateReading={stateTemplateReading} onStateTemplateReading={setStateTemplateReading} sceneReading={sceneReading} onSceneReading={setSceneReading} sceneProtocol={sceneProtocol} onSceneProtocol={setSceneProtocol} terraAvailable={terraAvailable} terraReason={terra?.reason} claudeAvailable={claudeAvailable} claudeReason={claude&&'reason' in claude?claude.reason:undefined} lunaAvailable={lunaAvailable} lunaReason={luna?.reason} mode={readerMode} geminiAvailable={geminiAvailable} geminiReason={gemini&&'reason' in gemini?gemini.reason:undefined} geminiModel={gemini?.identity&&'model' in gemini.identity?gemini.identity.model:undefined} onMode={mode=>{setReaderMode(mode);setLocalTask(undefined);setLocalInputMode('original');}} numericScope={numericScope} task={localTask} onTask={task=>{setLocalTask(task);setLocalInputMode('original');}} numberCapability={numberCapability} inputMode={localInputMode} onInputMode={setLocalInputMode} available={localAvailable} availabilityMessage={readers?'로컬 판독기가 준비되지 않았어요. 기존 AI 설정은 바꾸지 않았어요.':'로컬 판독기에 연결할 수 없어요.'} busy={locked||!!visibleJob&&activeAnalysisJob(visibleJob)} hasDefinition={!!definition} definitionLoading={definitionLoading} definitionError={definitionError} showReadButton={view.pack.id!=='rummikub'} supportedArea={supportedLocalArea} hasPhotos={readingPhotos.length>0} onRead={()=>fire(readStoredPhotos())} onFrame={canUseCatanFrame?()=>fire(prepareFrame()):undefined} frameConfirmed={!!currentFrame} existingAvailable={!!status?.configured&&canRecognizePhotos(view.pack,ownerId)}/>}</div>
        {drawing&&scopedPending&&<section className="panel" aria-label="사진 상태 확인"><p>이 {scopedPending.evidenceIds.length}장은 같은 멈춘 판을 찍은 사진인가요?</p><div className="button-row"><button className="button primary" disabled={locked} onClick={()=>fire(analyzeBatch(scopedPending,true))}>네, 함께 읽기</button><button className="button secondary" disabled={locked} onClick={()=>fire(analyzeBatch({...scopedPending,context:{...scopedPending.context,id:newClientId()},evidenceIds:scopedPending.evidenceIds.slice(-1)}))}>마지막 한 장만 읽기</button><button className="button text" onClick={()=>setPendingRead(null)}>지금은 사진만 보관</button></div></section>}
        {visibleJob&&<p className="scan-readout" role="status">{jobConnectionLost&&activeAnalysisJob(visibleJob)?jobAutoPaused?'자동 상태 확인을 멈췄어요. 서버 작업은 계속될 수 있어요.':'상태를 확인하지 못했어요. 서버 작업은 계속될 수 있어요.':numericJobMessage(visibleJob)||analysisJobMessage(visibleJob)}{jobConnectionLost&&<button className="button text small-button" onClick={()=>jobPolling.current?.refresh()}>상태 다시 확인</button>}</p>}
        {jobConnectionLost&&!visibleJob&&<p className="scan-readout" role="status">작업 상태를 확인하지 못했어요.<button className="button text small-button" onClick={()=>jobPolling.current?.refresh()}>상태 다시 확인</button></p>}
        {gallery&&gallery.run.batch.context.ownerId===ownerId && <div className="scan-readout" role="status"><span>{gallery.phase === 'reading' ? '사진을 준비하고 있어요…' : `사진 전송 ${gallery.snapshot.entries.filter(e => e.state === 'saved').length}/${gallery.snapshot.entries.length + gallery.unread.length}${gallery.phase === 'failed' ? ' · 보내지 못한 사진이 남아 있어요.' : ' · 보내는 중…'}`}</span>{gallery.phase === 'failed' && <><button className="button text small-button" disabled={busy || uploading} onClick={() => void retryGallery(galleryRef.current!)}>전송 다시 시도</button><button className="button text small-button" disabled={busy || uploading} onClick={() => void omitGalleryFailures(galleryRef.current!)}>실패한 사진 빼고 마치기</button></>}</div>}
        {drawing&&lastScan && lastScan.context.ownerId === ownerId && (view.pack.id !== 'rummikub' || rummikubReadoutMessage(lastScan.state, lastScan.candidateCount)) && <p role="status" className={`scan-readout ${lastScan.state}`}>{view.pack.id === 'rummikub' ? rummikubReadoutMessage(lastScan.state, lastScan.candidateCount) : lastScan.state === 'analyzing' ? '사진을 읽고 있어요…' : lastScan.state === 'failed' ? (lastScan.error||'사진 읽기에 실패했어요. 원본은 남아 있어요.') : lastScan.state === 'manual' ? (lastScan.readingMode!=='existing'?((lastScan.readingMode==='gemini'||lastScan.readingMode==='luna')?'선택한 판독기를 사용할 수 없어 사진만 보관했어요.':lastScan.reader&&'task' in lastScan.reader&&lastScan.reader.task&&lastScan.reader.inputMode==='catan-atlas'?'사진을 보관했어요. 새 원본의 기준점을 확인한 뒤 숫자만 읽기를 눌러 주세요.':'로컬 판독기를 사용할 수 없어 사진만 보관했어요.'):!canRecognizePhotos(view.pack,ownerId) ? '이 영역은 사진 판독 미지원으로 원본만 보관했어요.' : 'AI가 연결되지 않아 사진만 보관했어요.') : generic ? lastScan.candidateCount ? view.session.assertions.some(a=>a.status==='candidate'&&a.ownerId===ownerId&&a.evidenceIds.some(id=>lastScan.evidenceIds.includes(id))) ? '사진 후보를 확인하고 적용해 주세요.' : '사진에서 읽은 내용을 바로 적용했어요. 필요한 부분만 고쳐 주세요.' : '확인할 수 있는 후보가 없어요. 원본은 보관했어요.' : personalCatan ? '카드 목록과 보유 수량을 확인해 주세요.' : '그림을 확인하고 다른 곳만 고쳐 주세요.'}{lastScan.state === 'failed' && <button className="button text small-button" disabled={locked} onClick={() => fire(analyzeBatch({...lastScan,context:{...lastScan.context,id:newClientId()}}))}>다시 읽기</button>}</p>}
  </> : null;
  const organizationExtras=<>{photoMapGame&&drawing&&hasExistingRecord&&originalPhotos}{photoTools}<section className="cw-context"><QuickContext onStartTurn={id=>fire(startTurn(id))} key={ownerId||'public'} view={view} ownerId={ownerId} busy={busy||working} mutate={mutate} onReadyToSave={save=>{contextSave.current=save;}}/></section>{TEST_ONLY_CLIPBOARD_PHOTO_PASTE&&editable&&<details className="restoration-test-tools"><summary>개발용 사진 붙여넣기</summary><ClipboardPhotoPaste enabled={TEST_ONLY_CLIPBOARD_PHOTO_PASTE} disabled={locked||!!cameraRun||!!gallery} onFiles={addGalleryFiles}/></details>}</>;
  const boardScopeKey = ownerId ?? 'public';
  const boardQuestions = privateLocked ? [] : questionsForSession(session,boardScopeKey);
  const boardPartition = boardQuestions.length ? restorationScenesForView(session,view.pack).find(p => p.scopeKey === boardScopeKey) : undefined;
  async function answerPhotoBoard(question:BoardQuestion, answer:BoardAnswerInput) {
    await flush();
    if (!sameSaveScope()) throw new Error('화면이 바뀌었어요. 현재 판에서 다시 확인해 주세요.');
    await mutate(async () => {
      const latest = await api.session(session.id);
      if (!sameSaveScope()) throw new Error('화면이 바뀌었어요. 현재 판에서 다시 확인해 주세요.');
      if (!questionsForSession(latest.session,boardScopeKey).some(q => q.key === question.key)) throw new Error('원사진이나 판 기준이 바뀌었어요. 다시 확인해 주세요.');
      const partition = restorationScenesForView(latest.session,latest.pack).find(p => p.scopeKey === boardScopeKey);
      if (!partition) throw new Error('현재 판을 다시 열어 주세요.');
      return editVisibleBoard(latest.session,{answers:[],sceneCommands:[{
        kind:'answer-photo-board',commandId:newClientId(),scopeKey:boardScopeKey,
        expectedSceneRevision:partition.semanticRevision,questionKey:question.key,answer,
      }]});
    },answer.action === 'register' ? '판 모서리를 저장했어요' : answer.action === 'skip' ? '모서리 확인을 건너뛰었어요' : '정합을 지웠어요',{localError:true});
  }
  const firstUnansweredBoardQuestion = boardQuestions.find(question => recordPhotos(session,ownerId).some(photo => photo.id === question.evidenceId) && !boardPartition?.photoBoardDecisions?.some(decision => decision.questionKey === question.key))?.key;
  const photoBoardQuestions = boardQuestions.map(question => {
    const photo = recordPhotos(session,ownerId).find(e => e.id === question.evidenceId);
    const decision = boardPartition?.photoBoardDecisions?.find(d => d.questionKey === question.key);
    if (!photo || readonlyPublic && !decision) return null;
    return <PhotoBoardRegistration key={`${session.id}:${boardScopeKey}:${question.key}`} question={question} decision={decision} photo={photo} pack={view.pack} assertions={liveRecordingAssertions(session,view.pack)} scopeKey={boardScopeKey} disabled={locked || privateLocked || readonlyPublic || !!visibleJob && activeAnalysisJob(visibleJob)} autoOpen={question.key===firstUnansweredBoardQuestion} onAnswer={answerPhotoBoard}/>;
  });
  const genericBoard=<>{view.pack.id !== 'rummikub' ? <GameEssentials correctionTarget={gapCorrection} onContext={()=>{setContextOpen(true);requestAnimationFrame(()=>{const target=ownerTabs.current?.closest('.correction-workspace')?.querySelector('.cw-context');for(let p=target?.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')(p as HTMLDetailsElement).open=true;target?.scrollIntoView({block:'nearest',behavior:'smooth'});});}} key={`essentials:${ownerId??'public'}`} organization={organizeRecordTools?organizationExtras:undefined} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onReadyToSave={save=>{essentialsSave.current=save;}} onEvidence={(evidence,region)=>setPhoto({evidence,region})} onReadDetail={drawing&&hostedMode&&hostedAvailable?(target)=>{detailTarget.current=target;upload.current?.click();}:undefined}/> : drawing&&<PhysicalPreservation key={`preservation:${ownerId??'public'}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} beforeRestore={flush} onReadyToSave={save=>{preservationSave.current=save;}}/>}</>;
  // ── 간단 화면(출시 준비 1단계 사용자 결정 2026-12-10, 2차 개편 같은 날) ──
  // 모든 게임이 같은 화면을 쓴다. 읽는 순서: 보드 → 차례 → 플레이어 정보 → 부품 → (저장 전) 사진 추가·저장 → 맨 밑 설명.
  // 간단 화면에서 예전 전체 기록 화면으로 가는 길은 없다(2차 요청 1). 전체 화면 코드는 시험이 쓰므로 남긴다.
  // 저장한 보드에서 만든 초대 방(seats:'pick')은 방장·참가자 모두 간단 화면을 쓴다(2026-12-14). 예전 방은 예전 화면 그대로다.
  const seatRoom=!!view.roomAccess&&session.room?.seats==='pick';
  const simpleMode=layout==='simple'&&!fullScreen&&!ownerId&&(seatRoom||!readonlyPublic&&!view.roomAccess);
  if(simpleMode){
    const boardPhotos=recordPhotos(session,undefined).filter(e=>!e.sourceEvidenceId),nowPhotos=boardPhotos.filter(e=>e.captureEpoch===session.captureEpoch),attempted=visibleJob?.evidenceIds??[];
    const waiting=photoMapPendingPhotos({assertions:session.assertions,evidence:nowPhotos,captureEpoch:session.captureEpoch,attemptedEvidenceIds:attempted});
    const started=boardReadStarted(nowPhotos,waiting)||tableReading||epochHasRead(session.assertions,session.captureEpoch);
    // 아직 이 단계를 읽지 않았으면 지난 단계(가장 최근에 읽은 단계)를 보여 준다. 사진 추가·저장은 새 단계로 열려 있다.
    const prevEpoch=started?null:lastReadEpoch(session.evidence,session.assertions),shownEpoch=started?session.captureEpoch:prevEpoch;
    const unread=tableReading?[]:photoMapUnreadPhotos({assertions:session.assertions,evidence:nowPhotos,attemptedEvidenceIds:visibleJob&&!activeAnalysisJob(visibleJob)?attempted:[],failedEvidenceIds});
    const failure=unread.length>0&&visibleJob&&!activeAnalysisJob(visibleJob)?visibleJob.failureReason??commonReadFailure(visibleJob.scanBundle?.units):undefined;
    const fixes=localFixes??readFixes(session),read=simpleRead(view.pack,session.assertions,undefined,fixes,shownEpoch?{epoch:shownEpoch,current:session.captureEpoch}:undefined),idle=!locked&&!cameraRun&&!autoSave&&editable;
    const closeMenu=(event:{currentTarget:HTMLElement})=>(event.currentTarget.closest('details') as HTMLDetailsElement|null)?.removeAttribute('open');
    // 보드 자리의 상태: 저장 전(빈 보드), 읽는 중, 못 읽음, 읽었지만 부품 없음.
    const boardState=tableReading?<p className="table-save-status" role="status">{readingDone!==undefined&&readingTotal?`읽는 중 ${readingDone}/${readingTotal}`:'읽는 중'}</p>
      :started&&unread.length>0?<div className="table-save-unread-box"><p className="table-save-status"><button type="button" className="button text small-button table-save-unread" onClick={()=>setPhoto({evidence:unread[0]})}>{unread.length}장 못 읽음</button></p>
        {failure&&READ_FAILURE_TEXT[failure]&&<p className="table-save-reason" role="status">{READ_FAILURE_TEXT[failure]}</p>}
        <div className="button-row"><button type="button" className="button primary table-save-reread" disabled={!idle||!hostedAvailable} onClick={()=>fire(rereadUnreadPhotos(unread.map(p=>p.id)))}>다시 읽기</button></div></div>
      :!started&&!prevEpoch?<p className="sb-board-empty">{waiting.length?`사진 ${waiting.length}장 · 아직 읽지 않았어요`:'아직 보드가 없어요'}</p>
      :read.items.length===0?<p className="sb-board-empty">읽은 부품이 없어요</p>:undefined;
    const preRead=!started&&!prevEpoch;
    const hasUnreadOnly=unread.length>0&&read.items.length===0&&!epochHasRead(session.assertions,session.captureEpoch);
    const readStarted=!!shownEpoch&&!tableReading&&!hasUnreadOnly;
    const currentHands=editable&&!seatRoom?readHands(session):undefined;
    // 다른 저장은 고친 내용 저장이 끝난 뒤에 보낸다(응답 순서가 섞여 화면이 뒤로 가지 않게).
    const afterFixes=(task:()=>Promise<unknown>)=>fire(flushFixes().then(task));
    const tallyStep=(item:import('./simpleBoardParts').TallyItem,playerId:string,step:number)=>afterFixes(()=>mutate(()=>api.update(session.id,tallyUpdate(session,item,playerId,step,currentHands))));
    const saveSection=!started&&!session.room?<section className="simple-save sb-section" aria-label="사진과 저장">
      {waiting.length>0&&<ul className="simple-photos" aria-label="저장할 사진">{waiting.map((p,i)=><li key={p.id}><button type="button" className="simple-photo" aria-label={`사진 ${i+1} 크게 보기`} onClick={()=>setPhoto({evidence:p})}><img src={p.thumbnailUrl??p.url} alt="" loading="lazy"/></button><button type="button" className="simple-photo-remove" aria-label={`사진 ${i+1} 지우기`} disabled={!idle} onClick={()=>afterFixes(()=>mutate(()=>api.removeEvidence(session.id,p.id),'사진을 지웠어요'))}><X size={16} aria-hidden="true"/></button></li>)}</ul>}
      {waiting.length>0?<div className="simple-actions"><button type="button" className="button secondary simple-add" disabled={!idle||waiting.length>=SCAN_LIMIT} onClick={()=>upload.current?.click()}><Camera size={20} aria-hidden="true"/>사진 추가</button><button type="button" className="button primary simple-save-button" disabled={!idle} onClick={()=>fire(saveBoard())}><Save size={20} aria-hidden="true"/>저장</button></div>
        :<button type="button" className="button primary simple-add" disabled={!idle} onClick={()=>upload.current?.click()}><Camera size={22} aria-hidden="true"/>사진 추가</button>}
    </section>:null;
    return <div ref={workspace} className="correction-workspace simple-board is-public">
      <header className="correction-heading"><button className="icon-button cw-back" aria-label="내 보드로" disabled={locked} onClick={onBack}><ArrowLeft size={22}/></button><div className="cw-title"><div className="cw-title-line"><h1>{session.name}</h1></div><p><span className="cw-saved">{savedLabel}</span></p></div>
        <div className="cw-actions"><details className="cw-more"><summary aria-label="보드 메뉴" title="보드 메뉴"><MoreHorizontal size={20}/></summary><div className="cw-more-menu"><button className="button text small-button" disabled={locked} onClick={event=>{closeMenu(event);fire(flush().then(()=>setEditingPlayers(true)));}}><Users size={18}/><span>플레이어 이름·색</span></button>{onNewBoard&&<button className="button text small-button cw-new-board" disabled={locked} onClick={onNewBoard}><Plus size={17}/>새 보드</button>}</div></details></div>
      </header>
      {saveFeedback > 0 && <BoardEvent key={saveFeedback} kind="save"/>}
      <SimpleBoardContent view={view} photos={shownEpoch?boardPhotos.filter(e=>e.captureEpoch===shownEpoch):[]} read={read} readStarted={readStarted} boardState={boardState} afterBoard={preRead?saveSection:undefined} disabled={locked||!editable} onPhoto={found=>setPhoto({evidence:found})}
        onTurn={id=>{const field=turnField(view.pack);if(field)afterFixes(()=>mutate(()=>api.update(session.id,turnUpdate(session,field,id))));}} onStep={tallyStep}
        definition={definition??photoDefinitionFor(view.pack)} fixes={started&&editable?fixes:undefined} onFix={next=>fixQueue.current!.edit(next)}
        hands={currentHands} onHands={next=>{const answers=handsResourceSync(view.pack,currentHands??{},next);afterFixes(()=>mutate(()=>api.update(session.id,{...handsUpdate(next),...(answers.length?{answers}:{})})));}}
        handsSlot={seatRoom&&view.roomAccess?(()=>{const def=definition??photoDefinitionFor(view.pack),kinds=handKinds(def),me=view.roomAccess.playerId;
         return <RoomHandsSection players={session.players} notes={session.notes} me={me} role={view.roomAccess.role} privacy={session.room?.handPrivacy} kinds={kinds} kindLabel={id=>read.kindLabel(id)} disabled={locked}
          onSave={(playerId,entries,proxy)=>afterFixes(()=>mutate(()=>api.saveHand(session.id,playerId,entries,proxy)))}
          photo={{open:()=>fire(changeOwner(me)),read:handFromRead(simpleRead(view.pack,session.assertions,me),kinds)}}/>;})():undefined}/>
      {!preRead&&saveSection}
      {started&&!tableReading&&!session.room&&editable&&<section className="simple-next sb-section" aria-label="이어서 저장">
        <p className="simple-note">게임을 이어 하다 다시 멈추면 눌러요. 지금 저장은 그대로 남아요.</p>
        <button type="button" className="button secondary simple-continue" disabled={!idle} onClick={()=>fire(continueBoard())}><Camera size={20} aria-hidden="true"/>이어서 저장</button>
      </section>}
      {gallery?.phase==='failed'&&<p className="sb-alert" role="alert">보내지 못한 사진이 있어요. <button type="button" className="button text small-button" onClick={()=>fire(retryGallery(gallery))}>다시 보내기</button></p>}
      <InviteSection saved={inviteAllowed(view)} canInvite={!locked} hasRoom={!!session.room} players={session.players}
        onCreate={async(handPrivacy,hostPlayerId)=>{await flushFixes();if(!session.room)await api.roomDevice();const invite=await api.invite(session.id,handPrivacy&&hostPlayerId?{handPrivacy,hostPlayerId}:{});if(!session.room)await mutate(()=>api.session(session.id),'초대를 만들었어요');return invite;}}/>
      <footer className="sb-footnote">
        {!started&&!session.room&&<p className="simple-note">{prevEpoch?'지금 보이는 것은 지난 저장이에요. 이어서 찍어 저장하면 새로 읽어요. ':''}판 전체가 보이게 찍어 주세요. 가까이서 찍을수록 잘 읽어요.{waiting.length>0?` 저장하면 사진 ${waiting.length}장을 읽어요.${prevEpoch?' 지난 저장은 그대로 남아요.':''}`:''}</p>}
        {session.players.length>0&&<p>플레이어 정보는 칸을 누른 뒤 −/＋로 바꿔요.</p>}{started&&read.items.length>0&&<p>부품 칸을 누르면 보드에서 자리를 보여 주고, 틀린 값·개수를 바로 고칠 수 있어요. 보드의 조각을 눌러 하나씩 고칠 수도 있어요.</p>}
      </footer>
      {editingPlayers&&<PlayersDialog game={view.pack.id} players={session.players} onClose={()=>setEditingPlayers(false)} onSave={players=>mutate(()=>api.update(session.id,{players}),'플레이어 이름과 색을 바꿨어요')}/>}
      <input hidden ref={upload} type="file" accept="image/*" multiple onChange={async event=>{const files=Array.from(event.target.files||[]);event.target.value='';if(!files.length)return;await addGalleryFiles(files.slice(0,Math.max(0,SCAN_LIMIT-waiting.length)));}}/>
      {photo&&<PhotoDialog evidence={photo.evidence} region={photo.region} onClose={()=>setPhoto(null)}/>}
      {(busy&&!fixSync||working||uploading)&&<div className="mutation-indicator" role="status"><Busy label={uploading?'사진을 보내고 있어요':tableReading?'사진을 읽고 있어요':'저장하고 있어요'}/></div>}
    </div>;
  }
  return <div ref={workspace} className={`correction-workspace${view.pack.id === 'rummikub' ? ' rummikub-session' : generic ? ' board-record-session' : ''}${ownerId ? ' is-private' : ' is-public'}`}>
    <header className="correction-heading"><button className="icon-button cw-back" aria-label="내 보드로" disabled={locked} onClick={onBack}><ArrowLeft size={22}/></button><div className="cw-title"><div className="cw-title-line"><h1>{session.name}</h1></div><p>{!photoMapGame&&<><span>{view.pack.title}</span><span>{drawing?'그림 복원':'사진 기록'}</span><span>{session.players.length}명</span></>}<span className="cw-saved">{savedLabel}</span></p></div>
      <div className="cw-actions"><details className="cw-more"><summary aria-label="보드 메뉴" title="보드 메뉴"><MoreHorizontal size={20}/></summary><div className="cw-more-menu"><button className="button text small-button" aria-label="플레이어 이름과 색" disabled={locked} onClick={event => { (event.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open'); fire(flush().then(() => setEditingPlayers(true))); }}><Users size={18}/><span>플레이어 이름·색</span></button>{layout==='simple'&&fullScreen&&<button className="button text small-button simple-close-full" disabled={locked} onClick={event=>{(event.currentTarget.closest('details') as HTMLDetailsElement|null)?.removeAttribute('open');fire(changeOwner(undefined).then(()=>setFullScreen(false)));}}><Camera size={17}/><span>간단 화면</span></button>}{onNewBoard && view.pack.id !== 'rummikub' && !generic && <button className="button text small-button cw-new-board" aria-label="새 보드 만들기" disabled={locked} onClick={onNewBoard}><Plus size={17}/>새 보드</button>}</div></details>{!readonlyPublic&&!photoMapGame&&<button className="button primary small-button cw-save-top" disabled={locked} onClick={() => fire(saveBoard())}><Save size={18}/>저장</button>}</div>
    </header>
    {saveFeedback > 0 && <BoardEvent key={saveFeedback} kind="save"/>}
    <div className="cw-scope-row"><div ref={ownerTabs} className="owner-tabs" role="tablist" aria-label="누구의 기록"><button role="tab" aria-selected={!ownerId} className={`owner-tab-public${!ownerId ? ' active' : ''}`} disabled={locked} onClick={() => fire(changeOwner(undefined))}><Hexagon size={16}/>공용 보드</button><span className="owner-tabs-divider" role="presentation"><LockKeyhole size={13} aria-hidden="true"/>{!photoMapGame&&'개인'}</span>{session.players.filter(player=>!view.roomAccess||player.id===view.roomAccess.playerId).map(player => <button role="tab" key={player.id} aria-selected={ownerId === player.id} className={ownerId === player.id ? 'active' : ''} disabled={locked} onClick={() => fire(changeOwner(player.id))}><PlayerPiece color={player.color} game={view.pack.id} size={24}/><span className="owner-tab-name">{view.roomAccess?'내 보드 · ':''}{player.name}</span>{currentPlayer === player.id && <CurrentTurnMark/>}{view.privacy?.protectedOwnerIds.includes(player.id) && <LockKeyhole size={13} aria-label="비밀번호 보호"/>}</button>)}</div>
      <BoardState view={view} ownerId={ownerId} knownOnly={photoMapGame}/></div>
    {view.roomAccess&&<div className="room-bar"><span className="small muted">참가 {session.players.length}/{session.room!.capacity} · {session.players.map(p=>p.name).join(' · ')}</span>{view.roomAccess.role==='host'&&<button className="button secondary small-button" onClick={()=>setShowInvite(true)}>초대</button>}{!readonlyPublic&&snapshot&&<button className="button text small-button" disabled={locked} onClick={()=>fire((async()=>{await flush();await mutate(()=>api.resume(session.id,ownerId?'owner':'public',ownerId),'저장본을 열었어요');})())}>저장본 열기</button>}</div>}
    {ownerId&&<PrivatePin key={`${ownerId}:${privateLocked}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} beforeChange={flush}/>}
    {tableSave&&tableSaveBar}
    {!privateLocked&&!firstCapture&&!(drawing&&hasExistingRecord&&generic)&&originalPhotos}
    {!organizeRecordTools&&TEST_ONLY_CLIPBOARD_PHOTO_PASTE&&editable&&<details className="restoration-test-tools"><summary>개발용 사진 붙여넣기</summary><ClipboardPhotoPaste enabled={TEST_ONLY_CLIPBOARD_PHOTO_PASTE} disabled={locked||!!cameraRun||!!gallery} onFiles={addGalleryFiles}/></details>}
    {readonlyPublic && photoBoardQuestions}
    {readonlyPublic?<RoomPublicBoard view={view}/>:!privateLocked&&<div className="cw-grid">
      <div className="cw-main">
        {owner && <p className="cw-private-note"><LockKeyhole size={15} aria-hidden="true"/><span><b>{owner.name}</b>의 개인 기록이에요. 본인만 보는 내용은 공용 보드에 나오지 않아요.</span></p>}

        {drawing&&view.pack.id !== 'rummikub' && !generic && !hasPhotos && !gallery && !cameraRun && <section className="capture-start" aria-label="첫 사진 찍기"><Camera className="capture-start-mark" size={22} aria-hidden="true"/><div><h2>{personalRummikub ? '내 받침대를 한 장 찍어 두세요' : personalCatan ? '내 카드를 한 장 찍어 두세요' : '판을 위에서 한 장 찍어 주세요'}</h2><p>{personalRummikub ? '숫자와 색이 보이게 찍어 주세요.' : personalCatan ? '손패와 개인 카드가 보이게 찍어 주세요.' : generic?'사진을 남기고 상태는 직접 기록해요.':'판 전체가 들어오게 찍으면 그림으로 바꿔 고칠 수 있어요.'}</p></div></section>}
        {firstCapture&&<><div className="cw-photo-bar cw-first-photo" role="group" aria-label="첫 사진 찍기">{photoActions}</div>{originalPhotos}</>}
        {drawing&&personalCatan && <CatanOverview key={`assets:${ownerId}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onOwner={id => fire(changeOwner(id))} onReadyToSave={save => { assetSave.current = save; }}/>}
        {!photoMapGame&&scanProgress&&visibleJob&&!visibleJob.photoStage&&(activeAnalysisJob(visibleJob)||['failed','interrupted'].includes(visibleJob.state))&&<ScanProgressPreview view={view} progress={scanProgress} ownerId={ownerId} jobId={visibleJob.id}/>}
        {drawing&&!generic&&editable&&!(visibleJob&&activeAnalysisJob(visibleJob))&&<PhotoReadingNotices key={`${session.id}:${ownerId??'public'}`} notices={photoNotices} disabled={locked} onRetake={()=>{detailTarget.current=null;capture();}}/>}
        {photoBoardQuestions}
        {drawing?nativeBoard:hasExistingRecord&&<details className="photo-legacy-drawing"><summary>기존 기록·그림 보기</summary>{nativeBoard}</details>}
        {drawing?genericBoard:hasExistingRecord&&<details className="photo-legacy-records"><summary>기존 상세 기록</summary>{genericBoard}</details>}
        <UnplacedSlotReview assertions={session.assertions} pack={view.pack} evidence={session.evidence} ownerId={ownerId} onEvidence={(evidence,region)=>setPhoto({evidence,region})}/>
        {drawing&&generic&&editable&&!photoMapGame&&!(visibleJob&&activeAnalysisJob(visibleJob))&&<PhotoReadingNotices key={`${session.id}:${ownerId??'public'}`} notices={photoNotices} disabled={locked} onRetake={()=>{detailTarget.current=null;capture();}}/>}
        {drawing&&hasExistingRecord&&generic&&!photoMapGame&&originalPhotos}
        {!wide && !organizeRecordTools && <div className="board-dock" ref={dockRoot} role="toolbar" aria-label="보드 아래 메뉴">{dockItems.filter(item => dockKeys.split(',').includes(item.key)).map(({ key, label, Icon }) => <button type="button" key={key} className="dock-chip" aria-expanded={dockOpen === key} onClick={() => toggleDock(key)}><Icon size={16} aria-hidden="true"/>{label}</button>)}</div>}
        {/* On a phone the board leads; the scan tools sit right under it. */}
        {!wide && !organizeRecordTools && photoTools && <details className="cw-mobile-photo-tools" open={photoToolsOpen??(!snapshot&&!readingKey)} onToggle={event=>setPhotoToolsOpen(event.currentTarget.open)}><summary><Camera size={18}/>스캔·사진{visibleJob&&activeAnalysisJob(visibleJob)&&<span role="status">읽는 중…</span>}{visibleJob?.state==='failed'&&<span role="status">읽기 확인 필요</span>}</summary>{photoTools}</details>}
        {!photoMapGame&&<ScanObservationResults view={view} ownerId={ownerId} onEvidence={(evidence,region)=>setPhoto({evidence,region})}/>}
        {!drawing&&<PhotoPreservation view={view} ownerId={ownerId} busy={busy||working} mutate={mutate} onReadyToSave={save=>{preservationSave.current=save;}}/>}
      </div>
      <aside className="cw-side" hidden={organizeRecordTools} aria-label="사진과 차례·메모">
        {!organizeRecordTools && wide && photoTools}
        <details className="cw-context" open={contextOpen??false} onToggle={event=>setContextOpen(event.currentTarget.open)}><summary>{ownerId?'내 메모':'차례·메모'}</summary>
          {!organizeRecordTools&&<QuickContext onStartTurn={id => fire(startTurn(id))} key={ownerId || 'public'} view={view} ownerId={ownerId} busy={busy||working} mutate={mutate} onReadyToSave={save => { contextSave.current = save; }}/>}
        </details>
        {drawing&&view.pack.id==='catan-base'&&!personalCatan && !view.roomAccess && <CatanOverview key={`assets:${ownerId || 'public'}`} view={view} ownerId={ownerId} busy={locked} mutate={mutate} onOwner={id => fire(changeOwner(id))} onReadyToSave={save => { assetSave.current = save; }}/>}
      </aside>
    </div>}
    {!readonlyPublic&&(!photoMapGame||photoStage)&&<footer className={'quick-save'+(photoStage?' has-photo-stage':'')}><p role={photoStage?'status':undefined} data-photo-stage={photoStage}>{stagedLabel||savedLabel}</p>{!photoMapGame&&<button className="button primary quick-save-button" disabled={locked} onClick={() => fire(saveBoard())}><span className="quick-save-label"><Save size={18}/>저장</span>{saveFeedback > 0 && <span key={saveFeedback} className="quick-save-done" aria-hidden="true"><Check size={18}/>저장됨</span>}</button>}</footer>}
    {showInvite&&<RoomInvite id={session.id} onClose={()=>setShowInvite(false)}/>}
    {editingPlayers && view.roomAccess && <RoomProfile view={view} onClose={()=>setEditingPlayers(false)} onSave={(name,color)=>mutate(()=>api.roomMe(session.id,{name,color}),'이름과 색을 바꿨어요')}/>}
    {editingPlayers && !view.roomAccess && <PlayersDialog game={view.pack.id} players={session.players} onClose={() => setEditingPlayers(false)} onSave={players => mutate(() => api.update(session.id, { players }), '플레이어 이름과 색을 바꿨어요')}/>}

    <input hidden ref={upload} type="file" accept="image/*" multiple onChange={async event => {
      const files = Array.from(event.target.files || []); event.target.value = ''; if (!files.length) return;
      await addGalleryFiles(files);
    }}/>
    {cameraRun && <CameraDialog simple={photoMapGame} parallelUpload={isHostedMode(cameraRun.readingMode as ReaderMode)} guidance={cameraRun.guidance} key={cameraRun.batch.context.id} onClose={save => finishCaptureRun(cameraRun,photoMapGame?!!save:true)} onCapture={input => saveRunPhoto(cameraRun, input)}/>}
    {canUseCatanFrame&&framePhoto&&definition&&<CatanPhotoFrame photo={framePhoto.photo} sourceSHA={framePhoto.sha} definitionSHA={definition.definitionSHA} initial={currentFrame?.sourceEvidenceId===framePhoto.photo.id?currentFrame:undefined} validate={f=>validatePhotoFrame(f,{evidenceId:framePhoto.photo.id,sourceSHA:framePhoto.sha,definitionSHA:definition.definitionSHA})} onClose={()=>setFramePhoto(null)} onConfirm={f=>{setFrame(f);setFramePhoto(null);}}/>}
    {photo && <PhotoDialog evidence={photo.evidence} region={photo.region} onClose={() => setPhoto(null)} onReread={mayRereadRegion&&!photo.evidence.sourceEvidenceId&&photo.evidence.captureEpoch===session.captureEpoch&&photo.evidence.ownerId===ownerId&&photo.evidence.scope===(ownerId?'player':'public')?input=>rereadRegion(photo.evidence,input):undefined} onCrop={editable?async input => { await mutate(() => api.evidence(session.id, { ...input, scope: photo.evidence.scope, ownerId: photo.evidence.ownerId, sourceEvidenceId: photo.evidence.id }), '확대한 사진을 추가했어요'); }:undefined}/>}
    {(busy || working || uploading) && <div className="mutation-indicator" role="status"><Busy label={lastScan?.state === 'analyzing' ? '사진을 읽고 있어요' : uploading || cameraRun ? '사진을 보내고 있어요' : '저장하고 있어요'}/></div>}
  </div>;
}

function QuickContext({ view, ownerId, busy, mutate, onReadyToSave, onStartTurn, compact=false }: { /** 간단 화면: 차례만 한 줄로. 누르면 바로 저장한다. */compact?:boolean; onStartTurn: (id: string) => void; view: SessionView; ownerId?: string; busy: boolean; mutate: Mutate; onReadyToSave: (save: SaveDraft) => void }) {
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
  if(compact)return pack.fields.some(f=>f.key==='currentPlayer')&&session.players.length>0?<section className="quick-context is-compact" inert={busy}><OwnerColors label="차례" game={pack.id} players={session.players} value={current||null} onChange={id=>{void mutate(()=>api.update(session.id,{answers:[{field:'currentPlayer',value:id||null}]}));}}/></section>:null;
  return <section className="quick-context"><h3>{ownerId ? '내 메모' : '차례·메모'}</h3>{!ownerId && <div className="two-columns">{pack.fields.some(f=>f.key==='currentPlayer')&&<div inert={busy}><OwnerColors label="누구 차례인가요?" game={pack.id} players={session.players} value={player || null} onChange={id => { edits.current.player = true; setPlayer(id || ''); }}/></div>}{pack.fields.some(f => f.key === 'turn.phase') && <label>어디까지 했나요?<select value={phase} disabled={busy} onChange={event => { edits.current.phase = true; setPhase(event.target.value); }}><option value="">모름 / 메모로 남기기</option>{pack.fields.find(f => f.key === 'turn.phase')?.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>}</div>}{!ownerId && pack.id === 'catan-base' && <button className="button text small-button" disabled={busy || !player} onClick={() => onStartTurn(player)}>새 차례 시작</button>}<label>짧은 메모 <span className="muted">선택</span><textarea rows={2} value={note} disabled={busy} onChange={event => { edits.current.note = true; setNote(event.target.value); }} placeholder={pack.id === 'rummikub' ? ownerId ? '예: 내 받침대는 파란 봉투에.' : '예: 재배열 중. 따로 둔 타일부터 확인.' : ownerId ? '내 카드나 이어갈 때 필요한 개인 메모' : '예: 파랑이 자원 받을 차례. 카드는 작은 봉투에.'}/></label></section>;
}

/** The board's key state in one line: whose turn, where in the turn, and what still waits for a decision. Read-only; editing stays in its own controls. */
export function BoardState({ view, ownerId, knownOnly = false }: { view: SessionView; ownerId?: string; knownOnly?: boolean }) {
  const { session, pack } = view;
  const text = (key: string) => { const value = confirmed(session, key)?.value; return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''; };
  const playerId = text('currentPlayer'), player = session.players.find(p => p.id === playerId);
  const turn = player?.name || (pack.fields.some(f => f.key === 'turn' && f.scope === 'public') ? text('turn') : '');
  const phaseKey = pack.fields.some(f => f.key === 'turn.phase') ? 'turn.phase' : pack.fields.some(f => f.key === 'phase' && f.scope === 'public') ? 'phase' : '';
  const phaseValue = phaseKey ? text(phaseKey) : '', phase = pack.fields.find(f => f.key === phaseKey)?.options?.find(o => o.value === phaseValue)?.label ?? phaseValue;
  const candidates = session.assertions.filter(a => a.status === 'candidate' && a.ownerId === ownerId).length;
  const items: [string, string, boolean][] = [];
  if (pack.fields.some(f => f.key === 'currentPlayer' || f.key === 'turn') && (turn || !knownOnly)) items.push(['차례', turn || '모름', !turn]);
  if (phaseKey && (phase || !knownOnly)) items.push(['단계', phase || '모름', !phase]);
  if (candidates) items.push(['확인할 후보', `${candidates}개`, false]);
  if (!items.length) return null;
  return <dl className="board-state" aria-label="지금 상태">{items.map(([label, value, unknown]) => <div key={label} className={unknown ? 'is-unknown' : undefined}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
