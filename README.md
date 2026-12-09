# Dinger Charts

**Time × price × volume, in three connected views.**

[简体中文](README.zh-CN.md) · [API](docs/API.md) · [Data model](docs/DATA_MODEL.md) · [Contributing](CONTRIBUTING.md)

Dinger Charts is an independent, MIT-licensed browser chart library from Open Byte Inc.
Explore the same OHLCV data as **3D terrain**, **price cells**, or a **contour heatmap**.
Use it on its own or as a synchronized subchart beneath an existing candlestick chart.

The core has no Vue, React, QuantDinger service, account, exchange feed or API-key dependency.
It uses Three.js for rendering. You supply the data; it stays in your application.

## What is included

- Three switchable views, free rotation, time navigation and keyboard controls.
- Light/dark themes derived from your primary color.
- Real-time candle replacement/append and history prepend that preserves the viewport.
- Optional price/volume observations anchored inside the plot; no buy/sell advice.
- English/Chinese copy, custom labels, time zones and source units.
- TypeScript declarations, React/Vue integration examples and an optional KLineCharts 9.x adapter.
- A deterministic offline playground with standalone and linked modes.

**Data meaning:** candle totals are reported volume; the distribution at individual prices is
estimated uniformly across each candle's low–high range. This is not measured order flow,
order-book depth, net capital flow or proof of buying/selling pressure. See the [data model](docs/DATA_MODEL.md).

## Run the playground

Use Node.js 22 LTS (minimum 20.19).

```sh
git clone https://github.com/OpenByteInc/dinger-charts.git
cd dinger-charts
npm ci
npm run dev
```

Open the URL printed by Vite. The playground uses explicitly labeled **synthetic OHLCV**;
its replay simulates incoming updates and never connects to an exchange.

## Install in another application

Build a distributable package from the repository:

```sh
npm ci
npm pack
```

In your application's directory:

```sh
npm install /path/to/dinger-charts-0.1.0.tgz
```

This installs the chart library and its Three.js dependency, without installing the demo's
KLineCharts dependency. A registry release is separate from the GitHub source release;
these instructions do not assume the unscoped npm name is published.

```js
import { createDingerChart } from 'dinger-charts'
import 'dinger-charts/style.css'

const chart = createDingerChart(document.querySelector('#chart'), {
  view: 'terrain',
  theme: { mode: 'dark', primary: '#13c2c2' },
  locale: 'en',
  timeZone: 'UTC',
  priceUnit: 'USD',
  volumeUnit: 'BTC', // Match your feed's unit; do not assume contracts are BTC.
  observations: true
})

chart.setData([
  { timestamp: 1767571200000, open: 100, high: 104, low: 98, close: 103, volume: 12, closed: true },
  { timestamp: 1767571260000, open: 103, high: 106, low: 102, close: 105, volume: 8 }
])

// Same timestamp replaces the latest candle; a later timestamp appends a candle.
chart.update({ timestamp: 1767571260000, open: 103, high: 107, low: 102, close: 106, volume: 9 })

// Dispose when the view unmounts.
chart.destroy()
```

Give the container a height, for example `<div id="chart" style="height:480px"></div>`.
ESM imports are safe during server rendering; call `createDingerChart` only after browser mounting.
The renderer requires WebGL 2. When unavailable, an explanatory message and retry button appear.

## Link an existing KLineCharts chart

Install KLineCharts separately in the host application. The adapter targets **9.x**, tested
with **9.8.0**; newer major versions need a matching adapter.

```js
import { connectKLineCharts } from 'dinger-charts/adapters/klinecharts'

const disconnect = connectKLineCharts(chart, existingKlineChart)

// Before disposing the host chart:
disconnect()
chart.destroy()
```

The host retains ownership of candles, history loading, indicators and the time window.
Dragging, zooming and “Latest” in Dinger delegate to the host. Crosshair selection is
synchronized in both directions. Do not simultaneously supply a second data feed to Dinger.
For other chart engines, use the generic data/range/events API described in [API.md](docs/API.md).

## Framework examples

- [React component](examples/react/DingerChart.jsx), including Strict Mode cleanup.
- [Vue 3 component](examples/vue/DingerChart.vue).
- [Plain JavaScript playground](examples/main.js).

The framework components replace data when their `candles` prop changes. For high-frequency
feeds, retain the chart instance and call `update` instead of replacing the full array.
Desktop shells can mount the library in a WebGL-capable WebView; this is not a native iOS/Android SDK.

## Development and distribution

```sh
npm run check                # Unit tests, production library build, consumer type checks
npx playwright install chromium
npm run test:browser         # Rendering, interaction, isolation and lifecycle checks
npm run build:demo           # Static playground in demo-dist/
npm pack                    # Distributable tarball; builds automatically
```

`dist/`, `demo-dist/`, dependencies and browser screenshots are not committed.
The package is ESM with explicit CSS. Three.js remains an external runtime dependency.
Only the adapter imports chart-host concepts; the renderer and core work independently.

## License and origin

[MIT](LICENSE), copyright 2026 Open Byte Inc. Free for commercial and non-commercial use;
retain copyright and license notices. No account, commercial license or on-screen watermark
is required by this repository's license.

The initial renderer and price/volume calculations were extracted from Open Byte Inc.'s
Dinger implementation in QuantDinger and are released here under MIT by its copyright holder.
This repository has its own release history and does not change the licenses of the separate
QuantDinger applications. See [third-party notices](THIRD_PARTY_NOTICES.md).

“Dinger Charts” identifies this implementation and API; it is not a claim that 3D charts,
volume profiles, heatmaps or contour visualization were invented here.
