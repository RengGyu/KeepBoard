import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Camera, Check, Crop, Pause, Play, RotateCcw } from 'lucide-react';
import type { Evidence } from '../shared/types';
import { Modal } from './ui';
import { reserveScanFrame, settleScanFrame, analyzeScanFrame, emptyScanSelector, resetScanDwell, SCAN_LIMIT, SCAN_REASON_LABELS, SCAN_SAMPLE_INTERVAL_MS, stepScanSelector, type ScanFrame } from './scanQuality';

import { createScanUploadQueue, type UploadSnapshot } from './scanUploads';
import { recordScanTiming } from './scanTiming';

export type PhotoInput = { dataUrl: string; label?: string; width?: number; height?: number };

export function CameraDialog({ onClose, onCapture }: { onClose: () => void; onCapture: (photo: PhotoInput) => Promise<Evidence> }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const sampleCanvas = useRef<HTMLCanvasElement | null>(null);
  const selector = useRef(emptyScanSelector());
  const callback = useRef(onCapture); callback.current = onCapture;
  const closeCallback = useRef(onClose); closeCallback.current = onClose;
  const mounted = useRef(false);
  const generation = useRef(0);
  const pausedRef = useRef(false);
  const closing = useRef(false);
  const closeDelivered = useRef(false);
  const capturing = useRef(false);
  const queue = useRef<ReturnType<typeof createScanUploadQueue<PhotoInput, Evidence>> | null>(null);
  const finishRequested = useRef(false);
  const capturePreviews = useRef(new Map<string, { url: string; automatic: boolean }>());
  const failedSeen = useRef(new Set<string>());
  const [transfers, setTransfers] = useState<UploadSnapshot<Evidence>>({ entries: [], active: false, retainedBytes: 0 });
  const frameCallback = useRef<number | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const takeRef = useRef<(automatic: boolean, frame?: ScanFrame) => Promise<void>>(async () => {});
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('카메라 켜는 중…');


  function stopDevice() {
    generation.current += 1;
    if (frameCallback.current !== null) video.current?.cancelVideoFrameCallback?.(frameCallback.current);
    frameCallback.current = null;
    if (fallbackTimer.current !== null) clearTimeout(fallbackTimer.current);
    fallbackTimer.current = null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) { video.current.pause(); video.current.srcObject = null; }
    selector.current = resetScanDwell(selector.current);
  }
  function pauseCamera(text = '멈춤') {
    pausedRef.current = true; stopDevice();
    if (mounted.current) { setPaused(true); setReady(false); setStatus(text); }
  }
  function sampleFrame(): ScanFrame {
    const element = video.current;
    if (!element?.videoWidth || !element.videoHeight) throw new Error('카메라 영상이 아직 준비되지 않았어요.');
    const canvas = sampleCanvas.current ||= document.createElement('canvas');
    const scale = 192 / Math.max(element.videoWidth, element.videoHeight);
    const width = Math.max(3, Math.round(element.videoWidth * scale));
    const height = Math.max(3, Math.round(element.videoHeight * scale));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('이 브라우저에서 사진 선별용 캔버스를 만들지 못했어요.');
    context.drawImage(element, 0, 0, width, height);
    return analyzeScanFrame(context.getImageData(0, 0, width, height).data, width, height);
  }
  function uploadQueue() {
    return queue.current ||= createScanUploadQueue<PhotoInput, Evidence>(async input => {
      const saved = await callback.current(input);
      if (!saved.id) throw new Error('사진 저장 응답에 식별자가 없어요.');
      return saved;
    }, snapshot => {
      for (const entry of snapshot.entries) {
        if (entry.state === 'saved') selector.current = settleScanFrame(selector.current, entry.id, true);
        if (entry.state !== 'failed') failedSeen.current.delete(entry.id);
        else if (!failedSeen.current.has(entry.id)) {
          failedSeen.current.add(entry.id);
          if (mounted.current) { pauseCamera('사진 보내기가 멈췄어요'); setError(entry.error || '사진을 보내지 못했어요.'); }
        }
      }
      if (mounted.current) { setTransfers(snapshot); setCount(snapshot.entries.length); }
    });
  }
  async function takePhoto(automatic: boolean, sampled?: ScanFrame): Promise<void> {
    if (!video.current?.videoWidth || !stream.current?.getVideoTracks().some(track => track.readyState === 'live') || video.current.readyState < 2 || pausedRef.current || closing.current || capturing.current || uploadQueue().snapshot().entries.length >= SCAN_LIMIT) return;
    capturing.current = true;
    if (mounted.current) { setSavingPhoto(true); setError(''); }
    const started = performance.now();
    try {
      const frame = sampled || sampleFrame();
      const element = video.current!;
      const canvas = document.createElement('canvas');
      // Full camera resolution/quality is unchanged. Only the local quality sample is small.
      canvas.width = element.videoWidth; canvas.height = element.videoHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('사진 원본을 만들지 못했어요.');
      context.drawImage(element, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', .94);
      const thumbnail = sampleCanvas.current?.toDataURL('image/jpeg', .7) || '';
      const capturedAt = performance.now();
      recordScanTiming({ stage: 'photo-encode', ms: capturedAt - started, photos: 1, bytes: Math.ceil(dataUrl.length * .75) });
      const uploads = uploadQueue();
      const id = uploads.enqueue({ dataUrl, label: `${automatic ? '자동 확보' : '직접 촬영'} ${uploads.snapshot().entries.length + 1}`, width: canvas.width, height: canvas.height }, dataUrl.length * 2);
      capturePreviews.current.set(id, { url: thumbnail, automatic });
      selector.current = reserveScanFrame(selector.current, frame, id, capturedAt);
      setTransfers(uploads.snapshot()); setCount(uploads.snapshot().entries.length);
      setStatus('찍었어요. 다른 쪽에서 잠시 멈춰 주세요');
      if (uploads.snapshot().entries.length >= SCAN_LIMIT) pauseCamera(SCAN_REASON_LABELS.budget);
    } catch (reason) {
      pauseCamera('찍지 못했어요. 다시 찍어 주세요');
      if (mounted.current) setError(reason instanceof Error ? reason.message : '사진 확보 실패');
    } finally { capturing.current = false; if (mounted.current) setSavingPhoto(false); }
  }
  takeRef.current = takePhoto;

  async function startCamera() {
    if (closing.current || selector.current.accepted.length + (selector.current.reserved?.length ?? 0) >= SCAN_LIMIT) return;
    finishRequested.current = false;
    stopDevice();
    const ownGeneration = generation.current;
    pausedRef.current = false;
    if (mounted.current) { setPaused(false); setReady(false); setError(''); setStatus('카메라 켜는 중…'); }
    try {
      if (!window.isSecureContext) throw new Error('카메라는 HTTPS 또는 localhost에서 사용할 수 있어요. 보안 연결로 열거나 사진 업로드를 이용해 주세요.');
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('이 브라우저에서 카메라를 사용할 수 없어요. 사진 업로드를 이용해 주세요.');
      const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false });
      if (!mounted.current || ownGeneration !== generation.current || pausedRef.current || closing.current) { camera.getTracks().forEach(track => track.stop()); return; }
      stream.current = camera;
      camera.getVideoTracks().forEach(track => track.addEventListener('ended', () => {
        if (!mounted.current || ownGeneration !== generation.current || pausedRef.current || closing.current) return;
        pauseCamera('카메라가 꺼졌어요');
        setError('카메라 권한과 연결을 확인한 뒤 다시 시작해 주세요.');
      }, { once: true }));
      const element = video.current!;
      element.srcObject = camera;
      await element.play();
      if (!mounted.current || ownGeneration !== generation.current || closing.current) return;
      let lastSampleAt = -Infinity, lastMediaTime = -1;
      const process = (now: number, mediaTime: number) => {
        if (capturing.current || pausedRef.current || closing.current || now - lastSampleAt < SCAN_SAMPLE_INTERVAL_MS || mediaTime === lastMediaTime || !element.videoWidth || !element.videoHeight) return;
        lastSampleAt = now; lastMediaTime = mediaTime;
        try {
          const frame = sampleFrame();
          if (mounted.current) setReady(true);
          const step = stepScanSelector(selector.current, frame, now);
          selector.current = step.state;
          if (mounted.current) setStatus(SCAN_REASON_LABELS[step.reason]);
          if (step.reason === 'ready') void takeRef.current(true, frame);
        } catch (reason) {
          pauseCamera('자동 찍기를 멈췄어요. 직접 찍어 주세요');
          if (mounted.current) setError(reason instanceof Error ? reason.message : '카메라 프레임 확인 실패');
        }
      };
      const schedule = () => {
        if (!mounted.current || ownGeneration !== generation.current || pausedRef.current || closing.current) return;
        if (typeof element.requestVideoFrameCallback === 'function') frameCallback.current = element.requestVideoFrameCallback((now, metadata) => {
          frameCallback.current = null;
          if (ownGeneration !== generation.current) return;
          process(now, metadata.mediaTime); schedule();
        });
        else fallbackTimer.current = setTimeout(() => {
          fallbackTimer.current = null;
          if (ownGeneration !== generation.current) return;
          process(performance.now(), element.currentTime); schedule();
        }, SCAN_SAMPLE_INTERVAL_MS);
      };
      schedule();
    } catch (reason) {
      if (!mounted.current || ownGeneration !== generation.current) return;
      pauseCamera('카메라를 켜지 못했어요. 권한을 확인해 주세요');
      const named = reason as { name?: string; message?: string };
      if (mounted.current) setError(named.name === 'NotAllowedError' ? '카메라 권한이 필요합니다. 브라우저에서 이 사이트의 카메라를 허용하거나 사진 업로드를 이용해 주세요.' : named.name === 'NotFoundError' ? '사용 가능한 카메라가 없습니다. 사진 업로드를 이용해 주세요.' : named.message || '카메라 연결 실패');
    }
  }
  const startRef = useRef(startCamera); startRef.current = startCamera;
  const pauseRef = useRef(pauseCamera); pauseRef.current = pauseCamera;
  useEffect(() => {
    mounted.current = true;
    void startRef.current();
    const hidden = () => { if (document.hidden) pauseRef.current('화면이 가려져 카메라를 멈췄어요. 돌아온 뒤 다시 시작하세요.'); };
    const pageHide = () => pauseRef.current('페이지를 떠나 카메라를 멈췄어요.');
    const unload = (event: BeforeUnloadEvent) => { if (queue.current?.snapshot().entries.some(e => e.state !== 'saved')) event.preventDefault(); };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', pageHide);
    window.addEventListener('beforeunload', unload);
    return () => {
      mounted.current = false; stopDevice(); queue.current?.stop(); queue.current = null;
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', pageHide);
      window.removeEventListener('beforeunload', unload);
    };
  }, []);

  const closeCamera = async () => {
    if (closing.current || closeDelivered.current) return;
    finishRequested.current = true; closing.current = true; pausedRef.current = true; stopDevice();
    if (mounted.current) { setFinishing(true); setReady(false); setStatus('사진 보내는 중…'); }
    const uploads = uploadQueue();
    await uploads.drain();
    if (!mounted.current) return;
    if (uploads.snapshot().entries.some(e => e.state === 'failed')) {
      closing.current = false; setFinishing(false); setError('못 보낸 사진이 있어요. 다시 보내거나 빼고 마쳐 주세요.'); return;
    }
    if (!closeDelivered.current) { closeDelivered.current = true; closeCallback.current(); }
  };
  async function retryUploads() {
    setError(''); const uploads = uploadQueue(); uploads.retryFailed(); await uploads.drain();
    if (finishRequested.current) await closeCamera();
  }
  function omitFailedAndFinish() {
    const uploads = uploadQueue();
    for (const id of uploads.discardFailed()) { selector.current = settleScanFrame(selector.current, id, false); capturePreviews.current.delete(id); }
    void closeCamera();
  }
  const savedCount = transfers.entries.filter(e => e.state === 'saved').length;
  const failedCount = transfers.entries.filter(e => e.state === 'failed').length;
  return <Modal title="판 찍기" onClose={() => void closeCamera()} wide>
    <div className="camera-view"><video ref={video} playsInline muted autoPlay/><div className="camera-guide" aria-hidden="true"/>{count > 0 && <span key={count} className="camera-flash" aria-hidden="true"/>}<span className="camera-count" aria-label={`${count}장 찍음, 최대 ${SCAN_LIMIT}장`}>{count}/{SCAN_LIMIT}</span>{paused && <span className="camera-paused">{count >= SCAN_LIMIT ? '다 찍었어요' : '멈춤'}</span>}</div>
    <div className="modal-body">
            <p className="camera-status" role="status" aria-live="polite">{status}</p>
            {count > 0 && <><div className="scan-thumbnails" aria-label={`찍은 사진 ${count}장, ${savedCount}장 보냄`}>{transfers.entries.map((entry, index) => { const preview = capturePreviews.current.get(entry.id); return <div key={entry.id}>{preview?.url && <img src={preview.url} alt={`찍은 사진 ${index + 1}`}/>}<span className={`scan-thumb-state ${entry.state}`}>{entry.state === 'saved' ? '보냄' : entry.state === 'failed' ? '실패' : '보내는 중…'}</span></div>; })}</div></>}
      {failedCount > 0 && <div className="button-row"><button className="button secondary" disabled={transfers.active || finishing} onClick={() => void retryUploads()}>다시 보내기</button><button className="button text" disabled={transfers.active || finishing} onClick={omitFailedAndFinish}>{failedCount}장 빼고 마치기</button></div>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      <div className="button-row"><button className="button secondary" disabled={finishing || count >= SCAN_LIMIT} onClick={() => paused ? void startCamera() : pauseCamera()}>{paused ? <Play size={20}/> : <Pause size={20}/>}{paused ? '다시 시작' : '멈춤'}</button><button className="button secondary" disabled={!ready || savingPhoto || finishing || count >= SCAN_LIMIT} onClick={() => void takePhoto(false)}><Camera size={20}/>{savingPhoto ? '찍는 중…' : '직접 찍기'}</button></div>
            <button className="button primary full" disabled={finishing} onClick={() => void closeCamera()}><Check size={20}/>{finishing ? '보내는 중…' : '완료'}</button>
    </div>
  </Modal>;
}

type Region = { x: number; y: number; width: number; height: number };
export function PhotoDialog({ evidence, region, onClose, onCrop }: { evidence: Evidence; region?: Region; onClose: () => void; onCrop: (photo: PhotoInput) => Promise<void> }) {
  const image = useRef<HTMLImageElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [selection, setSelection] = useState<Region | undefined>(region);
  const [zoom, setZoom] = useState(1);
  const [selecting, setSelecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const coordinates = (event: PointerEvent) => {
    const bounds = image.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)), y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)) };
  };
  const saveCrop = async () => {
    if (!image.current || !selection || selection.width < 0.01 || selection.height < 0.01) return;
    setBusy(true); setError('');
    try {
      const img = image.current;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(selection.width * img.naturalWidth));
      canvas.height = Math.max(1, Math.round(selection.height * img.naturalHeight));
      canvas.getContext('2d')!.drawImage(img, selection.x * img.naturalWidth, selection.y * img.naturalHeight, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      await onCrop({ dataUrl: canvas.toDataURL('image/jpeg', 0.95), label: `${evidence.label} 부분`, width: canvas.width, height: canvas.height });
      onClose();
    } catch (reason) { setError(reason instanceof Error ? reason.message : '사진을 추가하지 못했어요.'); }
    finally { setBusy(false); }
  };
  return <Modal title={evidence.label || '원사진'} onClose={onClose} wide>
    <div className={`photo-inspector ${selecting ? 'selecting' : ''}`}><div className="photo-image-wrap" style={{ width: `${zoom * 100}%` }} onPointerDown={event => { if (!selecting || !image.current) return; start.current = coordinates(event); event.currentTarget.setPointerCapture(event.pointerId); setSelection(undefined); }} onPointerMove={event => {
      if (!start.current) return;
      const point = coordinates(event);
      setSelection({ x: Math.min(start.current.x, point.x), y: Math.min(start.current.y, point.y), width: Math.abs(start.current.x - point.x), height: Math.abs(start.current.y - point.y) });
    }} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}>
      <img ref={image} src={evidence.url} alt={evidence.label} draggable={false}/>{selection && <div className="crop-region" style={{ left: `${selection.x * 100}%`, top: `${selection.y * 100}%`, width: `${selection.width * 100}%`, height: `${selection.height * 100}%` }}/>}
    </div></div>
    <div className="modal-body"><div className="inspector-tools"><label>확대 <input aria-label="사진 확대" type="range" min="1" max="3" step="0.1" value={zoom} onChange={event => setZoom(Number(event.target.value))}/></label><button className={`button small-button ${selecting ? 'primary' : 'secondary'}`} onClick={() => setSelecting(!selecting)}><Crop size={18}/>부분 고르기</button><button className="icon-button" aria-label="확대와 선택 초기화" onClick={() => { setSelection(undefined); setZoom(1); }}><RotateCcw size={20}/></button></div>
      {(selecting || evidence.kind === 'example') && <p className="muted small">{selecting ? '사진 위를 끌어 고르세요' : '예시 그림'}</p>}
      {selection && <button className="button primary" disabled={busy || selection.width < 0.01} onClick={() => void saveCrop()}><Crop size={20}/>{busy ? '추가 중…' : '이 부분을 사진으로 추가'}</button>}
      {error && <p className="inline-error">{error}</p>}
    </div>
  </Modal>;
}
