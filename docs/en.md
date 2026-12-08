# Monoprice 6-zone

Control a Monoprice 6-zone amplifier (and compatible models) from Gladys: power, source, volume and mute for each of the six zones.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Monoprice 6-zone** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The amplifier has an RS-232 serial port (9600 baud, 8N1). A container cannot use a serial port, so connect the amplifier to a **serial-to-network converter** (USR-TCP232, ser2net on a Raspberry Pi, an ESP...) set to 9600 baud, 8N1, in TCP server mode. Then, in the **Configuration** tab:

- **Converter address** and **TCP port**: where the converter listens (port 4999 by default).
- **Source names**: optional, the names of the six inputs.
- **Refresh interval**: how often the zones are read (one minute minimum).
- Use **Test the connection** to check that the amplifier answers.

## Usage

Six devices, **Monoprice Zone 1** to **Zone 6**, are offered in the discovery screen. Each has **Power**, **Volume** (0 to 100 %), **Mute** and **Source** controls. Changes made from the wall keypads or the amplifier are picked up at the next read.

## Scenes and dashboards

**Triggers**: _Zone switched on or off_ and _Zone source changed_, filtered by zone, state or source. They fire when a change is seen between two reads, not for your own commands.

**Actions**: _Select a zone source_, _Set a zone volume_, _Switch a zone on or off_ and _Switch all zones off_.

**Widget**: _Amplifier zones_ shows the state, source and volume of the six zones, with an all-off button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-monoprice-6-zone/issues).
