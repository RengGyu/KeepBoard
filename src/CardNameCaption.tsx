import { cloneElement, createContext, useContext, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import type { LivePieceRef } from '../shared/restorationScene';

export interface CardNameCaptionSource {
    ref: LivePieceRef;
    propertyId: string;
    text: string;
    index: number;
}
export const CardNameCaptionContext = createContext<readonly CardNameCaptionSource[]>([]);

/** A source-qualified caption replaces unreadable miniature lettering with its visible reference.
 * The full literal remains rendered in the caption. No stored value or physical placement changes.
 */
interface CardNameCaptionProps {
    pieceId: string;
    propertyId: string | undefined;
    children: ReactElement<Record<string, unknown>>;
}
export function CardNameCaption(props: CardNameCaptionProps) {
    // Non-name values retain their original element without installing observers/hooks.
    return props.propertyId ? <QualifiedCardNameCaption {...props} /> : props.children;
}
function QualifiedCardNameCaption({ pieceId, propertyId, children }: CardNameCaptionProps) {
    const captions = useContext(CardNameCaptionContext), root = useRef<HTMLElement>(null);
    const [assertionId, setAssertionId] = useState<string | null>(null);
    useLayoutEffect(() => {
        const body = root.current?.closest('[data-drawing-piece][data-assertion-id]');
        const next = body?.getAttribute('data-drawing-piece') === pieceId
            ? body.getAttribute('data-assertion-id') : null;
        setAssertionId(previous => previous === next ? previous : next);
    });
    const caption = propertyId && captions.find(item => item.ref.pieceId === pieceId
        && item.ref.assertionId === assertionId && item.propertyId === propertyId);
    if (caption)
        return <span ref={root} className="card-name-face-reference"
            data-card-name-source-property={propertyId} data-card-name-captioned
            data-card-name-marker={caption.index}
            aria-label={'카드 이름 #' + caption.index + ' · ' + caption.text}
            title={caption.text}>#{caption.index}</span>;
    // Preserve the original element and its property/qualification attributes when readable.
    // No wrapper is inserted, so the existing face layout and direct-child CSS still apply.
    return cloneElement(children, { ref: root, 'data-card-name-source-property': propertyId });
}
