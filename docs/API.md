# API · 0.1

## Creation

`createDingerChart(container, options?)` returns a chart instance. Import
`dinger-charts/style.css` once in your application. Only one chart may own a container;
destroy it before remounting. Unrelated child elements are preserved.

| Option | Default | Meaning |
| --- | --- | --- |
| `view` | `terrain` | `terrain`, `cells`, `heatmap` |
| `theme` | `{ mode: 'dark', primary: '#13c2c2' }` | Partial theme updates; primary is a six-digit hex color |
| `locale` | `en` | `en` / `zh-CN` copy; other valid Intl locales use English copy unless overridden |
| `timeZone` | `UTC` | An Intl-supported zone, e.g. `Asia/Shanghai` |
| `pricePrecision` | `2` | Integer from 0 through 12 |
| `priceUnit`, `volumeUnit` | empty | Source units for labels; never automatically inferred |
| `observations` | `true` | In-plot descriptive observations and guides |
| `toolbar` | `true` | Built-in view and navigation controls |
| `navigation` | `rotate` | `rotate` or `pan`; heatmap always pans time |
| `messages` | empty | Override locale labels, including `state`, `reason`, `level` maps |

## Data and time

- `setData(candles)`: validate and replace the data; reset to the latest view. Pass `[]` to clear.
- `update(candle)`: replace the final timestamp or append a newer one. Does not pull a historical view forward.
- `prepend(candles)`: add strictly older, non-overlapping history. Shift logical indices to keep the same candles onscreen.
- `getData()`: returns defensive copies. Changing them cannot alter chart state.
- `getVisibleRange()` / `setVisibleRange({ from, to })`: fractional logical candle indices; `to` is exclusive. Negative indices and right-hand blank space are allowed. No artificial weekend candles are inserted.
- `fitContent()`: show all loaded candles. `goLatest()`: return to the latest data.
- `select(timestamp, price, notify = true)`: select the nearest visible price bin. A grouped sample returns the first and last timestamp of that group.

Mutations validate before changing data. Invalid input throws `TypeError` or `RangeError`.
Timestamps must be unique ascending integer UTC milliseconds in the JavaScript Date range.
OHLC values must be finite with low ≤ open/close ≤ high; volume must be finite and nonnegative.
Negative prices, flat bars, zero volume and irregular trading sessions are supported.

Rendering coalesces updates into animation frames. Values in a grouped cell are estimated
totals over that cell's time range, not an average candle quantity. Visible geometry is
limited to 240 time samples and 64 price bins.

## History loading

```js
let loading = false
let stopped = false
const unsubscribe = chart.on('historyRequest', async ({ before }) => {
  if (loading || stopped) return
  loading = true
  try {
    const earlier = await yourDataSource.loadBefore(before)
    if (!stopped && earlier.length) chart.prepend(earlier)
  } catch (error) {
    // Show a host-owned retry control; call chart.retryHistory() when selected.
    showHistoryError(error)
  } finally {
    loading = false
  }
})

// During unmount, also abort or ignore pending data-source requests.
stopped = true
unsubscribe()
```

`historyRequest` is emitted when the visible range approaches the left edge, at most once
for each first loaded timestamp. New history permits another request. An empty response
stops automatic requests at that boundary; `retryHistory()` explicitly permits another.
The library itself never fetches data. Abort your data-source requests before destroying
the chart, or ignore their late responses.

## Events

`on(name, callback)` returns an unsubscribe function. Unsubscribe removes only that listener.

| Event | Payload |
| --- | --- |
| `select` | `{ timestamp, endTimestamp, price, estimatedVolume, reportedVolume, source, volumeUnit }` |
| `observation` | Selected historical observation and its contemporaneous levels |
| `rangeChange` | `{ from, to }` |
| `dataChange` | `{ length }` |
| `historyRequest` | `{ before }` in UTC milliseconds |
| `render` | `{ source: 'ohlcv-estimate', frames, priceBins }` |
| `error` | Rendering error; invalid input instead throws synchronously |
| `destroy` | No payload; before resources are released |

`reportedVolume` in a sample is the sum of the source candles in that time group;
`estimatedVolume` is only the selected price bin's allocated portion. Neither is money flow.

## Appearance and lifecycle

`setOptions(patch)` merges theme/message options. `resetView()` restores the camera.
`resize()` is available for host layout changes; a ResizeObserver also updates the renderer.
`pause()` / `resume()` control the render loop. Hidden browser tabs pause rendering.
`retry()` recreates WebGL after a rendering failure. `destroy()` is idempotent and removes
the chart's DOM, listeners, animation frames and GPU resources. Calls after destruction
throw, except a repeated `destroy()`.

## Chart-host integration

For standalone use, Dinger owns its visible range. To synchronize another chart library:

1. Feed the same candles to both charts.
2. Send the host's logical visible range to `setVisibleRange` on pan/zoom.
3. Use `setNavigationHandler(handler)` to delegate Dinger gestures to the host. The handler
   receives `{ kind: 'pan' | 'zoom' | 'latest', value? }`; pan is a fraction of visible width,
   positive for dragging right, and zoom is +1/-1. The previous handler is returned.
4. Synchronize crosshairs via `select(..., false)` and the `select` event; suppress feedback loops.
5. Own history requests in one place. Disconnect before destroying the host.

With the bundled KLineCharts adapter, the host is authoritative for the time window. Use
the host API for programmatic range/fit operations; Dinger's toolbar and `goLatest()`
delegate to it. Other major KLineCharts versions, other chart engines and native widgets
are not automatically compatible.

## Packaging

The package exports ESM, CSS and TypeScript declarations. It has no CommonJS or native SDK
entry point. Three.js is a declared runtime dependency; React, Vue and KLineCharts are not
required by the core. Browser bundles should include Three.js normally. No runtime CDN
requests are made by the library.
