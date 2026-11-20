import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GamePack } from '../shared/types';
import type { GenericPiece } from '../shared/genericRecord';
import type { LivePieceRef } from '../shared/restorationScene';
import type { EffectiveRuleValue } from '../shared/ruleValues';
import { compactFaceForPiece } from './pieceFaceValues';
import './readable-card-names.css';
export interface ReadableCardMember {
    ref: LivePieceRef;
    piece: GenericPiece;
    requestedPropertyIds?: readonly string[];
    effectiveValues?: Record<string, EffectiveRuleValue>;
}
export interface ReadableCardName {
    ref: LivePieceRef;
    propertyId: string;
    text: string;
    index: number;
}
const key = (ref: Pick<LivePieceRef, 'assertionId' | 'pieceId'>) => JSON.stringify([ref.assertionId, ref.pieceId]);
/** Existing literal names only. No game IDs, inferred positions, hidden cards or new state values. */
export function readableCardNames(pack: GamePack, members: readonly ReadableCardMember[]): ReadableCardName[] {
    const seen = new Set<string>(), result: ReadableCardName[] = [];
    for (const member of members) {
        const id = key(member.ref);
        if (seen.has(id) || pack.runtime?.components.find(c => c.id === member.piece.componentId)?.kind !== 'card')
            continue;
        const content = compactFaceForPiece(pack, member.piece, { requestedPropertyIds: member.requestedPropertyIds, effectiveValues: member.effectiveValues });
        if (content.back)
            continue;
        const name = [content.title, content.preservedName].find(row => row && !row.unknown && !row.absent && !row.numeric);
        if (!name?.text)
            continue;
        seen.add(id);
        result.push({ ref: member.ref, propertyId: name.id, text: name.rawText ?? name.text, index: result.length + 1 });
    }
    return result;
}
/** Unscaled literal-name key for the cards already visible in this workbench. */
export interface ReadableCardNamesOptions {
    pack: GamePack;
    members: readonly ReadableCardMember[];
    selected?: LivePieceRef;
    onSelect: (ref: LivePieceRef) => void;
    busy: boolean;
    relations?: readonly {
        ref: LivePieceRef;
        labels: readonly string[];
    }[];
}
export function ReadableCardNames({ pack, members, selected, onSelect, busy, relations = [], children }: ReadableCardNamesOptions & {
    children: ReactNode;
}) {
    const root = useRef<HTMLDivElement>(null),
        items = readableCardNames(pack, members),
        signature = JSON.stringify([items, relations]),
        [shown, setShown] = useState<(ReadableCardName & {
        location?: string;
        target: HTMLElement;
    })[]>([]);
    useEffect(() => {
        const node = root.current;
        if (!node)
            return;
        let disposed = false, frame: number | undefined;
        const view = node.ownerDocument.defaultView!;
        const marked = new Map<HTMLElement, {
            index: string | null;
            position: string;
            changedPosition: boolean;
        }>(), coveredRows = new Map<Element, string | null>();
        const clear = () => {
            for (const [element, previous] of marked) {
            if (previous.index === null)
                element.removeAttribute('data-readable-name-key');
            else
                element.setAttribute('data-readable-name-key', previous.index);
            if (previous.changedPosition && element.style.position === 'relative')
                element.style.position = previous.position;
        }
            marked.clear();
            for (const [row, previous] of coveredRows) {
            if (previous === null)
                row.removeAttribute('data-readable-relation-covered');
            else
                row.setAttribute('data-readable-relation-covered', previous);
        }
            coveredRows.clear();
        };
        const check = () => {
            if (disposed)
                return;
            const candidates = [...node.querySelectorAll<HTMLElement>(
                '[data-drawing-piece][data-assertion-id]',
            )].filter(element =>
                element.closest('[data-readable-card-index]') === node
                && element.querySelector('.piece-face-values.is-card-face'),
            );
            const displayed = (element: HTMLElement) => {
                if (!element.getClientRects().length)
                    return false;
                for (let parent: HTMLElement | null = element; parent; parent = parent.parentElement) {
                    const css = view.getComputedStyle(parent);
                    if (css.display === 'none' || css.visibility === 'hidden'
                        || css.visibility === 'collapse' || Number(css.opacity) === 0)
                        return false;
                }
                return true;
            };
            const visibleArea = (element: HTMLElement) => {
                const box = element.getBoundingClientRect();
                let left = box.left, right = box.right, top = box.top, bottom = box.bottom;
                for (let parent = element.parentElement; parent; parent = parent.parentElement) {
                    const css = view.getComputedStyle(parent), rect = parent.getBoundingClientRect();
                    if (/auto|scroll|hidden|clip/u.test(css.overflowX)) {
                        left = Math.max(left, rect.left);
                        right = Math.min(right, rect.right);
                    }
                    if (/auto|scroll|hidden|clip/u.test(css.overflowY)) {
                        top = Math.max(top, rect.top);
                        bottom = Math.min(bottom, rect.bottom);
                    }
                }
                return Math.max(0, right - left) * Math.max(0, bottom - top);
            };
            const eligible = items.flatMap(item => {
                // Match the source-qualified body, never another property or a key row.
                // A duplicated reconstruction may precede the actual painted body.
                const matches = candidates.flatMap(element => {
                    if (element.getAttribute('data-assertion-id') !== item.ref.assertionId
                        || element.getAttribute('data-drawing-piece') !== item.ref.pieceId)
                        return [];
                    const name = [...element.querySelectorAll<HTMLElement>('[data-compact-property]')]
                        .find(n => n.getAttribute('data-compact-property') === item.propertyId
                            && n.closest('[data-drawing-piece][data-assertion-id]') === element
                            && displayed(n));
                    return name && displayed(element) ? [{ element, name, area: visibleArea(name) }] : [];
                }).sort((a, b) => b.area - a.area);
                const match = matches[0];
                if (!match)
                    return [];
                const { element, name } = match;
                const css = view.getComputedStyle(name),
                    words = [...name.querySelectorAll<HTMLElement>('[data-compact-word]')],
                    clipped = name.scrollWidth > name.clientWidth + .5
                        || name.scrollHeight > name.clientHeight + .5
                        || words.some(word => word.scrollWidth > word.clientWidth + .5);
                const localScale = element.offsetWidth ? element.getBoundingClientRect().width / element.offsetWidth : 1, small = (Number.parseFloat(css.fontSize) || 0) * localScale < 10;
                let outsideScroll = false;
                const box = name.getBoundingClientRect();
                for (let parent = name.parentElement; parent && parent !== node; parent = parent.parentElement) {
                    const c = view.getComputedStyle(parent), r = parent.getBoundingClientRect();
                    if (/auto|scroll|hidden|clip/u.test(c.overflowX) && (box.left < r.left - .5 || box.right > r.right + .5))
                        outsideScroll = true;
                }
                const label = element.closest('[data-template-cell]')?.getAttribute('aria-label')?.replace(/\s*·\s*읽은 값$/u, '') ?? element.closest('[data-scene-region]')?.querySelector('.restoration-region-title')?.textContent ?? undefined;
                return [{ item, element, needsKey: clipped || small || outsideScroll, location: label }];
            });
            const active = eligible.some(entry => entry.needsKey);
            clear();
            if (active)
                for (const { item, element } of eligible) {
                    const position = element.style.position, changedPosition = view.getComputedStyle(element).position === 'static';
                    marked.set(element, { index: element.getAttribute('data-readable-name-key'), position, changedPosition });
                    element.setAttribute('data-readable-name-key', String(item.index));
                    if (changedPosition)
                        element.style.position = 'relative';
                }
            const next = active ? eligible.map(({ item, location, element }) => ({ ...item, target: element, ...(location ? { location } : {}) })) : [];
            // Preserve every unmatched/unnamed/non-card relationship row. Only a row
            // whose exact source ref AND relation labels are in the mounted key is covered.
            const legend = node.nextElementSibling;
            if (active && node.querySelector('.readable-card-names') && legend?.matches('.gb-attachment-legend'))
                for (const row of legend.children) {
                    const button = row.querySelector('[data-drawing-piece][data-assertion-id]');
                    if (!button)
                        continue;
                    const id = JSON.stringify([button.getAttribute('data-assertion-id'), button.getAttribute('data-drawing-piece')]);
                    if (next.some(item => key(item.ref) === id) && relations.some(relation => key(relation.ref) === id)) {
                        coveredRows.set(row, row.getAttribute('data-readable-relation-covered'));
                        row.setAttribute('data-readable-relation-covered', '');
                    }
                }
            setShown(old => old.length === next.length && old.every((item, i) =>
                item.target === next[i].target
                && key(item.ref) === key(next[i].ref)
                && item.text === next[i].text
                && item.location === next[i].location,
            ) ? old : next);
        };
        const schedule = () => {
            if (!disposed && frame === undefined)
                frame = view.requestAnimationFrame(() => {
                    frame = undefined;
                    check();
                });
        };
        const observer = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : null;
        observer?.observe(node);
        const mutations = new view.MutationObserver(schedule);
        mutations.observe(node, { childList: true, subtree: true });
        for (const element of node.querySelectorAll('[data-compact-name],[data-compact-preserved-name]'))
            observer?.observe(element);
        check();
        void node.ownerDocument.fonts?.ready.then(schedule);
        node.ownerDocument.fonts?.addEventListener('loadingdone', schedule);
        view.addEventListener('resize', schedule);
        return () => {
            disposed = true;
            if (frame !== undefined)
                view.cancelAnimationFrame(frame);
            observer?.disconnect();
            mutations.disconnect();
            node.ownerDocument.fonts?.removeEventListener('loadingdone', schedule);
            view.removeEventListener('resize', schedule);
            clear();
        };
    }, [signature]);
    if (!items.length)
        return <>{children}</>;
    return (
        <div ref={root} data-readable-card-index>
            {children}
            {shown.map(item => createPortal(
                <span
                    className="readable-card-marker"
                    data-card-name-marker={item.index}
                    aria-hidden="true"
                >
                    {item.index}
                </span>,
                item.target,
                key(item.ref),
            ))}
            {shown.length > 0 && (
                <section className="readable-card-names" aria-label="카드 이름">
                    <h5>카드 이름</h5>
                    <ol>
                        {shown.map(item => (
                            <li key={key(item.ref)}>
                                <button
                                    type="button"
                                    data-drawing-piece={item.ref.pieceId}
                                    data-assertion-id={item.ref.assertionId}
                                    data-card-name-reference={item.index}
                                    aria-pressed={!!selected && key(item.ref) === key(selected)}
                                    disabled={busy}
                                    onClick={() => {
                                        item.target.scrollIntoView({
                                            block: 'nearest',
                                            inline: 'nearest',
                                            behavior: 'auto',
                                        });
                                        onSelect(item.ref);
                                    }}
                                >
                                    <span className="readable-card-number">{item.index}</span>
                                    <span>
                                        <strong data-compact-name data-compact-property={item.propertyId}>
                                            {item.text}
                                        </strong>
                                        {item.location && <small>{item.location}</small>}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ol>
                    {relations.length > 0 && (
                        <ul className="readable-card-relations" aria-label="연결된 실물">
                            {shown.flatMap(item => {
                                const labels = relations.find(relation =>
                                    key(relation.ref) === key(item.ref),
                                )?.labels;
                                return labels?.length ? [
                                    <li key={key(item.ref)}>
                                        <button
                                            type="button"
                                            data-drawing-piece={item.ref.pieceId}
                                            data-assertion-id={item.ref.assertionId}
                                            aria-pressed={!!selected && key(item.ref) === key(selected)}
                                            disabled={busy}
                                            onClick={() => {
                                                item.target.scrollIntoView({
                                                    block: 'nearest',
                                                    inline: 'nearest',
                                                    behavior: 'auto',
                                                });
                                                onSelect(item.ref);
                                            }}
                                        >
                                            <span className="readable-card-number">{item.index}</span>
                                            <span>{labels.join(' · ')}</span>
                                        </button>
                                    </li>,
                                ] : [];
                            })}
                        </ul>
                    )}
                </section>
            )}
        </div>
    );
}
