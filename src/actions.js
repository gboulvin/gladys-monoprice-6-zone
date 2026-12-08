// -----------------------------------------------------------------------------
// Manifest actions: the buttons of the Configuration screen. The message a
// handler resolves is shown under the button.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { readZones } from './monoprice.js';
import { refreshAllZones } from './devices/zone.js';

const logger = createLogger({ name: 'actions' });

export const ACTIONS = {
  // Reach the amplifier and read its zones, to validate address and port.
  async test_connection(gladys, { config }) {
    logger.info('Action test_connection');
    try {
      const zones = await readZones(config);
      return {
        en: `Connected: ${zones.size} zones answered.`,
        fr: `Connecté : ${zones.size} zones ont répondu.`,
        de: `Verbunden: ${zones.size} Zonen haben geantwortet.`,
        es: `Conectado: ${zones.size} zonas han respondido.`,
      };
    } catch (err) {
      throw new Error(`Cannot reach the amplifier: ${err.message}`, { cause: err });
    }
  },

  // Re-read every zone now instead of waiting for the next poll.
  async refresh_zones(gladys, { config }) {
    logger.info('Action refresh_zones');
    const zones = await refreshAllZones(gladys, config);
    return {
      en: `${zones.size} zones refreshed.`,
      fr: `${zones.size} zones rafraîchies.`,
      de: `${zones.size} Zonen aktualisiert.`,
      es: `${zones.size} zonas actualizadas.`,
    };
  },
};
