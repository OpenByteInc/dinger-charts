import { DingerRenderer } from './render/DingerRenderer.js'
import { CandleStore } from './core/store.js'
import { buildCandleField } from './core/field.mjs'
import { dingerPalette } from './core/palette.mjs'
import { analyseCandles, buildJudgementEvents, completedCandles, observationAt } from './core/judgement.mjs'
import { dictionary } from './locales.js'

const mounted = new WeakMap()
const views = ['terrain', 'cells', 'heatmap']
const defaults = { view: 'terrain', theme: { mode: 'dark', primary: '#13c2c2' }, locale: 'en', timeZone: 'UTC', observations: true, toolbar: true, pricePrecision: 2, volumeUnit: '', priceUnit: '', navigation: 'rotate', messages: {} }
const glyphs = { terrain: '△', cells: '▥', heatmap: '▦', observations: '◉', navigation: '⤢', latest: '⇥', reset: '↺' }

function optionsFor(previous, patch) {
  const next = { ...previous, ...patch, theme: { ...previous.theme, ...patch.theme }, messages: { ...previous.messages, ...patch.messages } }
  if (!views.includes(next.view)) throw new RangeError('view must be terrain, cells or heatmap')
  if (!['light', 'dark'].includes(next.theme.mode) || !/^#[\da-f]{6}$/i.test(next.theme.primary)) throw new TypeError('theme requires light/dark mode and a six-digit hex primary color')
  if (!['pan', 'rotate'].includes(next.navigation)) throw new RangeError('navigation must be pan or rotate')
  if (!Number.isInteger(next.pricePrecision) || next.pricePrecision < 0 || next.pricePrecision > 12) throw new RangeError('pricePrecision must be 0–12')
  if (typeof next.observations !== 'boolean' || typeof next.toolbar !== 'boolean') throw new TypeError('observations and toolbar must be boolean')
  if (typeof next.volumeUnit !== 'string' || typeof next.priceUnit !== 'string') throw new TypeError('Units must be strings')
  new Intl.DateTimeFormat(next.locale, { timeZone: next.timeZone })
  return next
}

const element = (tag, className, parent) => {
  const node = document.createElement(tag)
  node.className = className
  parent?.appendChild(node)
  return node
}

class DingerChart {
  constructor(container, options) {
    if (typeof document === 'undefined' || !container || container.nodeType !== 1) throw new TypeError('createDingerChart requires a browser HTMLElement')
    if (mounted.has(container)) throw new Error('This container already has a Dinger chart; destroy it before remounting')
    this.options = optionsFor(defaults, options)
    this.container = container
    this.store = new CandleStore()
    this.listeners = new Map()
    this.root = element('section', 'dinger-chart', container)
    this.root.setAttribute('role', 'region')
    this.toolbar = element('div', 'dinger-toolbar', this.root)
    element('span', 'dinger-brand', this.toolbar).textContent = 'DINGER'
    const modes = element('div', 'dinger-modes', this.toolbar)
    this.buttons = {}
    for (const view of views) this.button(view, modes, () => this.setOptions({ view }))
    const tools = element('div', 'dinger-tools', this.toolbar)
    this.button('observations', tools, () => this.setOptions({ observations: !this.options.observations }))
    this.button('navigation', tools, () => this.setOptions({ navigation: this.options.navigation === 'rotate' ? 'pan' : 'rotate' }))
    this.button('latest', tools, () => this.navigate('latest'))
    this.button('reset', tools, () => this.resetView())
    const meta = element('div', 'dinger-meta', this.root)
    this.source = element('span', 'dinger-source', meta)
    this.source.tabIndex = 0
    this.legend = element('span', 'dinger-legend', meta)
    this.viewport = element('div', 'dinger-viewport', this.root)
    this.scene = element('div', 'dinger-scene', this.viewport)
    this.observation = element('div', 'dinger-observation', this.viewport)
    this.summary = element('button', 'dinger-summary', this.observation)
    this.summary.type = 'button'
    this.summary.onclick = () => { this.expanded = !this.expanded; this.renderObservation() }
    this.detail = element('div', 'dinger-evidence', this.observation)
    this.detail.hidden = true
    this.observation.onkeydown = event => {
      if (event.key === 'Escape') { this.expanded = false; this.selectedEvent = null; this.renderObservation(); this.schedule(); this.summary.focus() }
    }
    this.status = element('div', 'dinger-status', this.viewport)
    this.status.setAttribute('role', 'status')
    this.footer = element('div', 'dinger-footer', this.root)
    this.readout = element('span', 'dinger-readout', this.footer)
    this.rangeLabel = element('span', 'dinger-range', this.footer)
    this.visibility = () => this.engine?.setActive(!document.hidden && !this.paused && !this.failed)
    document.addEventListener('visibilitychange', this.visibility)
    mounted.set(container, this)
    this.applyTheme()
    this.createRenderer()
    this.schedule()
  }
  assertAlive() { if (this.destroyed) throw new Error('Dinger chart has been destroyed') }
  button(key, parent, action) {
    const button = element('button', 'dinger-button', parent)
    button.type = 'button'
    const icon = element('span', 'dinger-icon', button)
    icon.textContent = glyphs[key]
    icon.setAttribute('aria-hidden', 'true')
    const text = element('span', 'dinger-button-label', button)
    button.onclick = action
    this.buttons[key] = { button, text }
  }
  createRenderer() {
    this.engine?.destroy()
    this.scene.replaceChildren()
    this.failed = false
    this.engine = null
    try {
      this.engine = new DingerRenderer(this.scene, {
        compact: true, label: this.labels(), sceneLabel: this.copy.chart,
        onSelect: point => this.selectCell(point, true), onHover: point => { if (point) this.selectCell(point, false) },
        onEvent: event => {
          this.selectedEvent = event?.timestamp ?? null
          this.expanded = Boolean(event)
          this.renderObservation()
          this.schedule()
          if (event) this.emit('observation', observationAt(this.store.rows, event.timestamp))
        },
        onTimePan: fraction => this.navigate('pan', fraction), onTimeZoom: direction => this.navigate('zoom', direction),
        onError: () => this.fail(new Error('WebGL context lost'))
      })
      this.visibility()
    } catch (error) { this.fail(error) }
  }
  fail(error) {
    this.failed = true
    this.engine?.setActive(false)
    this.scene.style.visibility = 'hidden'
    this.status.replaceChildren()
    element('span', '', this.status).textContent = this.copy.unavailable
    const retry = element('button', 'dinger-button', this.status)
    retry.type = 'button'
    retry.textContent = this.copy.retry
    retry.onclick = () => this.retry()
    this.status.hidden = false
    queueMicrotask(() => { if (!this.destroyed) this.emit('error', error) })
  }
  retry() { this.assertAlive(); this.createRenderer(); this.schedule() }
  retryHistory() { this.assertAlive(); this.historyKey = null; this.schedule(); return this }
  applyTheme() {
    this.copy = dictionary(this.options.locale, this.options.messages)
    this.palette = dingerPalette(this.options.theme.primary, this.options.theme.mode === 'light')
    this.root.dataset.theme = this.options.theme.mode
    this.root.setAttribute('aria-label', this.copy.chart)
    for (const [key, value] of Object.entries(this.palette.css)) this.root.style.setProperty(key, value)
    this.toolbar.hidden = !this.options.toolbar
    for (const [key, { button, text }] of Object.entries(this.buttons)) {
      const label = key === 'navigation' ? this.copy[this.options.view === 'heatmap' ? 'pan' : this.options.navigation] : this.copy[key]
      button.title = label
      button.setAttribute('aria-label', label)
      text.textContent = label
      if (views.includes(key)) button.setAttribute('aria-pressed', String(key === this.options.view))
      if (key === 'observations') button.setAttribute('aria-pressed', String(this.options.observations))
      if (key === 'navigation') button.disabled = this.options.view === 'heatmap'
    }
    this.source.textContent = this.copy.source
    this.source.title = this.copy.sourceHelp
    this.legend.replaceChildren()
    if (this.options.view === 'heatmap') { element('i', 'dinger-gradient', this.legend); element('span', '', this.legend).textContent = this.copy.intensity }
    else for (const key of ['down', 'neutral', 'up']) element('span', `dinger-${key}`, this.legend).textContent = this.copy[key]
    this.renderObservation()
  }
  labels() {
    const unit = this.options.volumeUnit ? ` · ${this.options.volumeUnit}` : ''
    return {
      price: `${this.copy.price}${this.options.priceUnit ? ` · ${this.options.priceUnit}` : ''}`,
      time: `${this.copy.time} (${this.options.timeZone})`, volume: this.copy.volume + unit,
      level: key => this.copy.level[key], event: key => this.copy.state[key], inspect: this.copy.inspect,
      formatQuantity: value => this.quantity(value), formatPrice: value => this.price(value), formatTime: value => this.time(value),
      sample: (price, volume) => `${this.price(price)} · ${this.quantity(volume)}${unit}`
    }
  }
  price(value) { return new Intl.NumberFormat(this.options.locale, { maximumFractionDigits: this.options.pricePrecision }).format(value) }
  quantity(value) { return new Intl.NumberFormat(this.options.locale, { maximumFractionDigits: 2, notation: Math.abs(value) >= 100000 ? 'compact' : 'standard' }).format(value) }
  time(value) { return new Intl.DateTimeFormat(this.options.locale, { timeZone: this.options.timeZone, month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(value) }
  setData(rows) { this.assertAlive(); this.store.setData(rows); this.analysisKey = null; this.selection = null; this.selectedEvent = null; this.historyKey = null; this.changed(); return this }
  update(row) { this.assertAlive(); this.store.update(row); this.changed(); return this }
  prepend(rows) { this.assertAlive(); this.store.prepend(rows); this.analysisKey = null; this.changed(); return this }
  changed() { this.emit('dataChange', { length: this.store.rows.length }); this.rangeChanged(); this.schedule() }
  getData() { this.assertAlive(); return this.store.getData() }
  getVisibleRange() { this.assertAlive(); return { ...this.store.range } }
  setVisibleRange(range) { this.assertAlive(); this.store.setRange(range); this.rangeChanged(); this.schedule(); return this }
  fitContent() { this.assertAlive(); this.store.fitContent(); this.rangeChanged(); this.schedule(); return this }
  goLatest() { this.assertAlive(); if (this.navigationHandler) this.navigationHandler({ kind: 'latest' }); else { this.store.goLatest(); this.rangeChanged(); this.schedule() } return this }
  rangeChanged() { this.emit('rangeChange', this.getVisibleRange()) }
  setOptions(patch) { this.assertAlive(); this.options = optionsFor(this.options, patch); if (!this.options.observations) this.selectedEvent = null; this.applyTheme(); this.schedule(); return this }
  resetView() { this.assertAlive(); this.engine?.setView(this.options.view === 'cells' ? 'touch' : this.options.view); return this }
  resize() { this.assertAlive(); this.engine?.resize(); this.schedule(); return this }
  pause() { this.assertAlive(); this.paused = true; this.visibility(); return this }
  resume() { this.assertAlive(); this.paused = false; this.visibility(); this.schedule(); return this }
  setNavigationHandler(handler) { this.assertAlive(); const previous = this.navigationHandler; this.navigationHandler = handler; return previous }
  navigate(kind, value) {
    if (this.navigationHandler) { this.navigationHandler({ kind, value }); return }
    if (kind === 'latest') { this.goLatest(); return }
    const { from, to } = this.store.range
    const span = to - from
    if (kind === 'pan') this.setVisibleRange({ from: from - value * span, to: to - value * span })
    else { const width = Math.max(3, Math.min(1e6, span * (value > 0 ? 1 / 1.15 : 1.15))); const center = (from + to) / 2; this.setVisibleRange({ from: center - width / 2, to: center + width / 2 }) }
  }
  on(event, callback) {
    this.assertAlive()
    if (typeof callback !== 'function') throw new TypeError('Event listener must be a function')
    if (!this.listeners.has(event)) this.listeners.set(event, new Set())
    this.listeners.get(event).add(callback)
    return () => this.listeners.get(event)?.delete(callback)
  }
  emit(event, payload) { for (const listener of [...(this.listeners.get(event) || [])]) listener(payload) }
  schedule() {
    if (this.destroyed || this.pending) return
    this.pending = requestAnimationFrame(() => { this.pending = null; if (!this.destroyed) this.render() })
  }
  render() {
    if (this.failed || !this.engine) return
    const rows = this.store.rows
    const { from, to } = this.store.range
    this.field = buildCandleField(rows, { left: from, right: to })
    this.scene.style.visibility = this.field ? '' : 'hidden'
    this.status.hidden = Boolean(this.field)
    if (!this.field) { this.engine.clearData(); this.status.textContent = this.copy.empty; this.readout.textContent = ''; this.rangeLabel.textContent = ''; this.observation.hidden = true; return }
    const completed = completedCandles(rows)
    const last = completed.at(-1)
    const key = [completed.length, completed[0]?.timestamp, last?.timestamp, last?.open, last?.high, last?.low, last?.close, last?.volume].join(':')
    if (this.options.observations && this.analysisKey !== key) {
      this.analysis = analyseCandles(rows)
      this.events = buildJudgementEvents(rows)
      this.analysisKey = key
    }
    if (this.selectedEvent !== null && this.selectedEvent !== undefined) {
      const index = rows.findIndex(row => row.timestamp === this.selectedEvent)
      if (index < from || index >= to) this.selectedEvent = null
    }
    const inspection = this.selectedEvent != null ? observationAt(rows, this.selectedEvent) : null
    const historical = to < rows.length - 1
    this.engine.labelCopy = this.labels()
    this.engine.renderer.domElement.setAttribute('aria-label', this.copy.chart)
    this.engine.setNavigation(this.options.view === 'heatmap' ? 'pan' : this.options.navigation)
    this.engine.setData(this.field, {
      layer: 'volume', mode: this.options.view === 'cells' ? 'touch' : this.options.view,
      through: this.field.frames.length, exaggeration: 60, threshold: 0, showPath: true,
      theme: this.options.theme.mode, palette: this.palette, lastPrice: historical ? undefined : rows.at(-1)?.close,
      levels: this.options.observations ? (inspection?.levels || (!historical ? this.analysis?.levels : []) || []) : [],
      events: this.options.observations ? this.events || [] : [], selectedEvent: this.selectedEvent
    })
    if (this.selection) this.select(this.selection.timestamp, this.selection.price, false)
    else this.selectCell({ t: this.field.frames.length - 1, p: this.priceIndex(this.field.frames.at(-1).close) }, false)
    this.rangeLabel.textContent = `${this.time(this.field.frames[0].timestamp)} — ${this.time(this.field.frames.at(-1).endTimestamp)}`
    this.renderObservation()
    this.emit('render', { source: 'ohlcv-estimate', frames: this.field.frames.length, priceBins: this.field.prices.length })
    const first = rows[0]?.timestamp
    if (from <= 1 && first !== undefined && this.historyKey !== first) { this.historyKey = first; this.emit('historyRequest', { before: first }) }
  }
  priceIndex(price) { return Math.max(0, Math.min(this.field.prices.length - 1, Math.floor((price - this.field.prices[0]) / this.field.priceStep))) }
  select(timestamp, price, notify = true) {
    this.assertAlive()
    if (!Number.isFinite(timestamp) || !Number.isFinite(price)) throw new TypeError('Selection requires finite timestamp and price')
    this.selection = { timestamp, price }
    if (!this.field) return this
    const t = this.field.frames.findIndex(frame => timestamp >= frame.timestamp && timestamp <= frame.endTimestamp)
    if (t >= 0) this.selectCell({ t, p: this.priceIndex(price) }, notify)
    return this
  }
  selectCell(point, notify) {
    const frame = this.field?.frames[point.t]
    const cell = frame?.cells[point.p]
    if (!cell) return
    this.selection = { timestamp: frame.timestamp, price: cell.price }
    this.engine?.setSelection(point)
    const sample = { ...this.selection, endTimestamp: frame.endTimestamp, estimatedVolume: cell.volume, reportedVolume: frame.volume, source: 'ohlcv-estimate', volumeUnit: this.options.volumeUnit }
    this.readout.textContent = `${this.time(sample.timestamp)} · ${this.price(sample.price)} · ${this.quantity(sample.estimatedVolume)} ${sample.volumeUnit}`
    if (notify) this.emit('select', sample)
  }
  renderObservation() {
    if (!this.observation) return
    this.observation.hidden = !this.options.observations || !this.store.rows.length
    const current = this.selectedEvent != null ? observationAt(this.store.rows, this.selectedEvent) : this.analysis
    this.summary.textContent = `${this.copy.observations}${current?.state ? ` · ${this.copy.state[current.state]}` : ''} ${this.expanded ? '⌃' : '⌄'}`
    this.summary.setAttribute('aria-expanded', String(Boolean(this.expanded)))
    this.summary.title = this.copy.observationHelp
    this.detail.hidden = !this.expanded
    if (!this.expanded) return
    this.detail.replaceChildren()
    if (!current?.state) { this.detail.textContent = this.copy.insufficient; return }
    const close = element('button', 'dinger-close', this.detail)
    close.type = 'button'; close.textContent = '×'; close.setAttribute('aria-label', this.copy.close)
    close.onclick = () => { this.expanded = false; this.selectedEvent = null; this.renderObservation(); this.schedule(); this.summary.focus() }
    element('p', 'dinger-explanation', this.detail).textContent = this.copy.reason[current.state]
    const metrics = element('dl', 'dinger-metrics', this.detail)
    for (const [label, value] of [
      [this.copy.recentVolume, `${this.quantity(current.volume)} ${this.options.volumeUnit}`],
      [this.copy.activity, `${this.quantity(current.activity)}×`],
      [this.copy.change, current.change == null ? '—' : new Intl.NumberFormat(this.options.locale, { style: 'percent', maximumFractionDigits: 2, signDisplay: 'exceptZero' }).format(current.change)]
    ]) { const item = element('div', '', metrics); element('dt', '', item).textContent = label; element('dd', '', item).textContent = value }
    element('small', '', this.detail).textContent = `${this.copy.complete} · ${this.time(current.timestamp)}`
  }
  destroy() {
    if (this.destroyed) return
    try { this.emit('destroy') } finally {
      this.destroyed = true
      cancelAnimationFrame(this.pending)
      document.removeEventListener('visibilitychange', this.visibility)
      this.engine?.destroy()
      this.listeners.clear()
      this.root.remove()
      mounted.delete(this.container)
    }
  }
}

export const createDingerChart = (container, options = {}) => new DingerChart(container, options)
