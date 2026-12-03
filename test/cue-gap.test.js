import test from 'node:test';
import assert from 'node:assert/strict';

import linematch from '../index.js';
import cueGap from './fixtures/cue-gap.json' with {type: 'json'};

const {stageLines, referenceLines, forward, reverse, ledger} = cueGap;

test('cue-gap threshold 0.1 keeps the whole branch and both main-line ends', () => {
    const result = linematch(stageLines, referenceLines, 0.1);
    assert.deepEqual(result, forward['0.1']);
    assert.equal(result.length, 3);
    assert.deepEqual(result[0][0], [9.6, 7.8]);
    assert.deepEqual(result[0][1], [12.2, 5.4]);
    assert.deepEqual(result[1], [[7.248, 6.568], [9.6, 7.8]]);
    assert.deepEqual(result[2], [[1.2, 3.4], [3.7199999999999998, 4.72]]);
});

test('cue-gap threshold 0.14 keeps only the terminal branch tail', () => {
    const result = linematch(stageLines, referenceLines, 0.14);
    assert.deepEqual(result, forward['0.14']);
    assert.equal(result.length, 3);
    assert.deepEqual(result[0], [
        [12.125239616613419, 5.469009584664537],
        [12.2, 5.4]
    ]);
});

test('cue-gap thresholds 0.15 and 0.151 leave only the two main-line pieces', () => {
    assert.deepEqual(linematch(stageLines, referenceLines, 0.15), forward['0.15']);
    assert.deepEqual(linematch(stageLines, referenceLines, 0.151), forward['0.151']);
    assert.deepEqual(linematch(stageLines, referenceLines, 0.15).length, 2);
});

test('reverse comparison at 0.1 leaves the complete reference branch', () => {
    const result = linematch(referenceLines, stageLines, 0.1);
    assert.deepEqual(result, reverse['0.1']);
    assert.deepEqual(result[0], [[9.6, 7.95], [12.2, 5.55]]);
});

test('reverse comparison at 0.15 leaves the reference branch opening short piece', () => {
    const result = linematch(referenceLines, stageLines, 0.15);
    assert.deepEqual(result, reverse['0.15']);
    assert.deepEqual(result[0], [
        [9.6, 7.95],
        [9.674760383386582, 7.8809904153354635]
    ]);
});

test('self comparison and the covered reference main segment leave nothing', () => {
    assert.deepEqual(linematch([stageLines[0]], [stageLines[0]], 0.1), []);
    assert.deepEqual(linematch([referenceLines[0]], [stageLines[0]], 0.1), []);
    assert.deepEqual(linematch(referenceLines, referenceLines, 0.1), []);
});

test('cue-gap floating-point ledger preserves every stated full-precision value', () => {
    assert.equal(String(ledger.headXFromStart + ledger.headXIncrement), ledger.headXString);
    assert.equal(String(9.6 - 7.248), String(ledger.tailXGap));
    assert.equal(String(7.8 - 6.568), String(ledger.tailYGap));

    const stageDx = 12.2 - 12.125239616613419;
    const stageDy = 5.4 - 5.469009584664537;
    const reverseDx = 9.674760383386582 - 9.6;
    const reverseDy = 7.95 - 7.8809904153354635;

    assert.equal(String(stageDx), String(ledger.stageTailDx));
    assert.equal(String(stageDy), String(ledger.stageTailDy));
    assert.equal(String(reverseDx), String(ledger.reverseHeadDx));
    assert.equal(String(reverseDy), String(ledger.reverseHeadDy));
    assert.equal(String(reverseDx - stageDx), String(ledger.xFloatDifference));
    assert.equal(
        Math.abs(Math.abs(stageDy) - Math.abs(reverseDy)),
        0
    );

    assert.equal(String(7.95 - 7.8), String(ledger.referenceStartVerticalOffset));
    assert.equal(String(5.55 - 5.4), String(ledger.referenceEndVerticalOffset));
});
