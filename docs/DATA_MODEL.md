# What the chart measures

## Coordinates and colors

- X: time, using source candle indices and timestamps; session gaps stay gaps in the source series.
- Y: price bins.
- Z: estimated volume in a time/price bin, in the caller's original unit.

The three views use the same field. Terrain adds bounded interpolation for display;
price cells retain discrete bin heights; the heatmap shows volume intensity with contours.
Interpolating the terrain does not generate more trades or change sample quantities.

Terrain/cell colors describe the volume-weighted candle body/range ratio. Ratios above
0.08 are upward, below -0.08 downward, and the rest neutral. The colors do **not** indicate
aggressor buys/sells. Heatmap colors instead describe estimated volume intensity.

## OHLCV allocation

For each source candle with volume V, low L and high H, a bin [a, b] receives:

`V × overlap([L, H], [a, b]) / (H − L)`

A flat candle assigns all its volume to one bin. All bins together preserve the reported
candle volume, including when neighboring time samples are grouped for performance.
The model cannot recover the intrabar price path or actual executions at individual prices.

Candles must contain the unit declared by `volumeUnit`. In particular, contract counts,
shares, base-asset units and quote-asset turnover are different quantities. The library
does not multiply volume by a close price and call the result capital inflow.

## Descriptive observations

The final bar is assumed forming unless it has `closed: true`. Earlier bars are treated
as completed. A historical event uses only its own completed history, so later prices
cannot change that event's evidence.

The most recent 3 completed candles are compared with the preceding 20:

- Activity: recent mean volume divided by baseline mean volume.
- Movement: recent close-to-open displacement divided by baseline mean high–low range.
- Reported volume: the sum of those 3 source candles, not a visible terrain total.
- Net price change: close-to-open percentage, omitted for nonpositive starting prices.

Aligned directional progress requires |movement| ≥ 0.6, a matching volume-weighted
body/range ratio ≥ 0.25 and at least 2 of 3 candle bodies in that direction. Activity ≥ 1
distinguishes ordinary progress from a low-volume move. Activity ≥ 1.5 with |movement| < 0.6
is labeled activity with little progress. Activity < 0.6 otherwise indicates quiet trading.

Before directional classification, high-volume retracements are detected: activity ≥ 1.5,
an excursion ≥ 0.8 baseline ranges and > 1.5 times the opposite excursion, with at least
65% given back/recovered. These are price observations, not proof of passive absorption.
Zero baseline range, missing volume or insufficient history suppresses the observation.

Only state changes separated by at least 5 bars produce pins. The display selects at most
4 desktop / 2 compact pins. All pins remain anchored by timestamp when older history loads.

## Estimated price clusters

Up to 60 completed candles produce an estimated volume profile. Its largest bin is the
volume center. Upper/lower clusters are other local peaks on the corresponding side of
the reference close, at least 2 bins away and with at least 25% of the center's volume.
These are historical concentrations, not confirmed support/resistance or predictions.
Inspecting an older event uses the levels known at that timestamp. Latest-only guides
are hidden when navigating history. Loading earlier bars can refine a shorter-than-60-bar
profile; it does not introduce future data into the event's 23-bar evidence.

## Scope

Version 0.1 accepts OHLCV only. It does not yet accept tick trades, aggressor-side volume,
order-book snapshots or liquidation feeds. Those need explicit data adapters and distinct
source labels in a future release. The library is a visualization tool, not a validated
trading strategy, forecast or automatic order system.
