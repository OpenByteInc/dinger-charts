import { createDingerChart } from '../src/index.js'
import '../src/style.css'
import { connectKLineCharts } from '../src/adapters/klinecharts.js'
import { init, dispose } from 'klinecharts'
import { makeCandles } from './data.js'
import { copy } from './copy.js'
import './playground.css'

const all = makeCandles()
let start = 420
let end = 600
let mode = 'standalone'
let theme = 'dark'
let locale = 'en'
let timer, host, disconnect
const $ = id => document.getElementById(id)
const chart = createDingerChart($('chart'), { volumeUnit: 'units', priceUnit: 'USD' })
chart.setData(all.slice(start, end))

function translate() {
  const words = copy[locale]
  document.documentElement.lang = locale
  document.documentElement.dataset.theme = theme
  for (const node of document.querySelectorAll('[data-copy]')) node.textContent = words[node.dataset.copy]
  $('theme').textContent = words[theme === 'dark' ? 'light' : 'dark']
  $('locale').textContent = locale === 'en' ? '中文' : 'English'
  $('replay').textContent = words[timer ? 'pause' : 'replay']
  $('sample-count').textContent = `${end - start} ${words.count}`
  $('standalone').setAttribute('aria-pressed', String(mode === 'standalone'))
  $('linked').setAttribute('aria-pressed', String(mode === 'linked'))
  $('history').disabled = start === 0
  chart.setOptions({ locale, theme: { mode: theme, primary: $('accent').value }, volumeUnit: words.units })
  host?.setStyles(theme)
}
function history() {
  if (start === 0) { $('demo-status').textContent = copy[locale].done; return }
  const previous = start
  start = Math.max(0, start - 120)
  if (host) {
    const range = chart.getVisibleRange()
    host.applyMoreData(all.slice(start, previous), start > 0)
    chart.setVisibleRange({ from: range.from + previous - start, to: range.to + previous - start })
  } else chart.prepend(all.slice(start, previous))
  translate()
}
function toggleMode(next) {
  if (next === mode) return
  disconnect?.(); disconnect = null
  if (host) dispose($('host-chart'))
  host = null
  mode = next
  $('host-wrap').hidden = mode !== 'linked'
  $('chart').classList.toggle('with-host', mode === 'linked')
  if (mode === 'linked') {
    host = init($('host-chart'), { styles: theme, timezone: 'UTC', locale: locale === 'en' ? 'en-US' : 'zh-CN' })
    host.setPriceVolumePrecision(2, 2)
    host.applyNewData(all.slice(start, end))
    host.loadMore(() => history())
    disconnect = connectKLineCharts(chart, host)
  } else chart.setData(all.slice(start, end))
  translate()
  requestAnimationFrame(() => { chart.resize(); host?.resize() })
}
function step() {
  if (end >= all.length) { clearInterval(timer); timer = null; $('demo-status').textContent = copy[locale].replayDone; translate(); return }
  const bar = all[end++]
  if (host) host.updateData(bar)
  else chart.update(bar)
  $('sample-count').textContent = `${end - start} ${copy[locale].count}`
}
$('standalone').onclick = () => toggleMode('standalone')
$('linked').onclick = () => toggleMode('linked')
$('history').onclick = history
$('theme').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; translate() }
$('accent').oninput = translate
$('locale').onclick = () => { locale = locale === 'en' ? 'zh-CN' : 'en'; translate() }
$('fit').onclick = () => { if (host) host.scrollToRealTime(); else chart.fitContent() }
$('replay').onclick = () => { if (timer) { clearInterval(timer); timer = null } else timer = setInterval(step, 700); translate() }
chart.on('historyRequest', () => { if (!host) history() })
chart.on('error', error => { $('demo-status').textContent = error.message })
window.addEventListener('resize', () => host?.resize())
window.addEventListener('pagehide', () => { clearInterval(timer); disconnect?.(); chart.destroy(); if (host) dispose($('host-chart')) })
translate()

// The playground exposes its own instance for integration tests and console exploration.
window.playground = { chart, all, step, history, toggleMode, getHost: () => host }
