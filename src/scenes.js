// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Each one is
// declared in the manifest `scene_actions` field and handled here, keyed by the
// same `key`; index.js registers every entry with `gladys.onSceneAction`.
//
// Fields arrive RESOLVED (variables substituted, defaults applied). A handler
// resolves the declared `outputs` and throws to fail this action only. Scene
// TRIGGERS are fired by the zones themselves (src/devices/zone.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { findBlueprintByDevice } from './devices/index.js';
import { commandZone } from './devices/zone.js';
import { ZONES, percentToVolume, volumeToPercent } from './monoprice.js';

const logger = createLogger({ name: 'scenes' });

function zoneOf(gladys, externalId) {
  const blueprint = findBlueprintByDevice(gladys, { external_id: externalId });
  if (!blueprint) {
    throw new Error(`Unknown zone device: ${externalId}`);
  }
  return blueprint.zone;
}

export const SCENE_ACTIONS = {
  async set_zone_source(gladys, { fields, config }) {
    logger.info(`Scene action set_zone_source <- ${fields.device}`);
    const status = await commandZone(
      gladys,
      config,
      zoneOf(gladys, fields.device),
      'source',
      Number(fields.source),
    );
    return { source: status.source };
  },

  async set_zone_volume(gladys, { fields, config }) {
    logger.info(`Scene action set_zone_volume <- ${fields.device}`);
    const status = await commandZone(
      gladys,
      config,
      zoneOf(gladys, fields.device),
      'volume',
      percentToVolume(fields.volume),
    );
    return { volume: volumeToPercent(status.volume) };
  },

  async set_zone_power(gladys, { fields, config }) {
    logger.info(`Scene action set_zone_power <- ${fields.device}`);
    const status = await commandZone(
      gladys,
      config,
      zoneOf(gladys, fields.device),
      'power',
      fields.power === 'on',
    );
    return { power: status.power };
  },

  async all_zones_off(gladys, { config }) {
    logger.info('Scene action all_zones_off');
    let count = 0;
    for (const zone of ZONES) {
      await commandZone(gladys, config, zone, 'power', false);
      count += 1;
    }
    return { zones_off: count };
  },
};
