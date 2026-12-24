import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BADWARE_CACHE_TTL_MS,
  BadwareMatcher,
  shouldRebuildBadwareCache,
} from './badware';

test('BadwareMatcher matches domains and subdomains without suffix collisions', () => {
  const matcher = new BadwareMatcher(`
! comment line
[Adblock Plus 2.0]
||evil.example^
  `);

  assert.equal(matcher.ruleCount, 1);
  assert.equal(matcher.isBlocked('https://evil.example/'), true);
  assert.equal(matcher.isBlocked('http://sub.evil.example/landing'), true);
  assert.equal(matcher.isBlocked('https://notevil.example/'), false);
  assert.equal(matcher.isBlocked('https://evil.example.org/'), false);
  assert.equal(matcher.isBlocked('file:///evil.example'), false);
});

test('BadwareMatcher supports domain-path, prefix rules, and exception overrides', () => {
  const matcher = new BadwareMatcher(`
||bad-host.test/phish
|https://prefix-bad.test/drop
@@||safe.bad-host.test^
@@||bad-host.test/phish/help
  `);

  assert.equal(matcher.isBlocked('https://bad-host.test/phish/login'), true);
  assert.equal(matcher.isBlocked('https://www.bad-host.test/phish/login'), true);
  assert.equal(matcher.isBlocked('https://bad-host.test/clean'), false);
  assert.equal(matcher.isBlocked('https://safe.bad-host.test/phish/login'), false);
  assert.equal(matcher.isBlocked('https://bad-host.test/phish/help/page'), false);
  assert.equal(matcher.isBlocked('https://prefix-bad.test/drop/file.exe'), true);
  assert.equal(matcher.isBlocked('http://prefix-bad.test/drop/file.exe'), false);
});

test('BadwareMatcher skips cosmetic and non-document resource rules', () => {
  const matcher = new BadwareMatcher(`
example.com##.banner
||img-only.test^$image
||xhr-only.test^$xmlhttprequest
||third.test^$third-party
||doc-blocked.test^$document
||all-blocked.test^$all
  `);

  assert.equal(matcher.ruleCount, 2);
  assert.equal(matcher.isBlocked('https://img-only.test/'), false);
  assert.equal(matcher.isBlocked('https://xhr-only.test/'), false);
  assert.equal(matcher.isBlocked('https://third.test/'), false);
  assert.equal(matcher.isBlocked('https://doc-blocked.test/'), true);
  assert.equal(matcher.isBlocked('https://all-blocked.test/'), true);
});

test('shouldRebuildBadwareCache respects 7-day TTL', () => {
  const now = 1_700_000_000_000;
  assert.equal(shouldRebuildBadwareCache(null, now), true);
  assert.equal(shouldRebuildBadwareCache(0, now), true);
  assert.equal(shouldRebuildBadwareCache(now - 1000, now), false);
  assert.equal(shouldRebuildBadwareCache(now - BADWARE_CACHE_TTL_MS + 1, now), false);
  assert.equal(shouldRebuildBadwareCache(now - BADWARE_CACHE_TTL_MS, now), true);
});
