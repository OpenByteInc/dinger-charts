import { nativeWindow, observeChart } from './chartBridge.mjs'

export function connectKLineCharts(dinger, host) {
  const required = ['getDataList', 'getSize', 'getBarSpace', 'convertToPixel', 'subscribeAction', 'unsubscribeAction', 'scrollByDistance', 'zoomAtCoordinate', 'scrollToRealTime', 'executeAction']
  if (!host || required.some(key => typeof host[key] !== 'function')) throw new TypeError('A compatible KLineCharts 9.x instance is required')
  let disconnected = false
  let sending = false
  const range = () => {
    if (disconnected) return
    const visible = nativeWindow(host)
    if (visible) dinger.setVisibleRange({ from: visible.left, to: visible.right })
  }
  const data = () => { if (!disconnected) { dinger.setData(host.getDataList()); range() } }
  const unsubscribe = observeChart(host, {
    onChange: range, onData: data,
    onCrosshair: event => {
      const row = event?.kLineData
      if (sending || !row || !Number.isFinite(row.timestamp) || !Number.isFinite(row.close)) return
      dinger.select(row.timestamp, row.close, false)
    }
  })
  const previous = dinger.setNavigationHandler(({ kind, value }) => {
    if (kind === 'pan') host.scrollByDistance(value * (host.getSize('candle_pane', 'main')?.width || 0))
    else if (kind === 'zoom') host.zoomAtCoordinate(value > 0 ? 1.15 : 1 / 1.15)
    else host.scrollToRealTime()
    range()
  })
  const unselect = dinger.on('select', sample => {
    const index = host.getDataList().findIndex(row => row.timestamp === sample.timestamp)
    if (index < 0) return
    sending = true
    try { host.executeAction('onCrosshairChange', { ...host.convertToPixel({ dataIndex: index, value: sample.price }, { paneId: 'candle_pane' }), paneId: 'candle_pane' }) }
    finally { sending = false }
  })
  let undestroy = () => {}
  const disconnect = () => {
    if (disconnected) return
    disconnected = true
    unsubscribe(); unselect(); undestroy()
    dinger.setNavigationHandler(previous)
  }
  undestroy = dinger.on('destroy', disconnect)
  try { data() } catch (error) { disconnect(); throw error }
  return disconnect
}
