import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { LoaderCircle, X } from 'lucide-react';
import type { Value } from '../shared/types';

/** Phones get sheets; wide screens keep panels and dialogs. */
export const SHEET_MEDIA = '(max-width: 900px), (max-height: 500px)';
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * Drag-to-dismiss for a bottom sheet. The sheet follows the finger 1:1 while it is down,
 * resists upward pulls, and on release either springs back or slides out and calls onClose.
 * Spread `grip` on the area that starts the drag (handle + header); attach `ref` to the sheet.
 */
export function useSheetDrag<T extends HTMLElement>(onClose: () => void, enabled = true) {
  const ref = useRef<T>(null);
  const close = useRef(onClose); close.current = onClose;
  const drag = useRef<{ id: number; y: number; t: number; dy: number; v: number } | null>(null);
  const settle = (dy: number, v: number) => {
    const el = ref.current; if (!el) return;
    const dismiss = dy > Math.min(120, el.offsetHeight * 0.3) || (v > 0.6 && dy > 16);
    el.style.transition = reducedMotion() ? 'none' : `transform ${dismiss ? 200 : 260}ms cubic-bezier(.2,.8,.2,1)`;
    el.style.transform = dismiss ? 'translateY(105%)' : '';
    if (!dismiss) return;
    const done = () => { el.removeEventListener('transitionend', done); close.current(); requestAnimationFrame(() => { el.style.transition = ''; el.style.transform = ''; }); };
    if (reducedMotion()) done(); else { el.addEventListener('transitionend', done); setTimeout(() => { if (el.style.transform) done(); }, 320); }
  };
  const grip = enabled ? {
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if ((event.target as HTMLElement).closest('button, a, input, select, textarea, summary')) return;
      drag.current = { id: event.pointerId, y: event.clientY, t: event.timeStamp, dy: 0, v: 0 };
      event.currentTarget.setPointerCapture(event.pointerId);
      if (ref.current) ref.current.style.transition = 'none';
    },
    onPointerMove(event: ReactPointerEvent<HTMLElement>) {
      const d = drag.current; const el = ref.current;
      if (!d || !el || event.pointerId !== d.id) return;
      const raw = event.clientY - d.y;
      const dy = raw < 0 ? -Math.sqrt(-raw) * 2 : raw; // rubber-band upward
      const dt = Math.max(1, event.timeStamp - d.t);
      d.v = (dy - d.dy) / dt; d.dy = dy; d.t = event.timeStamp;
      el.style.transform = `translateY(${dy}px)`;
    },
    onPointerUp(event: ReactPointerEvent<HTMLElement>) {
      const d = drag.current; if (!d || event.pointerId !== d.id) return;
      drag.current = null; settle(d.dy, d.v);
    },
    onPointerCancel() { const d = drag.current; drag.current = null; if (d) settle(0, 0); },
  } : {};
  return { ref, grip };
}
export function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => { const list = matchMedia(query); const on = () => setMatch(list.matches); list.addEventListener('change', on); on(); return () => list.removeEventListener('change', on); }, [query]);
  return match;
}

export function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const titleId = useId();
  const sheet = useMedia('(max-width: 760px), (max-height: 500px)');
  const { ref: panel, grip } = useSheetDrag<HTMLDivElement>(onClose, sheet);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prior = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
      if (event.key === 'Tab') {
        const nodes = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]');
        if (!nodes?.length) return;
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handler);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', handler); prior?.focus(); };
  }, []);
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={`modal ${wide ? 'modal-wide' : ''}`} ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header className="modal-header" {...grip}>{sheet && <span className="sheet-grip" aria-hidden="true"/>}<h2 id={titleId}>{title}</h2><button className="icon-button" aria-label="닫기" onClick={onClose}><X size={22}/></button></header>
      {children}
    </div>
  </div>;
}

export function Busy({ label = '처리 중…' }: { label?: string }) { return <span className="busy"><LoaderCircle size={18} className="spin"/>{label}</span>; }
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) { return <div className="empty"><h2>{title}</h2>{children && <p>{children}</p>}{action}</div>; }
export function SectionHeading({ number, title, description, children }: { number?: string; title: string; description?: string; children?: ReactNode }) {
  return <div className="section-heading"><div><h2>{number ? `${number} ${title}` : title}</h2>{description && <p>{description}</p>}</div>{children}</div>;
}
export function NextButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) { return <button className="button primary" onClick={onClick} disabled={disabled}>{children}</button>; }
export function formatValue(value: Value | undefined): string {
  if (value === undefined || value === null) return '—';
  if (typeof value === 'boolean') return value ? '예' : '아니요';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
}
export function formatDate(date: string) { return new Date(date).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
