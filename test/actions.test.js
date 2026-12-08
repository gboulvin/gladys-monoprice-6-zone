import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ACTIONS } from '../src/actions.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeAmplifier, removeFakeAmplifier } from './fakeAmplifier.js';

const config = normalizeConfig({ host: '192.168.1.50' });
let gladys;
let amp;
beforeEach(() => {
  gladys = createFakeGladys();
  amp = installFakeAmplifier();
});
afterEach(removeFakeAmplifier);

test('test_connection answers in four languages when the amplifier replies', async () => {
  const message = await ACTIONS.test_connection(gladys, { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /6/);
  }
});

test('test_connection fails with a readable message otherwise', async () => {
  amp.fail = true;
  await assert.rejects(ACTIONS.test_connection(gladys, { config }), /Cannot reach the amplifier/);
});

test('refresh_zones publishes every zone', async () => {
  amp.zones.get(15).source = 6;
  const message = await ACTIONS.refresh_zones(gladys, { config });
  assert.match(message.en, /6 zones/);
  assert.equal(gladys.fake.lastState(gladys.externalIds('zone', '15').feature('source')), 6);
});
