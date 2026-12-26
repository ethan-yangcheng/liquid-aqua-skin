# Maintained Chinese fork

This repository is an independently maintained fork of SongPaul/liquid-aqua-skin.
Before changing runtime code or syncing upstream, read `CUSTOMIZATIONS.zh-CN.md`
and `README.zh-CN.md`. The customization register is the durable source of the
user's requirements and records known limitations; keep it current.
Preserve C10–C11: no grinder-plugin recommendations or dosing/grinder settings.
The header and connection sheet expose only machine + brewing scale, using the
local DE1/Bookoo/ESP PNGs and green connected/dim disconnected indicators. Keep
ESP/Bookoo primary-scale discovery; do not re-enable auxiliary holds or grinder
registration/sync when merging upstream. Preserve historical data. Run the
`brewingdevices`, `pluginscale` and `connretry` browser suites for this scope.

- Maintain `feat/simplified-chinese` in `ethan-yangcheng/liquid-aqua-skin`.
  Do not switch the installation/update source back to upstream or open/reopen
  upstream PRs unless explicitly requested.
- Preserve C01–C05: built-in Simplified Chinese and localized AI prompts;
  directional 0.5 g yield stepping; confirmed-state sleep and guarded wake/hold/
  return behavior; optional preferred brewing-scale reconnection for late-on
  Bookoo Mini and the selected TIMEMORE ESP plugin scale; fork update identity and existing user data.
- Merge upstream by behavior, not by blindly retaining old code. Equivalent
  upstream fixes are welcome. Do not replace the whole index.html or resolve
  conflicts wholesale with ours/theirs. Check every customization explicitly.
- Upstream's removal of automatic dosing-scale scans does not authorize removal
  of the user's optional preferred brewing-scale reconnect feature.
- Keep localization complete as upstream adds/removes keys. Retain regression
  coverage; adapt extraction points when code moves rather than weakening tests.
- Preserve C06–C07 in the customization register: previous Chinese text metrics
  in zh-typography.css and extraction axes (both views start at 0–10 and grow
  to 0–12 on actual peaks above 10, one-unit ticks, live data using 93% of the
  width, weight flow by default). Preserve C08: idle graphs follow the selected
  profile's latest actual shot, falling back to its recipe preview. Guard stale
  requests on selection changes and shot start. Run profile-graph.cjs and
  chart-axes.cjs alongside the existing checks for changes in these areas.
- Preserve C09: numeric-only round-dot font for all skin pages at >=15px, including
  dynamic dialogs/fields/SVG/canvas; smaller numeric children keep their base font.
  Chinese, letters and unit symbols retain the original fallback. Timer, pressure
  and flow readings in main/monitor use the real heavier dot face. Bundle both
  fonts and CSS/JS in the service-worker cache. Display ratio fields without 1:;
  ratio calculations, stored data and machine targets retain their numeric meaning.
- For runtime changes, run `node tools/test/i18n.cjs`,
  `node tools/test/yield-step.cjs`, `node tools/test/sleep-scale.cjs`, and
  `git diff --check`, plus checks appropriate to the changed upstream features.
  Documentation-only changes need link/content review and diff checks, not
  runtime test reruns.
- Update the customization register's upstream baseline and validation history
  after sync. Keep runtime release versions in skin-manifest.json, sw.js and the
  Chinese README consistent. Documentation-only commits need no version bump.
- Distinguish offline tests from Android/Bookoo/ESP hardware validation. Do not claim
  the skin prevents Android process eviction or fixes whole-app Decaid restarts.
- Preserve C13: the approved Hi-Fi light/dark finish, recessed enclosures, raised
  controls, flat gear/clock SVGs, confirmed-state sleep control and segmented battery.
  Bundle component-finish.css, hifi-finish.css and dot-numbers-compact.woff in the
  offline cache. Static numerals use compact 1; live readings retain equal-width
  heavy dots. Run hifi-audit.cjs and component-preview.cjs for visual changes.
- Preserve C14: connected primary ESP alone gets penetration + total time, with
  weight retained. Other/disconnected scales keep one clock. esp-timing.js reads
  plugin >=0.2.1 status only, checks device/cycle/freshness and cancels stale results.
  Machine/Scale controllers own timer commands. Keep the scale connection slider,
  confirmed red/green round power key, primary preference clear/restore semantics,
  and all sleep/hold protections. Run esp-timing.cjs, scale-switch.cjs and the
  light/dark esp-timing-browser.cjs checks; cache/package esp-timing.js.
- Preserve user edits and credentials; do not print API keys or device secrets.
