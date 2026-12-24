import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExtensionInstallMessage,
  createInitialExtensionsState,
  formatPermissionList,
  isChromeWebStoreUrl,
  parseExtensionIdOrUrl,
} from './extensions';

const DARK_READER_ID = 'eimadpbcbfnmbkopoojfekhnkhdbieeh';

test('isChromeWebStoreUrl matches strictly https://chromewebstore.google.com', () => {
  assert.equal(isChromeWebStoreUrl('https://chromewebstore.google.com/'), true);
  assert.equal(
    isChromeWebStoreUrl(`https://chromewebstore.google.com/detail/dark-reader/${DARK_READER_ID}`),
    true
  );
  assert.equal(isChromeWebStoreUrl('http://chromewebstore.google.com/'), false);
  assert.equal(isChromeWebStoreUrl('https://accounts.google.com/'), false);
  assert.equal(isChromeWebStoreUrl('https://chromewebstore.google.com.evil.com/'), false);
  assert.equal(isChromeWebStoreUrl('not-a-url'), false);
});

test('parseExtensionIdOrUrl accepts bare 32-char IDs and store detail URLs', () => {
  assert.equal(parseExtensionIdOrUrl(DARK_READER_ID), DARK_READER_ID);
  assert.equal(parseExtensionIdOrUrl(`  ${DARK_READER_ID.toUpperCase()}  `), DARK_READER_ID);
  assert.equal(
    parseExtensionIdOrUrl(`https://chromewebstore.google.com/detail/dark-reader/${DARK_READER_ID}`),
    DARK_READER_ID
  );
  assert.equal(
    parseExtensionIdOrUrl(`https://chrome.google.com/webstore/detail/dark-reader/${DARK_READER_ID}`),
    DARK_READER_ID
  );
  assert.equal(parseExtensionIdOrUrl('https://example.com/detail/' + DARK_READER_ID), null);
  assert.equal(parseExtensionIdOrUrl('invalid-id'), null);
  assert.equal(parseExtensionIdOrUrl('zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz'), null);
});

test('formatPermissionList deduplicates and trims permission entries', () => {
  assert.deepEqual(
    formatPermissionList([' storage ', 'tabs', ''], ['tabs', 'https://*/*']),
    ['storage', 'tabs', 'https://*/*']
  );
});

test('buildExtensionInstallMessage includes name, permissions, and password warning', () => {
  const copy = buildExtensionInstallMessage('Dark Reader', '4.9.90', ['storage', '<all_urls>']);
  assert.equal(copy.message, 'Install extension "Dark Reader (4.9.90)"?');
  assert.equal(copy.detail.includes('passwords'), true);
  assert.equal(copy.detail.includes('• storage'), true);
  assert.equal(copy.detail.includes('• <all_urls>'), true);

  const empty = buildExtensionInstallMessage('Simple Ext', undefined, []);
  assert.equal(empty.message, 'Install extension "Simple Ext"?');
  assert.equal(empty.detail.includes('No special permissions'), true);
});

test('createInitialExtensionsState copies disabledIds cleanly', () => {
  const src = [DARK_READER_ID];
  const state = createInitialExtensionsState(src);
  src.push('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  assert.equal(state.available, false);
  assert.equal(state.updating, false);
  assert.deepEqual(state.extensions, []);
  assert.deepEqual(state.disabledIds, [DARK_READER_ID]);
});
