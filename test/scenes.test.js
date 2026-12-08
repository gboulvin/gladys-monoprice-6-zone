import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_BLUEPRINTS } from '../src/devices/index.js';
import { POWER_CHANGED_TRIGGER, SOURCE_CHANGED_TRIGGER } from '../src/devices/zone.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeAmplifier, removeFakeAmplifier } from './fakeAmplifier.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ host: '192.168.1.50' });
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

let gladys;
let amp;
beforeEach(() => {
  gladys = createFakeGladys();
  amp = installFakeAmplifier();
});
afterEach(removeFakeAmplifier);

const zoneId = (zone) => DEVICE_BLUEPRINTS.find((bp) => bp.zone === zone).deviceExternalId(gladys);

function assertDeclaredOutputs(key, outputs) {
  const declared = keysOf(declarationOf('scene_actions', key).outputs);
  for (const output of Object.keys(outputs)) {
    assert.ok(declared.includes(output), `output "${output}" is not declared`);
  }
}

test('set_zone_source selects the input and returns it', async () => {
  const outputs = await SCENE_ACTIONS.set_zone_source(gladys, {
    fields: { device: zoneId(14), source: '5' },
    config,
  });
  assert.deepEqual(outputs, { source: 5 });
  assert.equal(amp.zones.get(14).source, 5);
  assertDeclaredOutputs('set_zone_source', outputs);
});

test('set_zone_volume sets the volume in percent', async () => {
  const outputs = await SCENE_ACTIONS.set_zone_volume(gladys, {
    fields: { device: zoneId(11), volume: 50 },
    config,
  });
  assert.equal(amp.zones.get(11).volume, 19);
  assert.deepEqual(outputs, { volume: 50 });
  assertDeclaredOutputs('set_zone_volume', outputs);
});

test('set_zone_power switches a zone on and off', async () => {
  const on = await SCENE_ACTIONS.set_zone_power(gladys, {
    fields: { device: zoneId(12), power: 'on' },
    config,
  });
  assert.deepEqual(on, { power: true });
  assert.equal(amp.zones.get(12).power, 1);
  const off = await SCENE_ACTIONS.set_zone_power(gladys, {
    fields: { device: zoneId(12), power: 'off' },
    config,
  });
  assert.deepEqual(off, { power: false });
  assertDeclaredOutputs('set_zone_power', off);
});

test('all_zones_off switches the six zones off', async () => {
  for (const z of amp.zones.values()) {
    z.power = 1;
  }
  const outputs = await SCENE_ACTIONS.all_zones_off(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { zones_off: 6 });
  assert.ok([...amp.zones.values()].every((z) => z.power === 0));
  assertDeclaredOutputs('all_zones_off', outputs);
});

test('a scene action on an unknown device fails that action', async () => {
  await assert.rejects(
    SCENE_ACTIONS.set_zone_power(gladys, { fields: { device: 'nope', power: 'on' }, config }),
    /Unknown zone device/,
  );
});

test('a scene action fails when the amplifier is unreachable', async () => {
  amp.fail = true;
  await assert.rejects(
    SCENE_ACTIONS.set_zone_power(gladys, { fields: { device: zoneId(11), power: 'on' }, config }),
    /ECONNREFUSED/,
  );
});

test('the trigger data only carries keys the triggers declare, with valid filter values', async () => {
  const bp = DEVICE_BLUEPRINTS[0];
  await bp.onPoll(gladys, config);
  amp.zones.get(11).power = 1;
  amp.zones.get(11).source = 6;
  await bp.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    assert.ok([POWER_CHANGED_TRIGGER, SOURCE_CHANGED_TRIGGER].includes(key));
    const trigger = declarationOf('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.ok(value === null || typeof value !== 'object');
    }
    for (const field of trigger.fields.filter((f) => f.options)) {
      const values = field.options.map((o) => String(o.value));
      assert.ok(values.includes(String(data[field.key])), `${key}: ${field.key} not an option`);
    }
  }
});
