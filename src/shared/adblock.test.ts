import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AIO_CLEAN_CACHE_TTL_MS,
  buildEarlyScriptletWrapper,
  extractHostnameAndDomain,
  isSiteExcepted,
  isYouTubeUrl,
  normalizeSiteHost,
  shouldRebuildCache,
} from './adblock';
import { shouldRunYouTubeFallback } from './youtubeFallback';

test('normalizeSiteHost normalizes URLs and bare hostnames', () => {
  assert.equal(normalizeSiteHost('https://www.Example.com/path?a=1'), 'example.com');
  assert.equal(normalizeSiteHost('sub.example.org:8080/page'), 'sub.example.org');
  assert.equal(normalizeSiteHost('ftp://example.com'), null);
  assert.equal(normalizeSiteHost('not a host'), null);
});

test('isSiteExcepted matches exact host and subdomains only', () => {
  assert.equal(isSiteExcepted('https://www.example.com/a', ['example.com']), true);
  assert.equal(isSiteExcepted('https://api.example.com/a', ['example.com']), true);
  assert.equal(isSiteExcepted('https://notexample.com/a', ['example.com']), false);
  assert.equal(isSiteExcepted('https://example.com/a', []), false);
});

test('isYouTubeUrl and shouldRunYouTubeFallback respect hostname and exceptions', () => {
  assert.equal(isYouTubeUrl('https://www.youtube.com/watch?v=1'), true);
  assert.equal(isYouTubeUrl('https://m.youtube.com/'), true);
  assert.equal(isYouTubeUrl('https://youtube.com.evil.example/'), false);

  assert.equal(
    shouldRunYouTubeFallback('https://www.youtube.com/watch?v=1', { enabled: true, exceptions: [] }),
    true
  );
  assert.equal(
    shouldRunYouTubeFallback('https://www.youtube.com/watch?v=1', { enabled: false, exceptions: [] }),
    false
  );
  assert.equal(
    shouldRunYouTubeFallback('https://www.youtube.com/watch?v=1', {
      enabled: true,
      exceptions: ['youtube.com'],
    }),
    false
  );
  assert.equal(
    shouldRunYouTubeFallback('https://example.com', { enabled: true, exceptions: [] }),
    false
  );
});

test('extractHostnameAndDomain handles multi-part TLDs and subdomains', () => {
  assert.deepEqual(extractHostnameAndDomain('https://www.youtube.com/watch'), {
    hostname: 'www.youtube.com',
    domain: 'youtube.com',
  });
  assert.deepEqual(extractHostnameAndDomain('https://news.bbc.co.uk/story'), {
    hostname: 'news.bbc.co.uk',
    domain: 'bbc.co.uk',
  });
  assert.equal(extractHostnameAndDomain('file:///C:/a.html'), null);
});

test('shouldRebuildCache enforces weekly TTL', () => {
  const now = 10_000_000_000;
  assert.equal(shouldRebuildCache(null, now), true);
  assert.equal(shouldRebuildCache(now - AIO_CLEAN_CACHE_TTL_MS + 1000, now), false);
  assert.equal(shouldRebuildCache(now - AIO_CLEAN_CACHE_TTL_MS, now), true);
});

test('buildEarlyScriptletWrapper produces idempotent wrapper for scriptlets', () => {
  assert.equal(buildEarlyScriptletWrapper([]), '');
  const wrapped = buildEarlyScriptletWrapper(['window.__x = 1;']);
  assert.equal(wrapped.includes('__aiotubeEarlyScriptlets'), true);
  assert.equal(wrapped.includes('window.__x = 1;'), true);
});
