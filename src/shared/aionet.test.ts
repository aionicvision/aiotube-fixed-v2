import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEngineArgs, buildProxyConfig, parseEngineLine } from './aionet';

test('buildEngineArgs and buildProxyConfig produce exact expected values', () => {
  assert.deepEqual(buildEngineArgs(17890), [
    '--listen',
    '127.0.0.1',
    '--port',
    '17890',
    '--auto',
    '--doh',
  ]);
  assert.deepEqual(buildProxyConfig(17895), {
    proxyRules: 'socks5://127.0.0.1:17895',
    proxyBypassRules: '<local>',
  });
});

test('parseEngineLine parses known JSON event types and validates ready port', () => {
  assert.deepEqual(parseEngineLine('{"type":"ready","port":17890}'), {
    type: 'ready',
    port: 17890,
  });
  assert.equal(parseEngineLine('{"type":"ready","port":"bad"}'), null);
  assert.equal(parseEngineLine('{"type":"ready","port":70000}'), null);
  assert.deepEqual(parseEngineLine('{"type":"stopped"}'), { type: 'stopped' });
  assert.deepEqual(parseEngineLine('{"type":"error","message":"bind failed"}'), {
    type: 'error',
    message: 'bind failed',
  });
  assert.equal(parseEngineLine('{"type":"stats","bypass":4}')?.type, 'stats');
  assert.equal(parseEngineLine('{"type":"bypass"}')?.type, 'bypass');
  assert.equal(parseEngineLine('{"type":"blocked"}')?.type, 'blocked');
  assert.equal(parseEngineLine('{"type":"cut"}')?.type, 'cut');
});

test('parseEngineLine safely ignores unknown types, empty lines, and malformed JSON', () => {
  assert.equal(parseEngineLine(''), null);
  assert.equal(parseEngineLine('not-json'), null);
  assert.equal(parseEngineLine('[]'), null);
  assert.equal(parseEngineLine('{"type":"future_event","foo":1}'), null);
});
