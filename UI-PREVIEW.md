# UI exploration — feat/ui-refinement

## Current direction (user correction, 2026-12-22)

Latest steering: user supplied two TONE 88.5 radio screenshots (light and dark).
The active visual layer is now `hifi-finish.css`, after `component-finish.css`:
warm ivory moulded surfaces, inset panels, raised keys; charcoal night mode
with amber backlit circular gauges and warm white readings. Preserves original
layout and gauge geometry, local photos/small LEDs, dot numerals and handlers.
An 8px pane gap and 12px shell padding distinguish the moulded component edges.
No frontend-design skill used for this revision. No audio or reference-image
reproduction added. The supplied images are visual references only.

Both theme captures: `output/playwright/hifi-light-main.png` and
`output/playwright/hifi-dark-main.png`, using synthetic data and intercepted
gateway traffic. The user approved this direction for release 1.261.1-zh.6;
the maintained installation branch remains feat/simplified-chinese.

Latest component refinement: all main enclosures and device photo holder use
the same recessed shadow. Device word label is hidden while accessible device
status is retained. Sleep is a physical-style toggle, green/right only for a
connected awake machine, dim/left for confirmed sleeping or disconnected state.
The original bindHold and confirmed-state sleep command flow remain in place.
Settings is now a 50px raised round key with a flat inline SVG gear and accent
indicator; the older metal PNG is kept as an unused asset for history.
Browser device suite follows these new user requirements, testing the flat
gear's actual settings entry and the toggle's awake/sleep/disconnect states.

Earlier header refinement (superseded by sizing correction below): 23px local dot clock; device enclosure and workflow group
both 60px high. Battery is a horizontal silhouette with charge-proportional
fill: <=20% red, 21–50% yellow, >50% green, including while charging. Charging
bolt remains, numeric percentage is available through accessible label/title.
Sleep-screen battery retains its existing display. Recipe +/- keys use raised
highlights/shadows with selectors that override the original ID-level flat
button rule; active state presses inward. Synthetic preview checks actual
computed shadow, not just presence of a CSS rule. Header browser test covers
charge boundaries, charging, clock size/font and equal enclosure heights.

Latest sizing correction: clock is now 30px, uses the true heavy dot face with
italic rendering. Battery increased to 56×30px, with five separate vertical bars
(20% per bar, rounded up; zero means none lit), red/yellow/green thresholds
unchanged. Removed header charging bolt from DOM and label. Recipe square keys
are now 30×32px with the same raised finish; pressed state still sinks inward.

Static dot numerals now use a separate compact face: only the advance of `1`
changes (560→300 units); all other glyphs are identical. Existing heavy face
for clock and main/monitor live readings retains equal advances. New font is
in the core cache. Raised treatment now covers last-shot graph/log icons,
profile list/favourite/filter controls and bean selection; profile cover has
an explicit cast shadow. Shared page styles expanded to settings, beans,
profile library, workflow and history panels, tabs, toggles and dialogs.
Synthetic light/dark captures inspect settings, beans, profiles and history;
this does not claim every populated state or external plugin iframe is themed.

Four typography corrections: Chinese tank status 18px and labels 12px (readings
15px) to fit both columns; header summaries preserve original text but wrap all
units with a consistent 11px style; recipe temperature mark aligns to the top
of its number; profile filter tags now 13px text, 10px radius and 32px minimum
height. Synthetic preview checks unit sizing, label containment and tag radius.

Favourite and profile-list keys now share the same 40×40px box, 12px radius
and 7px gap. Timer emoji replaced by an original flat stroked SVG clock with
the settings gear's 1.7px stroke and current theme ink. Preview verifies actual
button box sizes and the clock SVG.

The active experiment now uses the original `index.html` with only
`component-finish.css` added. Preserve the original lavender palette, layout,
Chinese typography, numeric sizes and round gauge geometry. The component layer
adds subtle satin highlights, raised button edges, pressed states, selected-tab
shadows and recessed recipe reading cells. Supports night and reduced motion;
No Effects removes these additional finishes. No new framework or third-party
component source. Included in service-worker core cache, no release published.

References: Bencho filter chips (stable width and selection feedback), Jelly
Tabs (selection treatment, without wobble), BoardUI component hierarchy and
Transitions modal examples. `tools/test/component-preview.cjs` captures the
original interface with fully intercepted synthetic gateway data, with and
without the finish stylesheet. Screenshots are in `output/playwright`.

The earlier separate cold-metal concept below is retained as an archived study;
it is not the current direction and its styles are not loaded by `index.html`.

Open `ui-preview.html` via a local static server. Independent interactive prototype,
using synthetic readings, no gateway requests or machine commands. The released
skin uses the separate Hi-Fi runtime layer described above; this archived
prototype is not included in the installation ZIP.

Direction: cold aluminium, graphite recipe panel, restrained ice-blue accents,
fine surface lines, inset and raised controls. Retains machine/scale photographs,
small status lights, dot numerals and the existing curved pressure/flow dials.

References inspected: vechooool.com, boardui.com, evilcharts.com,
shaders.paper.design, bencho.dev, transitions.dev, and Originkit/Awesmos
public descriptions. This is original HTML/CSS/SVG implementation, not copied
paid components. Additional references named by the user (OrbUI, Hover and
amou-akiui-moments) were not resolved to a verified source yet.

Following the user's correction, the revised cold-metal direction uses the
user references and independent design judgment, without the frontend-design
skill's aesthetic rules. No shader runtime or React framework was introduced.

Interactive examples: recipe steppers, profile switching, chart legend toggles,
device image switch, settings/history/bean dialogs and timed brew simulation.
Buttons for other brewing modes only select and acknowledge a preview state.
No real device validation is claimed. Desktop 1440px and tablet 820px layout,
no horizontal overflow, dialogs, steppers and simulated timer checked in Chromium.
