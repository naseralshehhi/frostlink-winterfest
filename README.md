# FrostLink — Winter readiness

**A local-first household winter-emergency preparedness prototype for Hackstead: Winterfest 2026.**

FrostLink addresses a specific resilience problem: online-only emergency plans may be inaccessible when winter weather interrupts electricity and internet connectivity. A household can prepare an individualized supply-and-communication plan beforehand, keep it locally and export a plain-text copy.

## What it does

- Household inventory calculator: people × planning days × 3.8 L/person/day; meal inventory assumes three meal servings/person/day for planning, not dietary advice. Coverage, gaps and checklist progress are recomputed as inputs change.
- Adaptive checklist for essentials, vehicle, pets and additional accessibility/power-dependent preparation. Inventory-dependent entries update automatically.
- Family arrangements, a check-in draft, copy and plain-text download.
- Three fictional tabletop exercises, each with three decisions, feedback and an educational score.
- Official-source-based safety reminders. No live alerts or shelter data.
- Offline app shell through a service worker; localStorage for plans. No application account, tracking code, API key, server database or external runtime library. Browser access/storage may be restricted or cleared; keep a printed backup.

## Run locally

Use a modern browser and Python or another local static server. From the repository root:

```bash
python3 -m http.server 8000 --directory .
```

Open http://localhost:8000. Service workers require a secure context (HTTPS or localhost), an initial successful visit and a browser with storage support. Opening index.html directly is possible for basic functionality, but not offline shell installation. Click the Safety guide for linked sources.

## Project structure

- index.html — application layout, labels, navigation and safety content
- style.css — responsive visual system, accessible focus styles and original CSS winter landscape
- engine.js — pure validation, supply calculation, checklist generation, message/export and scenario data
- app.js — event handlers, local persistence, DOM rendering, drill interaction and export
- sw.js — precaches the static app shell; falls back on navigation when a connection fails
- manifest.webmanifest, icon.svg — app metadata and icon
- tests/engine.test.cjs — automated deterministic logic tests

## Test

```bash
node --test tests/engine.test.cjs
```

During preparation we manually verified supply calculations, adaptive checklist, persistence after reload, message composition, text download and a completed drill in a browser. The offline installation indicator reported ready. To verify offline navigation on your own device: visit the hosted app while connected, wait for “Offline files ready”, disconnect, reload, change a quantity and navigate between screens, then reconnect. Some browsers or restrictive networks may block service workers or storage. No independent emergency-response validation or accessibility audit has been conducted.

## Privacy and safety model

All app inputs are stored on the current browser profile (unencrypted localStorage); they are not sent to an application backend. No phone numbers, addresses, names or medical records are requested. Do not enter sensitive details. User-provided strings are rendered as text, not HTML. Exported plans may contain entered text; protect the file. Clearing local plan resets the data, not the browser cache. Hosting infrastructure may still have normal web-service logs.

FrostLink is educational, not a safety certification, real-time monitoring, emergency dispatch, evacuation routing, or medical decision-support system. It cannot transmit check-ins. Scores reflect checklist completion or exercise answers only. Follow official local alerts; in immediate danger contact local emergency services.

## References

- FEMA, Winter Weather: https://www.ready.gov/winter-weather
- FEMA, Build A Kit: https://www.ready.gov/kit
- FEMA, Power Outages: https://www.ready.gov/power-outages
- American Red Cross, Winter Storm Safety: https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/winter-storm.html
- American Red Cross, Power Outage Safety: https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/power-outage.html

## AI assistance / attribution

This prototype was developed with substantial assistance from ChatGPT (GPT-6.2 Sol): concept development, source code, automated test creation, visual design, documentation and initial testing. The entrant should personally review the code, test and demonstrate the app, and accurately document any changes or contributions they actually make prior to submission. Do not claim the AI-generated code as independently handwritten. No third-party templates or frontend libraries were used.
