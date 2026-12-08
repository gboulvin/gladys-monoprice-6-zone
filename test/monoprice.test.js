import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCommand,
  exchange,
  parseStatus,
  percentToVolume,
  readZones,
  volumeToPercent,
  writeZone,
} from '../src/monoprice.js';
import { installFakeAmplifier, removeFakeAmplifier } from './fakeAmplifier.js';
import { normalizeConfig } from '../src/config.js';

afterEach(removeFakeAmplifier);

const config = normalizeConfig({ host: '192.168.1.50', port: 4999 });

test('parseStatus reads power, mute, volume and source of a zone', () => {
  const status = parseStatus('\r\n#>1200010100200707100300\r\n#');
  assert.deepEqual(status, { zone: 12, power: true, mute: true, volume: 20, source: 3 });
});

test('parseStatus returns null when there is no status', () => {
  assert.equal(parseStatus('\r\n#'), null);
});

test('buildCommand builds the protocol frames', () => {
  assert.equal(buildCommand(11, 'power', true), '<11PR01\r');
  assert.equal(buildCommand(12, 'power', false), '<12PR00\r');
  assert.equal(buildCommand(13, 'mute', true), '<13MU01\r');
  assert.equal(buildCommand(14, 'volume', 7), '<14VO07\r');
  assert.equal(buildCommand(16, 'source', 6), '<16CH06\r');
});

test('buildCommand refuses values the amplifier would reject', () => {
  assert.throws(() => buildCommand(21, 'power', true), /Unknown zone/);
  assert.throws(() => buildCommand(11, 'volume', 39), /Volume/);
  assert.throws(() => buildCommand(11, 'volume', 1.5), /Volume/);
  assert.throws(() => buildCommand(11, 'source', 7), /Source/);
  assert.throws(() => buildCommand(11, 'bass', 1), /Unknown command/);
});

test('volume converts between the 0-38 scale and percent', () => {
  assert.equal(percentToVolume(0), 0);
  assert.equal(percentToVolume(100), 38);
  assert.equal(percentToVolume(150), 38, 'clamped');
  assert.equal(volumeToPercent(38), 100);
  assert.equal(volumeToPercent(19), 50);
});

test('readZones queries each zone and returns them by number', async () => {
  const amp = installFakeAmplifier({ 13: { power: 1, source: 4, volume: 30 } });
  const zones = await readZones(config);
  assert.equal(zones.size, 6);
  assert.deepEqual(zones.get(13), { zone: 13, power: true, mute: false, volume: 30, source: 4 });
  assert.equal(amp.connections, 1, 'one connection for all the zones');
});

test('writeZone sends the command and reads the zone back', async () => {
  const amp = installFakeAmplifier();
  const status = await writeZone(config, 12, 'source', 5);
  assert.deepEqual(amp.sent, ['<12CH05\r', '?12\r']);
  assert.equal(status.source, 5);
});

test('exchange rejects without an address, without touching the network', async () => {
  const amp = installFakeAmplifier();
  await assert.rejects(exchange(normalizeConfig(), ['?11\r']), /No amplifier address/);
  assert.equal(amp.connections, 0);
});

test('exchange rejects on a connection error', async () => {
  const amp = installFakeAmplifier();
  amp.fail = true;
  await assert.rejects(readZones(config, [11]), /ECONNREFUSED/);
});

test('exchange rejects when the amplifier stays silent', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const amp = installFakeAmplifier();
  amp.mute = true;
  const pending = assert.rejects(readZones(config, [11]), /did not answer/);
  t.mock.timers.tick(3000);
  await pending;
});
