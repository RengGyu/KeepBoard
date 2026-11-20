import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {catalogPacks} from '../gamepacks/catalog';
import {emptyGameReadout, setReadoutValue} from '../shared/readouts/registry';
import type {GenericPiece} from '../shared/genericRecord';

register('../docs/board-story/feedback/skip-css.mjs', import.meta.url);
const {readableCardNames} = await import('../src/ReadableCardNames');

test('readable card names keep exact qualified source literals and do not infer unknown names', () => {
    const pack = catalogPacks.find(p => p.id === 'machi-koro')!;
    const sample = (id: string, name: string | null, assertionId = 'source-field') => {
        let readout = emptyGameReadout(pack, 'cards');
        readout = setReadoutValue(pack, readout, 'printedName', name);
        const piece: GenericPiece = {
            id,
            componentId: 'cards',
            variant: null,
            quantity: null,
            label: 'not a name',
            anchor: 'not a location',
            evidenceId: 'source-photo',
            region: {x: .1, y: .2, width: .3, height: .4},
            readout,
        };
        return {ref: {assertionId, pieceId: id, ownerId: null, field: '__photo.public'}, piece};
    };
    const a = sample('physical-one', 'A Long Literal Card Name'),
        b = sample('physical-two', 'A Long Literal Card Name', 'other-field'),
        unknown = sample('unknown', null),
        before = JSON.stringify([a, b, unknown]);

    const names = readableCardNames(pack, [a, a, b, unknown]);
    assert.deepEqual(
        names.map(n => [n.ref.assertionId, n.ref.pieceId, n.propertyId, n.text, n.index]),
        [
            ['source-field', 'physical-one', 'printedName', 'A Long Literal Card Name', 1],
            ['other-field', 'physical-two', 'printedName', 'A Long Literal Card Name', 2],
        ],
    );
    assert.equal(
        JSON.stringify([a, b, unknown]),
        before,
        'rendering metadata never changes source IDs, values, quantities or positions',
    );
    assert(!names.some(n => n.text === 'not a name'));
});
