export function normalizeCandles(rows) {
  if (!Array.isArray(rows)) throw new TypeError('Candles must be an array')
  let previous = -Infinity
  return rows.map((row, index) => {
    if (!row || !Number.isSafeInteger(row.timestamp) || row.timestamp < 0 || row.timestamp > 8640000000000000 ||
      !['open', 'high', 'low', 'close', 'volume'].every(key => Number.isFinite(row[key])) || row.volume < 0 ||
      row.high < Math.max(row.open, row.close) || row.low > Math.min(row.open, row.close) ||
      (row.closed !== undefined && typeof row.closed !== 'boolean')) {
      throw new TypeError(`Invalid OHLCV candle at index ${index}`)
    }
    if (row.timestamp <= previous) throw new RangeError('Candle timestamps must be unique and ascending UTC milliseconds')
    previous = row.timestamp
    const { timestamp, open, high, low, close, volume, closed } = row
    return { timestamp, open, high, low, close, volume, ...(closed === undefined ? {} : { closed }) }
  })
}

export function normalizeRange(range) {
  if (!range || !Number.isFinite(range.from) || !Number.isFinite(range.to) || range.to <= range.from || range.to - range.from > 1e7) {
    throw new RangeError('Visible range requires finite from < to, spanning no more than 10,000,000 bars')
  }
  return { from: range.from, to: range.to }
}

export class CandleStore {
  constructor() { this.rows = []; this.range = { from: 0, to: 120 }; this.version = 0 }
  setData(rows) {
    const next = normalizeCandles(rows)
    this.rows = next
    this.version++
    this.goLatest()
  }
  update(row) {
    const next = normalizeCandles([row])[0]
    const last = this.rows.at(-1)
    if (last && next.timestamp < last.timestamp) throw new RangeError('update() accepts only the latest or a newer candle; use setData() for corrections')
    const following = this.range.to >= this.rows.length - 1
    if (last && next.timestamp === last.timestamp) this.rows[this.rows.length - 1] = next
    else {
      this.rows.push(next)
      if (following && last) this.range = { from: this.range.from + 1, to: this.range.to + 1 }
      if (!last) this.goLatest()
    }
    this.version++
  }
  prepend(rows) {
    const next = normalizeCandles(rows)
    if (!next.length) return
    if (!this.rows.length) { this.setData(next); return }
    if (next.at(-1).timestamp >= this.rows[0].timestamp) throw new RangeError('prepend() requires strictly older, non-overlapping candles')
    this.rows = [...next, ...this.rows]
    this.range = { from: this.range.from + next.length, to: this.range.to + next.length }
    this.version++
  }
  setRange(range) { this.range = normalizeRange(range) }
  goLatest() {
    const span = Math.max(20, Math.min(120, this.rows.length + 6))
    this.range = { from: this.rows.length + 3 - span, to: this.rows.length + 3 }
  }
  fitContent() { this.range = { from: -2, to: Math.max(2, this.rows.length + 2) } }
  getData() { return this.rows.map(row => ({ ...row })) }
}
