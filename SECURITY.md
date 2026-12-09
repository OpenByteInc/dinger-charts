# Security

Please report vulnerabilities privately using the repository's GitHub security
advisory reporting feature when available, or contact `support@quantdinger.com`.
Do not include credentials or private trading data in public issues.

The library does not fetch market data, send telemetry, authenticate accounts, or
place orders. Treat untrusted feeds as untrusted input. The public candle API
validates shape, ordering and numeric bounds before changing chart state.

Only the latest published release is supported during the 0.x series.
