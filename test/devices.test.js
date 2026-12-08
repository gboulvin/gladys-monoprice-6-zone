import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  POWER_CHANGED_TRIGGER,
  SOURCE_CHANGED_TRIGGER,
  getZoneStatus,
  resetZoneStatus,
} from '../src/devices/zone.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeAmplifier, removeFakeAmplifier } from './fakeAmplifier.js';

const config = normalizeConfig({ host: '192.168.1.50', source_2: 'Turntable' });
let gladys;
let amp;

beforeEach(() => {
  gladys = createFakeGladys();
  amp = installFakeAmplifier();
  resetZoneStatus();
});
afterEach(removeFakeAmplifier);

const blueprintOf = (zone) => DEVICE_BLUEPRINTS.find((bp) => bp.zone === zone);
const featureOf = (device, type) => device.features.find((f) => f.type === type);

test('one device per zone, with unique external_ids', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, 6);
  assert.equal(new Set(devices.map((d) => d.external_id)).size, 6);
});

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does (prefixes, known
  // categories and types, columns NOT NULL such as min/max...).
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 6);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, config)) {
    assert.equal(device.features.length, 4, 'power, volume, mute, source');
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the source feature carries the source names of the config', () => {
  const [zone1] = buildDiscoveredDevices(gladys, config);
  const source = zone1.features.find((f) => f.name === 'Source');
  assert.equal(source.supported_options.length, 6);
  assert.deepEqual(source.supported_options[1], { value: 2, label: 'Turntable' });
});

test('every zone is polled once a minute', () => {
  for (const device of buildDiscoveredDevices(gladys, config)) {
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(device.should_poll, true);
  }
});

test('findBlueprintByDevice routes an external_id to its zone', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(findBlueprintByDevice(gladys, { external_id: bp.deviceExternalId(gladys) }), bp);
  }
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('the poller reads a zone at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const pollDevice = createPoller();
  const device = { external_id: blueprintOf(11).deviceExternalId(gladys) };
  const everyFiveMinutes = normalizeConfig({ host: 'amp', poll_frequency: 300 });

  assert.equal(await pollDevice(gladys, device, everyFiveMinutes), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(gladys, device, everyFiveMinutes), false);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(gladys, device, everyFiveMinutes), true);
});

test('the poller retries a failed read at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const pollDevice = createPoller();
  const device = { external_id: blueprintOf(11).deviceExternalId(gladys) };
  amp.fail = true;
  await assert.rejects(pollDevice(gladys, device, config), /ECONNREFUSED/);
  amp.fail = false;
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, device, config), true);
});

test('onPoll publishes the four states of the zone', async () => {
  amp.zones.get(12).power = 1;
  amp.zones.get(12).volume = 19;
  amp.zones.get(12).source = 4;
  await blueprintOf(12).onPoll(gladys, config);
  const ids = gladys.externalIds('zone', '12');
  assert.equal(gladys.fake.lastState(ids.feature('power')), 1);
  assert.equal(gladys.fake.lastState(ids.feature('mute')), 0);
  assert.equal(gladys.fake.lastState(ids.feature('volume')), 50);
  assert.equal(gladys.fake.lastState(ids.feature('source')), 4);
});

test('the first read fires no scene event, a later change does', async () => {
  const bp = blueprintOf(11);
  await bp.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'a first read is no change');

  amp.zones.get(11).power = 1;
  amp.zones.get(11).source = 2;
  await bp.onPoll(gladys, config);
  const events = gladys.fake.sceneEvents;
  assert.deepEqual(events.map((e) => e.key).sort(), [
    POWER_CHANGED_TRIGGER,
    SOURCE_CHANGED_TRIGGER,
  ]);
  const power = events.find((e) => e.key === POWER_CHANGED_TRIGGER).data;
  assert.equal(power.power, 'on');
  assert.equal(power.device, bp.deviceExternalId(gladys));
  assert.equal(power.zone, 'Zone 1');
  const source = events.find((e) => e.key === SOURCE_CHANGED_TRIGGER).data;
  assert.equal(source.source, 2);
  assert.equal(source.source_name, 'Turntable');

  await bp.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 2, 'no change, no event');
});

test('a widget refresh is requested when a zone changes', async () => {
  const bp = blueprintOf(11);
  await bp.onPoll(gladys, config);
  const before = gladys.fake.widgetRefreshes.length;
  await bp.onPoll(gladys, config);
  assert.equal(gladys.fake.widgetRefreshes.length, before, 'unchanged');
  amp.zones.get(11).mute = 1;
  await bp.onPoll(gladys, config);
  assert.equal(gladys.fake.widgetRefreshes.at(-1), 'zones_overview');
});

test('onSetValue drives power, mute, volume and source, and publishes the result', async () => {
  const bp = blueprintOf(13);
  const device = buildDiscoveredDevices(gladys, config)[2];
  const set = (type, value) =>
    bp.onSetValue(gladys, { feature: featureOf(device, type), value, config });

  await set('binary', 1);
  await set('volume-mute', 1);
  await set('volume', 50);
  await set('source', 3);
  assert.deepEqual(amp.zones.get(13), { power: 1, mute: 1, volume: 19, source: 3 });
  assert.deepEqual(
    amp.sent.filter((s) => s.startsWith('<')),
    ['<13PR01\r', '<13MU01\r', '<13VO19\r', '<13CH03\r'],
  );
  assert.equal(gladys.fake.lastState(featureOf(device, 'source').external_id), 3);
  assert.equal(getZoneStatus(13).power, true);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'our own commands fire no scene event');
});

test('onSetValue rejects a feature it does not control', async () => {
  await assert.rejects(
    blueprintOf(11).onSetValue(gladys, { feature: { external_id: 'x' }, value: 1, config }),
    /not controllable/,
  );
});

test('a command fails clearly when the amplifier is unreachable', async () => {
  amp.fail = true;
  const device = buildDiscoveredDevices(gladys, config)[0];
  await assert.rejects(
    blueprintOf(11).onSetValue(gladys, { feature: featureOf(device, 'binary'), value: 1, config }),
    /ECONNREFUSED/,
  );
});
