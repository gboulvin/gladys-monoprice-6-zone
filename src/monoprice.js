// -----------------------------------------------------------------------------
// Monoprice 6-zone amplifier driver (models 10761 / 39261 and clones).
//
// The amplifier speaks a plain-text protocol over RS-232 (9600 baud, 8N1). A
// container cannot reach a serial port, so the amplifier is wired to a
// serial-to-network converter (USR-TCP232, ser2net, an ESP...) and this driver
// talks TCP to it. Zones are numbered 11-16 (amplifier 1, zones 1-6).
//
//   query   ?11\r          -> \r\n#>1100010000100710000 ... \r\n#
//   power   <11PR01\r      (01 on, 00 off)
//   mute    <11MU01\r
//   volume  <11VO20\r      (00-38)
//   source  <11CH03\r      (01-06)
//
// A status is 11 two-digit fields: zone, PA, power, mute, do-not-disturb,
// volume, treble, bass, balance, source, keypad.
// -----------------------------------------------------------------------------

import net from 'node:net';

export const ZONES = [11, 12, 13, 14, 15, 16];
export const SOURCES = [1, 2, 3, 4, 5, 6];
export const MAX_VOLUME = 38;
const TIMEOUT_MS = 3000;

const STATUS_RE = />(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/;

// Connection factory, replaceable so the tests never open a socket.
let connect = (host, port) => net.createConnection({ host, port });
export function useConnectionFactory(factory) {
  connect = factory ?? ((host, port) => net.createConnection({ host, port }));
}

/** Parse the answer to a zone query, or null when it holds no status. */
export function parseStatus(text) {
  const m = STATUS_RE.exec(text);
  if (!m) {
    return null;
  }
  const n = m.slice(1).map(Number);
  return {
    zone: n[0],
    power: n[2] === 1,
    mute: n[3] === 1,
    volume: n[5],
    source: n[9],
  };
}

const pad = (value) => String(value).padStart(2, '0');

/** Build a write command; throws on a value the amplifier would refuse. */
export function buildCommand(zone, kind, value) {
  if (!ZONES.includes(zone)) {
    throw new Error(`Unknown zone: ${zone}`);
  }
  switch (kind) {
    case 'power':
      return `<${zone}PR${pad(value ? 1 : 0)}\r`;
    case 'mute':
      return `<${zone}MU${pad(value ? 1 : 0)}\r`;
    case 'volume':
      if (!Number.isInteger(value) || value < 0 || value > MAX_VOLUME) {
        throw new Error(`Volume must be an integer from 0 to ${MAX_VOLUME}`);
      }
      return `<${zone}VO${pad(value)}\r`;
    case 'source':
      if (!SOURCES.includes(value)) {
        throw new Error(`Source must be an integer from 1 to ${SOURCES.length}`);
      }
      return `<${zone}CH${pad(value)}\r`;
    default:
      throw new Error(`Unknown command: ${kind}`);
  }
}

/** Gladys volume (0-100 %) to the amplifier scale (0-38), and back. */
export const percentToVolume = (percent) =>
  Math.round((Math.min(100, Math.max(0, Number(percent))) * MAX_VOLUME) / 100);
export const volumeToPercent = (volume) => Math.round((volume * 100) / MAX_VOLUME);

/**
 * Send commands in order on one connection and resolve the text answered to
 * each. A query is complete once a status shows up, a write once the `#`
 * prompt is back.
 */
export function exchange(config, commands) {
  if (!config.host) {
    return Promise.reject(new Error('No amplifier address configured'));
  }
  return new Promise((resolve, reject) => {
    const socket = connect(config.host, config.port);
    const answers = [];
    let buffer = '';
    let index = 0;
    let timer;
    let done = false;

    const finish = (err) => {
      if (done) {
        return;
      }
      done = true;
      clearTimeout(timer);
      socket.destroy();
      if (err) {
        reject(err);
      } else {
        resolve(answers);
      }
    };
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(new Error('The amplifier did not answer')), TIMEOUT_MS);
    };
    const sendNext = () => {
      if (index >= commands.length) {
        finish();
        return;
      }
      buffer = '';
      arm();
      socket.write(commands[index]);
    };

    socket.on('error', (err) => finish(err));
    socket.on('close', () => finish(new Error('Connection closed by the amplifier')));
    socket.on('data', (chunk) => {
      buffer += chunk.toString('latin1');
      const isQuery = commands[index].startsWith('?');
      if (isQuery ? STATUS_RE.test(buffer) : /#\s*$/.test(buffer)) {
        answers.push(buffer);
        index += 1;
        sendNext();
      }
    });
    socket.on('connect', sendNext);
    // A fake or already-open socket does not emit `connect` again.
    if (socket.connecting === false) {
      sendNext();
    }
  });
}

/** Read the status of the given zones (all by default), keyed by zone. */
export async function readZones(config, zones = ZONES) {
  const answers = await exchange(
    config,
    zones.map((zone) => `?${zone}\r`),
  );
  const result = new Map();
  answers.forEach((text) => {
    const status = parseStatus(text);
    if (status) {
      result.set(status.zone, status);
    }
  });
  return result;
}

/** Run write commands for one zone, then read the zone back. */
export async function writeZone(config, zone, kind, value) {
  const answers = await exchange(config, [buildCommand(zone, kind, value), `?${zone}\r`]);
  const status = parseStatus(answers[1]);
  if (!status) {
    throw new Error('The amplifier answered with an unreadable status');
  }
  return status;
}
