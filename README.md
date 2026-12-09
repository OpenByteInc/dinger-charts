# Dinger Charts

**Time × price × volume, in three connected views.**

[简体中文](README.zh-CN.md) · [Try in QuantDinger](https://www.quantdinger.com/) · [Download](https://github.com/OpenByteInc/dinger-charts/releases/tag/v0.1.0) · [API](docs/API.md) · [Data model](docs/DATA_MODEL.md)

Dinger Charts is an independent, MIT-licensed browser chart library from Open Byte Inc.
Explore the same OHLCV data as **3D terrain**, **price cells**, or a **contour heatmap**.
Use it on its own or as a synchronized subchart beneath an existing candlestick chart.

**Experience it in a trading workspace:** visit [www.quantdinger.com](https://www.quantdinger.com/),
launch the app, then open **Indicators → Chart style → Dinger**. The hosted app requires sign-in.

![Dinger Charts 3D terrain with in-plot price and volume observations](https://raw.githubusercontent.com/OpenByteInc/dinger-charts/main/docs/images/terrain.png)

*Actual library rendering with synthetic demo data. Colors describe candle direction; price-bin volumes are estimated.*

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

## More views

**3D price cells** — inspect individual time/price bins, with volume shown by height.

![Dinger Charts price cells with visible top and side faces](https://raw.githubusercontent.com/OpenByteInc/dinger-charts/main/docs/images/price-cells.png)

**Contour heatmap** — read the same distribution from above; light mode follows the selected theme color.

![Dinger Charts contour heatmap in a light purple theme](https://raw.githubusercontent.com/OpenByteInc/dinger-charts/main/docs/images/contour-heatmap.png)

**Linked candlesticks** — keep your existing K-line chart and add Dinger underneath, sharing data, history and navigation.

![Dinger Charts synchronized below a KLineCharts candlestick chart](https://raw.githubusercontent.com/OpenByteInc/dinger-charts/main/docs/images/candlestick-integration.png)

All screenshots use the bundled offline playground and synthetic OHLCV data.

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

Install the prebuilt **v0.1.0** package directly from GitHub Releases:

```sh
npm install https://github.com/OpenByteInc/dinger-charts/releases/download/v0.1.0/dinger-charts-0.1.0.tgz
```

No clone, build, GitHub account or token is needed. npm installs the Three.js runtime
dependency automatically; the demo's KLineCharts dependency is not installed.

Alternatively, download the `.tgz` file from the [release page](https://github.com/OpenByteInc/dinger-charts/releases/tag/v0.1.0), then install the local file:

```sh
npm install /path/to/dinger-charts-0.1.0.tgz
```

The release includes `SHA256SUMS.txt` for download verification. This is a standard npm
package hosted on GitHub, not an npm registry publication; `npm install dinger-charts`
by name alone is not available yet. Source builds remain available through `npm ci && npm pack`.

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

`dist/`, `demo-dist/`, dependencies and diagnostic screenshots are not committed.
Selected documentation screenshots are maintained in `docs/images/` and excluded from the install package.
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
