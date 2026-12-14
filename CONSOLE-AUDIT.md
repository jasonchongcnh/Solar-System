# Management console audit — 2026-11-13

Scope: startup, navigation, device management, reports, settings, authentication,
Web Serial/WebSocket transport, telemetry parsing, neighbor pairing, alerts,
workspace charts, themes, localization and responsive behavior.

## Fixed

- Unknown packets no longer switch the console into hardware mode or refresh
  connection health. Sequenced telemetry rejects duplicates, older packets,
  retired node boots and malformed identity envelopes before changing state.
  Legacy packets without sequence metadata remain readable until a sequenced
  identity is established for that node.
- Terminal commands obey the same role permissions as device controls. Failed
  or disconnected writes no longer increment the transmitted-packet count;
  offline relay nodes cannot receive power commands through this console.
- Ordinary dialogs cancel only the manual pairing wizard, preserving automatic
  ADC observations and their correlation window.
- Offline readings no longer contribute to current power totals or chart
  scaling. OFF modules consistently count as idle in the dashboard and reports.
- Test injection remains simulation data and cannot overwrite a live session.
- Restored the missing alert-list container. Live alerts now appear, repeated
  reports are grouped by alarm episode, recurrence creates a new alert, and
  notification/level counts update when an alert is acknowledged. Demo alerts
  are cleared on entry to a hardware session. Live cards support keyboard use.
- Browser-storage failures no longer strand sign-in, role switching or logout.
  Failed settings/password persistence is reported accurately. Invalid saved
  account overrides cannot replace the built-in account shapes or permissions.
- Password export now downloads the actual external JavaScript containing the
  changed default hash, with instructions to replace that asset.
- Escaped user-entered dialog/report values and normalized telemetry coordinates.
  Device creation validates coordinates/MAC suffixes and honors the initial
  state; deletion and regeneration update device IDs, canvas and totals together.
  Live nodes are discovered from telemetry instead of adding simulation nodes.
- Report filenames, daily-notification keys and log dates use the local calendar
  day. Report alert counts use actual unacknowledged alerts.

## Verification

- Existing engine: 362 deterministic pairing checks.
- Existing browser workflows: responsive rendering, hardware protocol, analog
  readings (34 malformed cases), reciprocal topology (27 malformed cases),
  digital guided pairing and automatic ADC pairing passed.
- Added four browser audit suites for hardware/replay/permissions, saved state,
  workspace display, and device/report/alert behavior. All passed; the device
  suite includes 15 specific regressions.
- Full quality audit: 144 responsive views, 24 role upgrades, 24 accessibility
  scans and 180 localization checks passed.
- JavaScript syntax and patch-whitespace checks passed.

Reproduce the targeted regressions with `npm run test:audit`. The main `npm test`
command includes them. Browser checks use isolated fixtures and local servers;
they do not establish physical sensor performance. No firmware was uploaded.

Unrelated existing edits were preserved. Refresh the page to load the versioned
JavaScript assets after updating the repository.
