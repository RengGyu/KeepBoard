import type {GamePack} from '../shared/types';
import type {StateTemplateSlot} from '../shared/stateTemplate';
import type {BoardTemplateCellDisplay} from './GameBoardRecord';
import type {RealBoard} from './realBoards';
import {compactFaceForPiece} from './pieceFaceValues';
import {compactFaceParts} from './CompactFaceParts';
import {readoutColor} from './pieceReadoutArt';

/** Track paint describes the printed board, independently of an observed train. */
export function registeredSlotLabel(slot: Pick<StateTemplateSlot, 'name' | 'registeredAddress'>, board?: RealBoard | null) {
  const address = slot.registeredAddress;
  if (address?.kind !== 'route-segment') return slot.name;

  const cityName = (id: string) => board?.network?.cities.find(city => city.id === id)?.label ?? id;
  const color = readoutColor(address.printedColor)?.label ?? address.printedColor;
  return `${cityName(address.fromCityId)}–${cityName(address.toCityId)} · ${color} 노선 · ${address.segmentIndex}번째 칸`;
}

type RegisteredTemplateFaceProps = {
  cell: BoardTemplateCellDisplay;
  member: BoardTemplateCellDisplay['pieces'][number];
  pack: GamePack;
};

/** Both ordered halves belong to a single selectable physical piece. */
export function RegisteredTemplateFace({cell, member, pack}: RegisteredTemplateFaceProps) {
  if (!cell.bounds) return null;
  const [x, y, width, height] = cell.bounds;
  const content = compactFaceForPiece(pack, member.piece, {
    requestedPropertyIds: member.requestedPropertyIds,
    effectiveValues: member.effectiveValues,
  });

  if (cell.registeredParts?.length) {
    return <span className="gb-registered-object" data-registered-rotation={cell.rotationDegrees ?? undefined}>
      {cell.registeredParts.map(part => {
        const ids = new Set(part.propertyIds);
        const parts = content.parts.map(display => ({
          ...display,
          categories: display.categories.filter(row => ids.has(row.id)),
          numbers: display.numbers.filter(row => ids.has(row.id)),
        })).filter(display => display.categories.length || display.numbers.length);
        const [partX, partY, partWidth, partHeight] = part.bounds;
        const style = {
          left: `${(partX - x) / width * 100}%`,
          top: `${(partY - y) / height * 100}%`,
          width: `${partWidth / width * 100}%`,
          height: `${partHeight / height * 100}%`,
        };
        return <span key={part.index} className="gb-registered-part" data-registered-part={part.index}
          data-source-properties={JSON.stringify(part.propertyIds)} style={style}>
          {parts.length ? compactFaceParts(parts) : content.rows.filter(row => ids.has(row.id)).map(row =>
            <span key={row.id} data-compact-property={row.id}>{row.unknown ? '미확인' : row.text}</span>
          )}
        </span>;
      })}
    </span>;
  }

  if (cell.registeredAddress?.kind !== 'route-segment') return null;
  const paint = content.title?.color ? content.title : content.rows.find(row => row.color);
  return <svg className="gb-registered-train" viewBox={`${x} ${y} ${width} ${height}`}
    preserveAspectRatio="none" role="img" aria-label={paint ? paint.label + ' ' + paint.text : '열차 색 미확인'}
    data-compact-property={paint?.id} data-compact-category-value={paint?.rawText ?? undefined}
    data-observed-color={paint?.color}>
    {cell.polygons?.map((points, index) =>
      <polygon key={index} points={points.map(point => point.join(',')).join(' ')} fill={paint?.color ?? '#eef1f4'}
        stroke="#16305c" strokeWidth={1.2} vectorEffect="non-scaling-stroke"/>
    )}
  </svg>;
}
