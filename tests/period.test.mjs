import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPeriod } from '../components/cv/formatPeriod.mjs';

const january = new Date(2026, 0, 1);

test('clearing an optional range does not crash the form', () => {
    for (const range of [null, [], [null, january], [new Date(NaN)]]) {
        assert.equal(formatPeriod(range), '');
    }
});

test('one start without an end describes an ongoing activity', () => {
    assert.equal(formatPeriod([january, null]), 'depuis janvier 2026');
});

test('a calendar month appears once, including distinct Date instances', () => {
    assert.equal(formatPeriod([january, new Date(2026, 0, 31)]), 'janvier 2026');
});

test('a range across years keeps both month and year labels', () => {
    assert.equal(formatPeriod([january, new Date(2027, 0, 1)]), 'de janvier 2026 à janvier 2027');
});
