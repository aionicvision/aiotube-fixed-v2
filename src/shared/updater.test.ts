import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialUpdaterState,
  formatUpdaterError,
  sanitizeProgressPercent,
} from './updater';

test('createInitialUpdaterState initializes idle state with version', () => {
  assert.deepEqual(createInitialUpdaterState('0.2.0'), {
    status: 'idle',
    currentVersion: '0.2.0',
    availableVersion: null,
    progressPercent: null,
    lastCheckedAt: null,
    error: null,
  });
});

test('sanitizeProgressPercent clamps finite numbers and rejects invalid values', () => {
  assert.equal(sanitizeProgressPercent(42.6), 43);
  assert.equal(sanitizeProgressPercent(-5), 0);
  assert.equal(sanitizeProgressPercent(150), 100);
  assert.equal(sanitizeProgressPercent(Number.NaN), null);
  assert.equal(sanitizeProgressPercent(Number.POSITIVE_INFINITY), null);
  assert.equal(sanitizeProgressPercent(undefined), null);
  assert.equal(sanitizeProgressPercent(null), null);
});

test('formatUpdaterError trims, caps length, and handles unknown errors', () => {
  assert.equal(formatUpdaterError(new Error('  Network error  ')), 'Network error');
  assert.equal(formatUpdaterError('  Timeout  '), 'Timeout');
  assert.equal(formatUpdaterError(null), 'Update check failed.');
  assert.equal(formatUpdaterError('a'.repeat(400)).length, 300);
});
