import {forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ComponentPropsWithoutRef} from 'react';
import {fitCompactName} from './compact-name-fit';
import './compact-name.css';

export type CompactNameProps = Omit<ComponentPropsWithoutRef<'strong'>, 'children'> & {children: string};
const useClientLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** Two lines at word boundaries, with the full original name available to AT. */
export const CompactName = forwardRef<HTMLElement, CompactNameProps>(function CompactName(
  {children, className, title, style, 'aria-label': ariaLabel, ...attributes}, forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => root.current!, []);
  useClientLayoutEffect(() => {
    const element = root.current;
    const view = element?.ownerDocument.defaultView;
    if (!element || !view) return;
    const authoredFontSize = typeof style?.fontSize === 'number' ? `${style.fontSize}px` : style?.fontSize ?? '';
    let disposed = false;
    let frame: number | undefined;
    const fit = () => { if (!disposed) fitCompactName(element, authoredFontSize); };
    const schedule = () => {
      if (!disposed && frame === undefined) frame = view.requestAnimationFrame(() => { frame = undefined; fit(); });
    };
    fit();
    const observer = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : null;
    observer?.observe(element);
    if (element.parentElement) observer?.observe(element.parentElement);
    view.addEventListener('resize', schedule);
    const fonts = element.ownerDocument.fonts;
    void fonts?.ready.then(schedule);
    fonts?.addEventListener('loadingdone', schedule);
    fonts?.addEventListener('loadingerror', schedule);
    return () => {
      disposed = true;
      if (frame !== undefined) view.cancelAnimationFrame(frame);
      observer?.disconnect();
      view.removeEventListener('resize', schedule);
      fonts?.removeEventListener('loadingdone', schedule);
      fonts?.removeEventListener('loadingerror', schedule);
    };
  }, [children, className, style]);
  return <strong {...attributes} ref={root} data-compact-name
    className={['compact-name', className].filter(Boolean).join(' ')}
    title={title ?? children} aria-label={ariaLabel ?? children}
    style={{...style, whiteSpace: 'normal', wordBreak: 'keep-all', overflowWrap: 'normal', hyphens: 'none'}}>
    {(children.match(/\s+|\S+/gu) ?? []).map((part, index) => /\S/u.test(part)
      ? <span key={index} data-compact-word>{part}</span> : part)}
  </strong>;
});
