# Architecture and definitions

The static client loads an event log into memory. Input parsing validates field shapes, ISO dates and bounds before the pure mining engine groups events by case. Each trace is sorted by timestamp, then original row order to preserve a deterministic tie-break. An activity's median first position determines graph layout. Directly-follows edges count consecutive activity pairs, not all possible causal relationships.

- Lead time: last timestamp minus first timestamp per case; the displayed value is the median across cases.
- Incoming gap: difference between a recorded event and its preceding event in the same trace; displayed bottleneck is the activity with the largest median incoming gap.
- Variant: exact ordered activity sequence; department selects whole cases that contain a matching event.
- Repeated activity: a case contains any activity more than once.
- Replay: filter events by a moving timestamp cutoff; graph topology and summary metrics remain fixed for the full selected dataset, while node event counts and observed case count update.

Time complexity is dominated by sorting traces and median calculations (worst-case O(n log n)); memory O(n + edge count). Input caps protect the UI from unbounded logs. The design is intentionally client-side and functional, with typed domain records instead of unnecessary class hierarchies. Extremely dense graphs and maximum-sized logs may be slow on phones; no worker thread or load benchmark yet.

## Data flow

```mermaid
flowchart LR
  A[CSV or synthetic event log] --> B[Validate and normalize]
  B --> C[Mining engine]
  C --> D[Variants and direct follows]
  D --> E[Graph and replay]
```
