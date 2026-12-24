import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterVaultSummaries,
  isEligibleForAutofill,
  isSameExactOrigin,
  normalizeVaultOrigin,
} from './vault';

test('normalizeVaultOrigin accepts only valid HTTPS origins', () => {
  assert.equal(normalizeVaultOrigin('https://example.com/login?x=1'), 'https://example.com');
  assert.equal(normalizeVaultOrigin('https://sub.example.com:8443/path'), 'https://sub.example.com:8443');
  assert.equal(normalizeVaultOrigin('http://example.com/login'), null);
  assert.equal(normalizeVaultOrigin('file:///C:/test.html'), null);
  assert.equal(normalizeVaultOrigin('javascript:alert(1)'), null);
  assert.equal(normalizeVaultOrigin('not-a-url'), null);
  assert.equal(normalizeVaultOrigin(''), null);
});

test('isEligibleForAutofill requires both top frame and HTTPS', () => {
  assert.equal(isEligibleForAutofill('https://accounts.example.com/signin', true), true);
  assert.equal(isEligibleForAutofill('https://accounts.example.com/signin', false), false);
  assert.equal(isEligibleForAutofill('http://accounts.example.com/signin', true), false);
  assert.equal(isEligibleForAutofill('http://accounts.example.com/signin', false), false);
});

test('isSameExactOrigin rejects subdomains, port mismatches, and HTTP downgrades', () => {
  assert.equal(isSameExactOrigin('https://example.com/a', 'https://example.com/b'), true);
  assert.equal(isSameExactOrigin('https://sub.example.com/a', 'https://example.com'), false);
  assert.equal(isSameExactOrigin('https://example.com:8443/a', 'https://example.com'), false);
  assert.equal(isSameExactOrigin('http://example.com/a', 'https://example.com'), false);
});

test('filterVaultSummaries matches origin or username case-insensitively', () => {
  const entries = [
    { id: '1', origin: 'https://github.com', username: 'alice@dev.io', updatedAt: 1 },
    { id: '2', origin: 'https://mail.example.com', username: 'bob', updatedAt: 2 },
  ];
  assert.equal(filterVaultSummaries(entries, '').length, 2);
  assert.deepEqual(
    filterVaultSummaries(entries, 'GITHUB').map((e) => e.id),
    ['1']
  );
  assert.deepEqual(
    filterVaultSummaries(entries, 'bob').map((e) => e.id),
    ['2']
  );
  assert.equal(filterVaultSummaries(entries, 'nomatch').length, 0);
});
