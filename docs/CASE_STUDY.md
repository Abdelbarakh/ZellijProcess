# ZellijProcess — engineering case study

**Turn timestamped business events into a navigable process map.**

[Portfolio case study](https://abdelbarakh.github.io/case-studies/zellijprocess/) · [Browser edition](https://abdelbarakh.github.io/ZellijProcess/) · [Source at reviewed revision](https://github.com/Abdelbarakh/ZellijProcess/tree/91b388c8f97b9f8265ba2f6d37219d5b6b1f054b)

## Problem and requirements

Quality and operations teams often receive an event log rather than a reliable picture of the actual process. An illustrative use case is comparing purchase-to-pay paths and investigating unexpectedly large elapsed gaps.

Parse and bound CSV input, group by case, order events deterministically, aggregate variants and directly-follows transitions, inspect timestamps and export filtered results without a backend.

## Proposed solution and scope

A browser-native typed mining engine computes traces, variants and metrics; an interactive graph and timeline expose the observed event sequence.

The published app runs in the browser; the local Vite application uses the same mining engine. No server, model API or real-time integration. Replay is historical, not a discrete-event simulation.

## My contribution — evidence and boundaries

The public repository is maintained under the Abdelbarakh account; reviewed commit history contains commits attributed to that account. The implementation and engineering records linked here are the verifiable portfolio contribution. The exact division of human-written, AI-assisted or other work is not independently established; no claim of sole authorship or enterprise deployment is made. [Commit history](https://github.com/Abdelbarakh/ZellijProcess/commits/main) · [Reviewed source](https://github.com/Abdelbarakh/ZellijProcess/tree/91b388c8f97b9f8265ba2f6d37219d5b6b1f054b).

## Architecture

**Stack:** TypeScript · React · Vite · React Flow · Papa Parse · Vitest.

```mermaid
flowchart LR
 A[CSV or synthetic events] --> B[Validate and normalize]
 B --> C[Sort and group traces]
 C --> D[Metrics and variants]
 D --> E[Graph and replay]
 D --> F[CSV and JSON export]
```

[Detailed architecture](ARCHITECTURE.md)

## Key engineering decisions and alternatives

- Use directly-follows counts instead of inferring causal process models from event order.
- Pure typed functions instead of a server or stateful class hierarchy support bounded local processing and tests.
- Median elapsed gaps rather than labeling gaps as measured waiting time; original row order breaks timestamp ties.

These are observable design tradeoffs from the implementation and documentation, not a reconstruction of undocumented historical decision meetings.

## Implementation and technical challenges

`src/mining.ts` caps input at 5 MiB, 30,000 events and 40 activities; sorts timestamps and row order, aggregates transitions, variants and medians. `src/App.tsx` maps metrics to React Flow, filters whole cases, and replays events against a fixed full-selection topology.

- CSV import and bundled synthetic purchase-to-pay example
- Directly-follows graph, median case duration, activity/variant filtering and replay
- CSV and JSON export, formula escaped, light and dark themes

## Results and reproducibility

Historical quality run: 24 Vitest tests passed; mining.ts line coverage 100% and branch coverage 89.52% (98.13% statements). Separate CI on the same recorded revision failed TypeScript build with TS2322 in App.tsx after tests passed. No runtime/load benchmark.

Evidence: [Engineering workflow run](https://github.com/Abdelbarakh/ZellijProcess/actions/runs/52433216085) · [Application CI run](https://github.com/Abdelbarakh/ZellijProcess/actions/runs/52433216096) · [Engineering details](ENGINEERING.md). These are scoped recorded results, not customer or production outcomes. A passing test does not prove security or complete application coverage. No claimed adoption, revenue or time savings.

To reproduce, clone the repository, use the reviewed revision above and execute from its root in an isolated environment. No private credentials or external sends are required for these checks.

```bash
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The build and browser smoke commands are deliberately listed even though the recorded build failed; results must not be inferred from the passing mining suite.

## Known limitations and security considerations

Historical CI evidence is from a recorded revision, not a claim that current main builds. Elapsed gaps are not actual waiting times; direct follows are not causation. Dense graphs and maximum-sized logs may be slow on phones; no worker thread or performance study.

[Security policy](../SECURITY.md) · [Engineering checks](ENGINEERING.md)

## Future improvements

Resolve and reverify the TypeScript build, benchmark large event logs, validate usability against real authorized process data and consider worker-based mining. These are proposed improvements, not shipped capabilities.

## Application evidence

![Existing application capture from project repository; synthetic/demo data](../assets/screenshots/desktop-dark.png)

Existing application capture from the repository. It may show the full local edition rather than the separate browser implementation; it is not production evidence.
