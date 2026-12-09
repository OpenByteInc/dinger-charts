# Dinger Charts

This is an independent MIT-licensed chart library. Do not add QuantDinger services,
accounts, application imports, global stores, or framework dependencies to its core.

- Keep the renderer, data model, optional host-chart adapters, and examples separate.
- Use the locale dictionaries for library UI text; keep styles inside `.dinger-chart`.
- Preserve source units. OHLCV allocations are estimates, never order flow or capital inflow.
- Validate input before changing state; preserve the viewport when history is prepended.
- Run `npm run check` and `npm run test:browser` before a release.
- Do not commit build output, diagnostic screenshots, logs, dependencies, or live credentials.
- User-approved README screenshots belong in `docs/images/` and stay outside the install package.
- Retain MIT and third-party notices. Sign commits with `git commit -s`.
