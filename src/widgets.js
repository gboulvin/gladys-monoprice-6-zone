// -----------------------------------------------------------------------------
// Dashboard widget: an overview of the six zones (power, source, volume) and a
// shortcut to switch everything off. The content is declarative: the core
// renders it with its own theme and translations.
//
// The rows come from the zone states kept in memory by src/devices/zone.js,
// which nudges the widget whenever one changes (see refreshWidgets for the
// (re)connection case).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { sourceName } from './config.js';
import { WIDGET_KEY, commandZone, getZoneStatus } from './devices/zone.js';
import { ZONES, volumeToPercent } from './monoprice.js';

const logger = createLogger({ name: 'widgets' });

export const ZONES_OVERVIEW_WIDGET = WIDGET_KEY;

const ACTIONS = { ALL_OFF: 'all_off' };

const OFF = { en: 'Off', fr: 'Éteinte', de: 'Aus', es: 'Apagada' };
const UNKNOWN = { en: 'Unknown', fr: 'Inconnue', de: 'Unbekannt', es: 'Desconocida' };

function zoneRow(config, zone) {
  const status = getZoneStatus(zone);
  const label = {
    en: `Zone ${zone % 10}`,
    fr: `Zone ${zone % 10}`,
    de: `Zone ${zone % 10}`,
    es: `Zona ${zone % 10}`,
  };
  if (!status) {
    return { label, icon: 'speaker', value: UNKNOWN, color: WIDGET_COLORS.NEUTRAL };
  }
  if (!status.power) {
    return { label, icon: 'speaker', value: OFF, color: WIDGET_COLORS.NEUTRAL };
  }
  const volume = status.mute ? 'mute' : `${volumeToPercent(status.volume)} %`;
  return {
    label,
    icon: 'speaker',
    value: `${sourceName(config, status.source)} · ${volume}`,
    color: WIDGET_COLORS.SUCCESS,
  };
}

export const WIDGETS = {
  [ZONES_OVERVIEW_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${ZONES_OVERVIEW_WIDGET}`);
      return {
        ttl_seconds: 300,
        components: [
          { type: 'status', items: ZONES.map((zone) => zoneRow(config, zone)) },
          {
            type: 'button',
            label: {
              en: 'All zones off',
              fr: 'Tout éteindre',
              de: 'Alle Zonen ausschalten',
              es: 'Apagar todas las zonas',
            },
            icon: 'power',
            style: 'secondary',
            action: { key: ACTIONS.ALL_OFF },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${ZONES_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.ALL_OFF) {
        for (const zone of ZONES) {
          await commandZone(gladys, config, zone, 'power', false);
        }
        return {
          en: 'All zones are off.',
          fr: 'Toutes les zones sont éteintes.',
          de: 'Alle Zonen sind ausgeschaltet.',
          es: 'Todas las zonas están apagadas.',
        };
      }
      // Throwing acks the action as failed: the message reaches the user.
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/**
 * Freshness nudge: ask the core to re-pull every widget now. Fire-and-forget,
 * so index.js also calls it after every (re)connection.
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
