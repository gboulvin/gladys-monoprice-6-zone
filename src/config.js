// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the received
// object, so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Address of the serial-to-network converter wired to the amplifier.
  host: '',
  port: 4999,
  // Seconds between two reads of a zone. Gladys polls at most once a minute:
  // slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

export const SOURCE_KEYS = [1, 2, 3, 4, 5, 6].map((n) => `source_${n}`);

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const config = {
    ...DEFAULT_CONFIG,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    // Config may arrive as strings from a form.
    port: Number(raw.port ?? DEFAULT_CONFIG.port),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
  SOURCE_KEYS.forEach((key, i) => {
    config[key] = String(raw[key] ?? '').trim() || `Source ${i + 1}`;
  });
  return config;
}

/** Name of a source (1-6) as the user labelled it. */
export const sourceName = (config, source) => config[`source_${source}`] ?? `Source ${source}`;
