# Security and privacy review

- No backend endpoints, external model requests, external font requests, login or telemetry in application code.
- Event log data is held in browser memory; only the theme preference is persisted in localStorage. Downloads are explicitly requested by users.
- Validate file extension, size, number of rows, field lengths, required headers, timestamp format and activity count.
- Use React's escaped text rendering; never interpret CSV cells as HTML or URLs.
- Escape potential spreadsheet formula cells on CSV export using Papa Parse.
- No secrets or real customer data are included. Screenshots use synthetic data.
- CI uses read-only repository permissions except the explicit Pages deployment job.

Residual risks: imported files must still be authorized for processing on the user's device, browser extensions may access rendered information, exports contain user data, and a dense graph can burden low-end devices. This is not a production security audit or compliance certification. Dependency vulnerability scanning should be performed before production use.
