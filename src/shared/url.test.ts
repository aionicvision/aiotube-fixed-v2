import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInternalUrl,
  getOriginFromUrl,
  isAllowedWebUrl,
  isBlockedWebNavigation,
  isExternalProtocol,
  parseInternalRoute,
  resolveAddressBarInput,
} from './url';
import { HOME_URL } from './types';

test('resolveAddressBarInput defaults empty input to YouTube home', () => {
  assert.equal(resolveAddressBarInput('   '), HOME_URL);
});

test('resolveAddressBarInput preserves explicit https and http URLs', () => {
  assert.equal(resolveAddressBarInput('https://www.youtube.com/watch?v=abc'), 'https://www.youtube.com/watch?v=abc');
  assert.equal(resolveAddressBarInput('http://example.com/path'), 'http://example.com/path');
});

test('resolveAddressBarInput upgrades bare domains to https and localhost to http', () => {
  assert.equal(resolveAddressBarInput('youtube.com'), 'https://youtube.com/');
  assert.equal(resolveAddressBarInput('localhost:3000'), 'http://localhost:3000/');
  assert.equal(resolveAddressBarInput('127.0.0.1:8080/test'), 'http://127.0.0.1:8080/test');
});

test('resolveAddressBarInput falls back to Google search for queries and dangerous schemes', () => {
  assert.equal(
    resolveAddressBarInput('cats playing piano'),
    'https://www.google.com/search?q=cats+playing+piano'
  );
  assert.equal(
    resolveAddressBarInput('javascript:alert(1)'),
    'https://www.google.com/search?q=javascript%3Aalert%281%29'
  );
  assert.equal(
    resolveAddressBarInput('file:///C:/Windows/win.ini'),
    'https://www.google.com/search?q=file%3A%2F%2F%2FC%3A%2FWindows%2Fwin.ini'
  );
});

test('internal routes parse and serialize cleanly', () => {
  assert.equal(buildInternalUrl('settings'), 'aiotube://app/settings');
  assert.equal(parseInternalRoute('aiotube://app/history'), 'history');
  assert.equal(parseInternalRoute('aiotube://app/unknown'), null);
  assert.equal(parseInternalRoute('https://aiotube.app/history'), null);
});

test('web navigation security guards block file/javascript/internal and detect external schemes', () => {
  assert.equal(isAllowedWebUrl('https://www.youtube.com'), true);
  assert.equal(isAllowedWebUrl('file:///etc/passwd'), false);
  assert.equal(isBlockedWebNavigation('file:///C:/secret.txt'), true);
  assert.equal(isBlockedWebNavigation('javascript:void(0)'), true);
  assert.equal(isBlockedWebNavigation('aiotube://app/settings'), true);
  assert.equal(isBlockedWebNavigation('https://example.com'), false);
  assert.equal(isExternalProtocol('mailto:test@example.com'), true);
  assert.equal(isExternalProtocol('file:///C:/a.txt'), false);
  assert.equal(isExternalProtocol('https://example.com'), false);
});

test('getOriginFromUrl returns origin only for http/https', () => {
  assert.equal(getOriginFromUrl('https://www.youtube.com/watch?v=123'), 'https://www.youtube.com');
  assert.equal(getOriginFromUrl('aiotube://app/settings'), null);
  assert.equal(getOriginFromUrl('file:///C:/test.html'), null);
});
