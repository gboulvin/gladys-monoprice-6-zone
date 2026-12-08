import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { refreshAllZones, resetZoneStatus } from '../src/devices/zone.js';
import { ZONES_OVERVIEW_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeAmplifier, removeFakeAmplifier } from './fakeAmplifier.js';

const config = normalizeConfig({ host: '192.168.1.50', source_3: 'Radio' });
const widget = WIDGETS[ZONES_OVERVIEW_WIDGET];
let gladys;
let amp;

beforeEach(() => {
  gladys = createFakeGladys();
  amp = installFakeAmplifier();
  resetZoneStatus();
});
afterEach(removeFakeAmplifier);

const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });
const rows = (content) => content.components.find((c) => c.type === 'status').items;

test('the content is rendered exactly as sent', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await refreshAllZones(gladys, config);
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('zones not read yet show as unknown', async () => {
  const items = rows(await getContent());
  assert.equal(items.length, 6);
  assert.equal(items[0].value.en, 'Unknown');
});

test('rows show off zones, and source and volume of the zones that are on', async () => {
  Object.assign(amp.zones.get(12), { power: 1, source: 3, volume: 19 });
  Object.assign(amp.zones.get(13), { power: 1, mute: 1 });
  await refreshAllZones(gladys, config);
  const items = rows(await getContent());
  assert.equal(items[0].value.en, 'Off');
  assert.equal(items[1].value, 'Radio · 50 %');
  assert.equal(items[1].color, 'success');
  assert.match(items[2].value, /mute/);
});

test('the all-off button switches every zone off and answers a short toast', async () => {
  for (const z of amp.zones.values()) {
    z.power = 1;
  }
  const buttons = (await getContent()).components.filter((c) => c.type === 'button' && c.action);
  assert.equal(buttons.length, 1);
  const message = await widget.action(gladys, {
    actionKey: buttons[0].action.key,
    params: buttons[0].action.params ?? {},
    settings: {},
    config,
  });
  assert.ok(message.en && message.en.length <= 200);
  assert.ok([...amp.zones.values()].every((z) => z.power === 0));
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
