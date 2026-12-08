// -----------------------------------------------------------------------------
// Device type: ZONE. The amplifier has six independent zones, each one a Gladys
// device with power, volume, mute and source.
//
// The state of every zone is kept in memory: it feeds the scene triggers (a
// change seen between two reads) and the dashboard widget.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { sourceName } from '../config.js';
import {
  SOURCES,
  ZONES,
  percentToVolume,
  readZones,
  volumeToPercent,
  writeZone,
} from '../monoprice.js';

const DEVICE_TYPE = 'zone';
const logger = createLogger({ name: DEVICE_TYPE });

const FEATURE = { POWER: 'power', VOLUME: 'volume', MUTE: 'mute', SOURCE: 'source' };

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const POWER_CHANGED_TRIGGER = 'zone_power_changed';
export const SOURCE_CHANGED_TRIGGER = 'zone_source_changed';

// Key of the dashboard widget showing the zones (see src/widgets.js).
export const WIDGET_KEY = 'zones_overview';

// Last status read for each zone number.
const lastStatus = new Map();
export const getZoneStatus = (zone) => lastStatus.get(zone);
export const resetZoneStatus = () => lastStatus.clear();

const zoneLabel = (zone) => `Zone ${zone % 10}`;

function statesOf(ids, status) {
  return [
    { device_feature_external_id: ids.feature(FEATURE.POWER), state: status.power ? 1 : 0 },
    { device_feature_external_id: ids.feature(FEATURE.MUTE), state: status.mute ? 1 : 0 },
    {
      device_feature_external_id: ids.feature(FEATURE.VOLUME),
      state: volumeToPercent(status.volume),
    },
    { device_feature_external_id: ids.feature(FEATURE.SOURCE), state: status.source },
  ];
}

/**
 * Record a fresh status, publish it and fire the scene triggers for what
 * changed since the previous read. A first read is no change: restarting the
 * integration must not wake every scene.
 */
async function applyStatus(gladys, config, status, { fireEvents }) {
  const ids = gladys.externalIds(DEVICE_TYPE, String(status.zone));
  const before = lastStatus.get(status.zone);
  lastStatus.set(status.zone, status);
  if (JSON.stringify(before) !== JSON.stringify(status)) {
    // The widget rows are computed: nudge it instead of waiting for its TTL.
    gladys.requestWidgetRefresh(WIDGET_KEY);
  }
  await gladys.publishChangedStates(statesOf(ids, status), { heartbeat: 30 * 60 * 1000 });
  if (!fireEvents || !before) {
    return;
  }
  const common = {
    device: ids.device,
    zone: zoneLabel(status.zone),
    volume: volumeToPercent(status.volume),
  };
  if (before.power !== status.power) {
    await gladys.publishSceneEvent(POWER_CHANGED_TRIGGER, {
      ...common,
      power: status.power ? 'on' : 'off',
    });
  }
  if (before.source !== status.source) {
    await gladys.publishSceneEvent(SOURCE_CHANGED_TRIGGER, {
      ...common,
      source: status.source,
      source_name: sourceName(config, status.source),
    });
  }
}

/**
 * Run a command on a zone and publish the status the amplifier reports back.
 * Used by Gladys commands and by the scene actions; no trigger is fired for a
 * change we made ourselves.
 */
export async function commandZone(gladys, config, zone, kind, value) {
  const status = await writeZone(config, zone, kind, value);
  await applyStatus(gladys, config, status, { fireEvents: false });
  return status;
}

/** Read every zone at once and publish them (used by the refresh action). */
export async function refreshAllZones(gladys, config) {
  const statuses = await readZones(config);
  for (const status of statuses.values()) {
    await applyStatus(gladys, config, status, { fireEvents: true });
  }
  return statuses;
}

function createZoneBlueprint(zone) {
  const platformId = String(zone);
  return {
    key: `${DEVICE_TYPE}-${zone}`,
    zone,

    // Scene triggers this device fires (checked against the manifest by the tests).
    sceneTriggers: [POWER_CHANGED_TRIGGER, SOURCE_CHANGED_TRIGGER],

    deviceExternalId(gladys) {
      return gladys.externalIds(DEVICE_TYPE, platformId).device;
    },

    buildDevice(gladys, config) {
      const ids = gladys.externalIds(DEVICE_TYPE, platformId);
      const feature = (name, key, type, extra) => ({
        name,
        external_id: ids.feature(key),
        category: DEVICE_FEATURE_CATEGORIES.TELEVISION,
        type,
        read_only: false,
        has_feedback: true,
        keep_history: false,
        ...extra,
      });
      return {
        name: `Monoprice ${zoneLabel(zone)}`,
        external_id: ids.device,
        should_poll: true,
        poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
        features: [
          feature('Power', FEATURE.POWER, DEVICE_FEATURE_TYPES.TELEVISION.BINARY, {
            min: 0,
            max: 1,
          }),
          feature('Volume', FEATURE.VOLUME, DEVICE_FEATURE_TYPES.TELEVISION.VOLUME, {
            unit: DEVICE_FEATURE_UNITS.PERCENT,
            min: 0,
            max: 100,
          }),
          feature('Mute', FEATURE.MUTE, DEVICE_FEATURE_TYPES.TELEVISION.VOLUME_MUTE, {
            min: 0,
            max: 1,
          }),
          feature('Source', FEATURE.SOURCE, DEVICE_FEATURE_TYPES.TELEVISION.SOURCE, {
            min: 1,
            max: SOURCES.length,
            supported_options: SOURCES.map((source) => ({
              value: source,
              label: sourceName(config, source),
            })),
          }),
        ],
      };
    },

    async onSetValue(gladys, { feature, value, config }) {
      const ids = gladys.externalIds(DEVICE_TYPE, platformId);
      switch (feature.external_id) {
        case ids.feature(FEATURE.POWER):
          return commandZone(gladys, config, zone, 'power', value === 1);
        case ids.feature(FEATURE.MUTE):
          return commandZone(gladys, config, zone, 'mute', value === 1);
        case ids.feature(FEATURE.VOLUME):
          return commandZone(gladys, config, zone, 'volume', percentToVolume(value));
        case ids.feature(FEATURE.SOURCE):
          return commandZone(gladys, config, zone, 'source', Number(value));
        default:
          throw new Error(`Feature not controllable: ${feature.external_id}`);
      }
    },

    async onPoll(gladys, config) {
      const status = (await readZones(config, [zone])).get(zone);
      if (!status) {
        throw new Error(`No status received for zone ${zone}`);
      }
      logger.debug(`Zone ${zone} read`);
      await applyStatus(gladys, config, status, { fireEvents: true });
    },
  };
}

export const zoneBlueprints = ZONES.map(createZoneBlueprint);
