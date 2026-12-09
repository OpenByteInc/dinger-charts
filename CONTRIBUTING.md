# Contributing

Use Node.js 22 LTS, then run `npm ci` and `npm run dev`.

Keep the core framework independent. Chart-host integrations belong in `src/adapters`;
framework examples belong in `examples`. UI copy belongs in `src/locales.js`.

Before opening a pull request:

```sh
npm run check
npx playwright install chromium
npm run test:browser
npm run build:demo
```

Add regression coverage for data conservation, historical alignment, lifecycle cleanup,
or public API behavior when changing those areas. Do not add production credentials,
live data exports, build output or generated images to the repository.

Contributions are licensed under MIT. Use `git commit --signoff` to certify the
[Developer Certificate of Origin](https://developercertificate.org/). A signoff is
not a copyright assignment. Discuss changes to the public API before implementation.
