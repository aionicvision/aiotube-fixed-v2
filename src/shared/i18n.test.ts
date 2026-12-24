import test from 'node:test';
import assert from 'node:assert/strict';
import { DICTIONARIES, formatMessage, getDirection, getTranslations } from './i18n';

test('getDirection maps Persian to rtl and English to ltr', () => {
  assert.equal(getDirection('fa'), 'rtl');
  assert.equal(getDirection('en'), 'ltr');
});

test('EN and FA dictionaries have identical non-empty keys', () => {
  const enKeys = Object.keys(DICTIONARIES.en).sort();
  const faKeys = Object.keys(DICTIONARIES.fa).sort();
  assert.deepEqual(faKeys, enKeys);

  for (const key of enKeys as Array<keyof typeof DICTIONARIES.en>) {
    assert.ok(DICTIONARIES.en[key].trim().length > 0, `Empty EN string for key "${key}"`);
    assert.ok(DICTIONARIES.fa[key].trim().length > 0, `Empty FA string for key "${key}"`);
  }
});

test('getTranslations returns exact dictionary and falls back to EN', () => {
  assert.equal(getTranslations('en'), DICTIONARIES.en);
  assert.equal(getTranslations('fa'), DICTIONARIES.fa);
  assert.equal(getTranslations('xx' as 'en'), DICTIONARIES.en);
});

test('required disclosure strings stay intact', () => {
  assert.equal(
    DICTIONARIES.en.aioNetVpnDisclaimer,
    'AIO Net does not hide your IP address. It is not a VPN.'
  );
  assert.equal(
    DICTIONARIES.en.dangerousSiteDisclaimer,
    'This is basic protection, not Google Safe Browsing.'
  );
});

test('formatMessage interpolates known placeholders and preserves unknown ones', () => {
  assert.equal(
    formatMessage('Version {version} ({percent}%)', { version: '1.2.3', percent: 45 }),
    'Version 1.2.3 (45%)'
  );
  assert.equal(formatMessage('Hello {name} {missing}', { name: 'aiotube' }), 'Hello aiotube {missing}');
});
