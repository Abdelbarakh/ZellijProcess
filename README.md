<p align="center"><img src="assets/logo.png" width="120" alt="ZellijProcess pixel mosaic logo"></p>
<h1 align="center">ZellijProcess</h1>
<p align="center"><strong>Discover business workflows. Inspect bottlenecks. Replay the process.</strong></p>
<p align="center">
  <a href="https://abdelbarakh.github.io/ZellijProcess/"><img src="https://img.shields.io/badge/Live%20App-Open-0D9488?style=flat-square" alt="Open live app"></a>
  <a href="https://github.com/Abdelbarakh/ZellijProcess/actions/workflows/ci.yml"><img src="https://github.com/Abdelbarakh/ZellijProcess/actions/workflows/ci.yml/badge.svg" alt="CI tests"></a>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white&amp;style=flat-square" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-20232A?logo=react&amp;logoColor=61DAFB&amp;style=flat-square" alt="React">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-EFB34D?style=flat-square" alt="MIT License"></a>
</p>
<p align="center"><a href="https://abdelbarakh.github.io/ZellijProcess/"><strong>Launch web app</strong></a> · <a href="#import-your-own-data">Import your data</a> · <a href="#architecture">Architecture</a></p>

<!-- zellij-language-nav -->
**English** · [العربية](docs/README_ar.md) · [Deutsch](docs/README_de.md) · [Français](docs/README_fr.md) · [हिन्दी](docs/README_hi.md) · [Español](docs/README_es.md) · [Português (Brasil)](docs/README_pt-BR.md) · [简体中文](docs/README_zh-CN.md) · [日本語](docs/README_ja.md) · [한국어](docs/README_ko.md) · [Türkçe](docs/README_tr.md)
<!-- /zellij-language-nav -->

**Case study:** [Engineering case study](docs/CASE_STUDY.md) · [Portfolio overview](https://abdelbarakh.github.io/case-studies/zellijprocess/)

A browser-based process mining workbench for operations, quality engineering and business process analysis. Import your own CSV or explore the synthetic purchase-to-pay example. No account, API key, server or AI model needed.

![Desktop workbench — dark theme](assets/screenshots/desktop-dark.png)

[Light theme](assets/screenshots/desktop-light.png) · [Mobile dark](assets/screenshots/mobile-dark.png) · [Mobile light](assets/screenshots/mobile-light.png)


**Zellij Studio · [Project website](https://abdelbarakh.github.io/ZellijProcess/about/)** · [Share feedback](https://github.com/Abdelbarakh/ZellijProcess/issues)


<!-- technical-navigation:start -->
**Engineering & technical documentation:** [Engineering quality](docs/ENGINEERING.md) · [Architecture & data flow](docs/ARCHITECTURE.md) · [Inline workflow diagram](#architecture) · [Engineering case study](docs/CASE_STUDY.md) · [Security](docs/SECURITY.md) · [CI & build status](https://github.com/Abdelbarakh/ZellijProcess/actions) · [Tests & verification](#tests)
<!-- technical-navigation:end -->

<!-- platform-access:start -->
## Downloads & quick install

[![Windows: Source](docs/platform-badges/windows.svg)](#run-locally) [![Linux: Source](https://img.shields.io/badge/Linux-Source-555555?style=for-the-badge&logo=linux&logoColor=white)](#run-locally) [![macOS: Source](https://img.shields.io/badge/macOS-Source-555555?style=for-the-badge&logo=apple&logoColor=white)](#run-locally) [![Android: Browser](https://img.shields.io/badge/Android-Browser-21834F?style=for-the-badge&logo=android&logoColor=white)](https://abdelbarakh.github.io/ZellijProcess/) [![iOS: Browser](https://img.shields.io/badge/iOS-Browser-555555?style=for-the-badge&logo=apple&logoColor=white)](https://abdelbarakh.github.io/ZellijProcess/) [![Web: Open](https://img.shields.io/badge/Web-Open-165DAB?style=for-the-badge&logo=googlechrome&logoColor=white)](https://abdelbarakh.github.io/ZellijProcess/)

- **Desktop:** [Run from source](#run-locally) with Node.js; Windows, Linux and macOS are source-based targets, not published native installers. Compatibility and test coverage vary by OS.
- **Mobile / Web:** [Open the browser edition](https://abdelbarakh.github.io/ZellijProcess/) on Android, iPhone/iPad or desktop. The browser edition is not a native APK or iOS app; see the project limitations below.

![Google Play: Not listed](https://img.shields.io/badge/Google%20Play-Not%20listed-666666?style=for-the-badge&logo=googleplay&logoColor=white) ![App Store: Not listed](https://img.shields.io/badge/App%20Store-Not%20listed-666666?style=for-the-badge&logo=appstore&logoColor=white)

No verified store listing is linked. Store badges indicate availability status, not download buttons.
<!-- platform-access:end -->

## What it does

- Discover a directly-follows graph from timestamped events grouped by case.
- Explore process variants, activity distributions, transition frequency, elapsed-time gaps and repeated activities.
- Filter complete cases by department or variant.
- Replay historical events on an interactive timeline; inspect individual activities.
- Export filtered event logs (CSV) and analysis summaries (JSON).
- Work with local data and switch between light and dark themes.

## Run locally

Requires Node.js 22+ and npm.

```bash
npm ci
npm run dev
```

Open the localhost URL printed by Vite. You can also build a static deployment with `npm run build`.

## Import your own data

Choose **Import event log** and select a UTF-8 CSV with these columns:

```csv
case_id,activity,timestamp,department
P-001,Request created,2026-01-01T08:00:00Z,Procurement
P-001,Approval,2026-01-01T10:00:00Z,Quality
P-001,Payment sent,2026-01-01T13:00:00Z,Finance
```

Department is optional. Timestamps must be ISO-style; timestamps without offsets are interpreted as UTC. Limits: 5 MB, 30,000 events, 40 distinct activities. The initial data is synthetic, not a customer's data. Imported datasets replace the sample and stay in the current browser session.

## Use cases

| Use case | What to inspect |
|---|---|
| Procurement | Purchase-order approval intervals and alternate routes |
| IT service management | Ticket handoffs and resolution lead time |
| Quality management | Repeated inspection or corrective-action steps |
| Production logistics | Recorded movement and handoff delays |

## Architecture

```mermaid
flowchart LR
  CSV[Local CSV] --> Validation[Parse and validate]
  Sample[Synthetic example] --> Engine
  Validation --> Engine[Process mining engine]
  Engine --> Cases[Case traces and variants]
  Cases --> Graph[Directly-follows graph]
  Cases --> Metrics[Elapsed-time metrics]
  Cases --> Replay[Time replay]
  Graph --> UI[React workbench]
  Metrics --> UI
  Replay --> UI
  UI --> Export[Local CSV / JSON export]
```

```text
ZellijProcess/
├── src/
│   ├── mining.ts        # CSV parsing, case traces, graph, metrics
│   ├── App.tsx          # Interactive workbench
│   ├── style.css        # Responsive light/dark design
│   └── main.tsx         # React entry
├── tests/              # Mining engine unit tests
├── scripts/            # Automated browser smoke test
├── assets/screenshots/ # Actual rendered UI
├── docs/               # Architecture and security
└── .github/workflows/  # CI and static deployment
```

Built with TypeScript, React, React Flow, Papa Parse, Vite, Vitest and Playwright. The mining engine is independent from the UI; processing runs in the browser, not in an API service.

## Tests

```bash
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Browser smoke tests cover importing data, filtering, inspecting activities, replay, download, theme switching and mobile layout. Python 3 is used only to serve the static build during browser tests.

## Deploy on GitHub Pages

In repository Settings → Pages, select **GitHub Actions** as source. Then open Actions → Deploy static app → Run workflow. No backend is required.

## Important limits

A gap between consecutive timestamped events is elapsed time, not evidence of actual queue time. Repeated activities are a heuristic, not necessarily errors. The map is a directly-follows graph rather than a discovered BPMN model; immediate self-repeats are counted in metrics but not drawn as edges. This is exploratory analysis, not a conformance checker. No production authentication, durable storage or LLM integration.

See [architecture](docs/ARCHITECTURE.md) and [security](docs/SECURITY.md).

MIT license.


## Preview releases

[Public pre-releases and source archives](https://github.com/Abdelbarakh/ZellijProcess/releases) · [Release notes](docs/RELEASE_PREVIEW.md). The animated screenshot preview, when published, is attached to the pre-release; the browser application remains available from the live demo link above.

## Engineering & contribution

[![Engineering quality](https://github.com/Abdelbarakh/ZellijProcess/actions/workflows/engineering-quality.yml/badge.svg)](https://github.com/Abdelbarakh/ZellijProcess/actions/workflows/engineering-quality.yml)

[Architecture](docs/ARCHITECTURE.md) · [Engineering checks](docs/ENGINEERING.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

The workflow badge reflects actual check status; coverage and audit reports are available in individual runs. This remains a research preview.


## Portfolio review

[Portfolio case study](https://abdelbarakh.github.io/case-studies/zellijprocess/) · [QA snapshot and limitations](docs/CASE_STUDY.md#portfolio-qa-snapshot--29-december-2026) · [Current CI and deployments](https://github.com/Abdelbarakh/ZellijProcess/actions)
