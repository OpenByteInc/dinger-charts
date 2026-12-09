// Observe the existing chart without owning its data loader or indicator lifecycle.
export function nativeWindow (chart) {
  const width = chart.getSize('candle_pane', 'main')?.width
  const spacing = chart.getBarSpace()
  const anchor = chart.convertToPixel({ dataIndex: 0 }, { paneId: 'candle_pane' })?.x
  if (!(width > 0) || !(spacing > 0) || !Number.isFinite(anchor)) return null
  return { left: -anchor / spacing, right: (width - anchor) / spacing }
}

export function observeChart (chart, { onChange, onData, onCrosshair }) {
  const bindings = [
    ['onVisibleRangeChange', onChange],
    ['onDataReady', onData],
    ['onCrosshairChange', onCrosshair]
  ]
  bindings.forEach(([name, handler]) => chart.subscribeAction(name, handler))
  return () => bindings.forEach(([name, handler]) => chart.unsubscribeAction(name, handler))
}

export function dataSignature (rows) {
  const first = rows[0]; const last = rows.at(-1)
  return [rows.length, first?.timestamp, last?.timestamp, last?.open, last?.high, last?.low, last?.close, last?.volume].join(':')
}
