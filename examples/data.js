// Deterministic, synthetic data for the offline playground. Not market quotes.
export function makeCandles(count = 720) {
  let seed = 71429
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  let close = 48000
  return Array.from({ length: count }, (_, index) => {
    const open = close
    const trend = Math.sin(index / 43) * 34 + Math.cos(index / 17) * 18
    close = Math.max(500, open + trend + (random() - 0.49) * 125)
    const volume = (5 + random() * 28) * (index % 49 < 4 ? 3.6 : 1)
    return {
      timestamp: Date.UTC(2026, 0, 5, 0, index), open,
      high: Math.max(open, close) + random() * 95,
      low: Math.min(open, close) - random() * 95,
      close, volume, closed: true
    }
  })
}
