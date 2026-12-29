# Engineering checks

[Engineering quality workflow](../.github/workflows/engineering-quality.yml) runs on pushes to main, pull requests, manual dispatch and a weekly schedule. Existing CI continues to verify the app. Coverage reports are generated as artifacts and describe exercised source, not completeness. Coverage is scoped to the pure mining engine, not the entire UI.

Dependency scans use npm audit; a finding or scan failure is visible as a failed job. A successful scan is not proof of security. Dependabot is configured for weekly dependency proposals; maintenance of those PRs is manual. No automated fixes or merges are enabled.

A reproducible performance benchmark is a roadmap task; no new performance scores are claimed.

[Architecture](ARCHITECTURE.md) · [Security](../SECURITY.md) · [Roadmap](../ROADMAP.md)
