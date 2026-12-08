import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, sourceName } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  const config = normalizeConfig();
  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    assert.equal(config[key], value);
  }
});

test('normalizeConfig keeps user values and trims the address', () => {
  const config = normalizeConfig({ host: ' 10.0.0.5 ', port: 23 });
  assert.equal(config.host, '10.0.0.5');
  assert.equal(config.port, 23);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ port: '4999', poll_frequency: '600' });
  assert.equal(config.port, 4999);
  assert.equal(config.poll_frequency, 600);
});

test('sources get a default name, unless the user named them', () => {
  const config = normalizeConfig({ source_2: ' Turntable ', source_3: '' });
  assert.equal(sourceName(config, 1), 'Source 1');
  assert.equal(sourceName(config, 2), 'Turntable');
  assert.equal(sourceName(config, 3), 'Source 3');
});
