# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-08

### Added

- Monoprice 6-zone integration: six zone devices (power, volume, mute, source) driven over the amplifier's RS-232 protocol through a serial-to-network converter, local only.
- Configuration: converter address and port, source names, refresh interval, and "Test the connection" / "Refresh the zones now" buttons.
- Scene triggers "Zone switched on or off" and "Zone source changed", scene actions to select a source, set the volume, switch a zone or all zones off, and the "Amplifier zones" dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish, and a cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1, unchanged).

### Removed

- The demo devices, weather driver, and demo scene entries and widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-monoprice-6-zone/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-monoprice-6-zone/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-monoprice-6-zone/releases/tag/v1.1.0
