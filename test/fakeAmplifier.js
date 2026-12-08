// A simulated amplifier behind the driver's connection factory: no socket, no
// network. It answers queries and applies write commands like the real one.
import { EventEmitter } from 'node:events';
import { useConnectionFactory } from '../src/monoprice.js';

const two = (n) => String(n).padStart(2, '0');

export function installFakeAmplifier(initial = {}) {
  const zones = new Map();
  for (const zone of [11, 12, 13, 14, 15, 16]) {
    zones.set(zone, { power: 0, mute: 0, volume: 10, source: 1, ...initial[zone] });
  }
  const sent = [];
  const amp = {
    zones,
    sent,
    mute: false, // true: never answers
    fail: false, // true: connection error
    connections: 0,
  };

  useConnectionFactory(() => {
    amp.connections += 1;
    const socket = new EventEmitter();
    socket.connecting = false;
    socket.destroy = () => {};
    if (amp.fail) {
      setImmediate(() => socket.emit('error', new Error('ECONNREFUSED')));
    }
    socket.write = (text) => {
      sent.push(text);
      if (amp.mute) {
        return;
      }
      const query = /^\?(\d\d)\r$/.exec(text);
      const set = /^<(\d\d)(PR|MU|VO|CH)(\d\d)\r$/.exec(text);
      setImmediate(() => {
        if (query) {
          const z = zones.get(Number(query[1]));
          // zone, PA, power, mute, DND, volume, treble, bass, balance, source, keypad
          const fields = [query[1], '00', two(z.power), two(z.mute), '00', two(z.volume)];
          fields.push('07', '07', '10', two(z.source), '00');
          socket.emit('data', Buffer.from(`\r\n#>${fields.join('')}\r\n#`));
        } else if (set) {
          const z = zones.get(Number(set[1]));
          const value = Number(set[3]);
          const key = { PR: 'power', MU: 'mute', VO: 'volume', CH: 'source' }[set[2]];
          z[key] = value;
          socket.emit('data', Buffer.from('\r\n#'));
        }
      });
    };
    return socket;
  });
  return amp;
}

export function removeFakeAmplifier() {
  useConnectionFactory(null);
}
