import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CandleStore, normalizeCandles } from '../../src/core/store.js'
import { analyseCandles, buildJudgementEvents, observationAt } from '../../src/core/judgement.mjs'
import { dictionary } from '../../src/locales.js'

const bar = (timestamp, extra = {}) => ({ timestamp, open: 100, high: 105, low: 95, close: 102, volume: 100, ...extra })
test('malformed, duplicate and unordered input cannot mutate existing data', () => {
  const store = new CandleStore()
  store.setData([bar(1), bar(2)])
  for (const bad of [[bar(1), bar(1)], [bar(2), bar(1)], [bar(3, { open: 106 })], [bar(3, { volume: -1 })], [bar(3, { close: Infinity })], [bar(0.5)], [bar(3, { closed: 'yes' })]]) {
    assert.throws(() => store.setData(bad))
    assert.deepEqual(store.getData(), [bar(1), bar(2)])
  }
  assert.throws(() => store.setRange({ from: 0, to: Infinity }))
  assert.throws(() => store.setRange({ from: 10, to: 10 }))
})
test('the library owns defensive copies instead of mutating caller data', () => {
  const input = [bar(1), bar(2)]
  const store = new CandleStore()
  store.setData(input)
  input[0].close = 1000
  store.getData()[1].volume = 0
  assert.equal(store.rows[0].close, 102)
  assert.equal(store.rows[1].volume, 100)
})
test('history prepend retains the visible candle timestamps and rejects overlaps atomically', () => {
  const store = new CandleStore()
  store.setData([bar(3), bar(4), bar(5)])
  store.setRange({ from: 1, to: 3 })
  store.prepend([bar(1), bar(2)])
  assert.deepEqual(store.range, { from: 3, to: 5 })
  assert.equal(store.rows[store.range.from].timestamp, 4)
  assert.throws(() => store.prepend([bar(1)]), /non-overlapping/)
  assert.equal(store.rows.length, 5)
})
test('live candles replace the latest bar and append without pulling history viewers forward', () => {
  const store = new CandleStore()
  store.setData(Array.from({ length: 100 }, (_, index) => bar(index)))
  const following = { ...store.range }
  store.update(bar(99, { close: 104 }))
  assert.equal(store.rows.length, 100)
  assert.deepEqual(store.range, following)
  store.update(bar(100))
  assert.equal(store.range.from, following.from + 1)
  store.setRange({ from: 2, to: 22 })
  store.update(bar(101))
  assert.deepEqual(store.range, { from: 2, to: 22 })
  assert.throws(() => store.update(bar(20)), /latest/)
})
test('an explicitly closed final candle participates in observations without a fake future bar', () => {
  const rows = Array.from({ length: 23 }, (_, i) => bar(i, i > 19 ? { open: 100 + (i - 20) * 5, low: 95, high: 120, close: 105 + (i - 20) * 5, volume: 160 } : {}))
  assert.equal(analyseCandles(rows).reason, 'short')
  rows.at(-1).closed = true
  assert.equal(analyseCandles(rows).timestamp, 22)
  assert.equal(observationAt(rows, 22).timestamp, 22)
  assert.ok(buildJudgementEvents(rows).every(event => event.timestamp <= 22))
})
test('supported locales have identical nested keys and custom copy does not mutate defaults', () => {
  const en = dictionary('en'), zh = dictionary('zh-CN')
  for (const object of ['level', 'state', 'reason']) assert.deepEqual(Object.keys(en[object]).sort(), Object.keys(zh[object]).sort())
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  const custom = dictionary('en', { state: { buyer: 'Advance' } })
  assert.equal(custom.state.buyer, 'Advance')
  assert.equal(dictionary('en').state.buyer, 'Upward progress')
})
test('negative prices and zero-volume candles remain valid without synthetic turnover', () => {
  const [row] = normalizeCandles([bar(1, { open: -5, high: -2, low: -8, close: -4, volume: 0 })])
  assert.equal(row.volume, 0)
  assert.equal(row.close, -4)
})
