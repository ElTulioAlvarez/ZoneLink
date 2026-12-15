import {test} from 'node:test';
import assert from 'node:assert/strict';

import {
    displaySnapshot,
    type DisplaySnapshot
} from '../packages/map-engine/src/snapshot-handoff';

const context = JSON.stringify([
    'l01_escape',
    'device_pda_2',
    'timeline1',
    null
]);

const snapshot: DisplaySnapshot = {
    session: 1,
    context,
    receivedAt: 1000,
    value: {
        schema: 1,
        ref: 'a-engineg1-10',
        kind: 'tactical',
        data: {
            tasks: [],
            markers: [],
            areasReady: true
        }
    }
};

test('ORIGIN: read-only tactical handoff', () => {
    assert.equal(
        displaySnapshot(
            snapshot, 'b-engineg1-11', 1, context, true, 1100
        ),
        snapshot.value
    );
});

test('ORIGIN: reject previous device generation', () => {
    assert.equal(
        displaySnapshot(
            snapshot, 'b-engineg2-11', 1, context, true, 1100
        ),
        null
    );
});

test('ORIGIN: reject previous bridge session', () => {
    assert.equal(
        displaySnapshot(
            snapshot, 'b-engineg1-11', 2, context, true, 1100
        ),
        null
    );
});

test('ORIGIN: reject changed PDA context', () => {
    assert.equal(
        displaySnapshot(
            snapshot, 'b-engineg1-11', 1, 'different-pda', true, 1100
        ),
        null
    );
});

test('ORIGIN: expire retained snapshot', () => {
    assert.equal(
        displaySnapshot(
            snapshot, 'b-engineg1-11', 1, context, true, 4000
        ),
        null
    );
});

test('ORIGIN: revoke display when PDA is unavailable', () => {
    assert.equal(
        displaySnapshot(
            snapshot, null, 1, context, true, 1100
        ),
        null
    );
});
