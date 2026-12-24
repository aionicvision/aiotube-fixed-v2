import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInternalCsp,
  isTrustedChromeSenderUrl,
  sanitizeChromeWebStoreUserAgent,
  sanitizeFilename,
  sanitizeUserAgent,
} from './security';
import {
  assertOrigin,
  assertOverlayInsets,
  assertSafeBookmarkUrl,
  sanitizeSettingsPatch,
} from './validation';

test('sanitizeUserAgent removes only aiotube token and preserves Electron token', () => {
  const input =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) aiotube/0.1.0 Chrome/140.0.0.0 Electron/45.8.2 Safari/537.36';
  const result = sanitizeUserAgent(input);
  assert.equal(result.includes('aiotube/'), false);
  assert.equal(result.includes('Electron/45.8.2'), true);
  assert.equal(result.includes('Chrome/140.0.0.0'), true);
  assert.equal(result.includes('  '), false);
});

test('sanitizeChromeWebStoreUserAgent removes aiotube and Electron tokens for Chrome Web Store only', () => {
  const input =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) aiotube/0.1.0 Chrome/140.0.0.0 Electron/45.8.2 Safari/537.36';
  const result = sanitizeChromeWebStoreUserAgent(input);
  assert.equal(result.includes('aiotube/'), false);
  assert.equal(result.includes('Electron/'), false);
  assert.equal(result.includes('Chrome/140.0.0.0'), true);
  assert.equal(result.includes('  '), false);
});

test('buildInternalCsp enforces strict policies in production', () => {
  const csp = buildInternalCsp(false);
  assert.equal(csp.includes("default-src 'self'"), true);
  assert.equal(csp.includes("script-src 'self'"), true);
  assert.equal(csp.includes("object-src 'none'"), true);
  assert.equal(csp.includes("frame-src 'none'"), true);
  assert.equal(csp.includes("connect-src 'none'"), true);
  assert.equal(csp.includes('crx:'), true);
});

test('isTrustedChromeSenderUrl accepts bundled index.html and rejects web origins', () => {
  assert.equal(
    isTrustedChromeSenderUrl('file:///C:/Users/me/AppData/Local/aiotube/resources/app.asar/out/renderer/index.html'),
    true
  );
  assert.equal(isTrustedChromeSenderUrl('https://www.youtube.com'), false);
  assert.equal(isTrustedChromeSenderUrl('file:///C:/Users/me/Downloads/evil.html'), false);
  assert.equal(
    isTrustedChromeSenderUrl('http://localhost:5173/index.html', 'http://localhost:5173'),
    true
  );
});

test('sanitizeFilename strips invalid Windows path characters', () => {
  assert.equal(sanitizeFilename('video<>:"/\\|?*.mp4...'), 'video_________.mp4');
  assert.equal(sanitizeFilename('   '), 'download');
});

test('IPC validators enforce safe types and bounds', () => {
  assert.deepEqual(assertOverlayInsets({ top: 88.4, bottom: 0, hidden: false }), {
    top: 88,
    bottom: 0,
    hidden: false,
  });
  assert.equal(assertOverlayInsets({ top: -1, bottom: 0, hidden: false }), null);
  assert.equal(assertOverlayInsets({ top: 100, bottom: 0, hidden: 'no' }), null);

  assert.equal(assertSafeBookmarkUrl('https://www.youtube.com'), 'https://www.youtube.com');
  assert.equal(assertSafeBookmarkUrl('javascript:alert(1)'), null);

  assert.equal(assertOrigin('https://www.youtube.com'), 'https://www.youtube.com');
  assert.equal(assertOrigin('https://www.youtube.com/path'), null);

  assert.deepEqual(
    sanitizeSettingsPatch({
      theme: 'light',
      language: 'fa',
      showBookmarksBar: false,
      homeUrl: 'javascript:evil()',
      unknownKey: 'drop-me',
    }),
    { theme: 'light', language: 'fa', showBookmarksBar: false }
  );

  assert.deepEqual(sanitizeSettingsPatch({ language: 'de' }), {});
  assert.deepEqual(sanitizeSettingsPatch({ language: 'en' }), { language: 'en' });
});
