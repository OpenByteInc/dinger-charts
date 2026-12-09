export const locales = {
  en: {
    chart: 'Dinger time–price–volume chart', terrain: '3D terrain', cells: 'Price cells', heatmap: 'Contour heatmap',
    observations: 'Price / volume', rotate: 'Rotate 3D', pan: 'Move time', latest: 'Latest', reset: 'Reset view',
    source: 'OHLCV distribution estimate', sourceHelp: 'Reported candle volume is distributed across its low–high range. Price-bin quantities are estimates, not individual trades, order-book depth or capital flows.',
    up: '↑ Up candle', down: '↓ Down candle', neutral: '— Neutral', intensity: 'Low → High',
    empty: 'Add candle data to explore', unavailable: '3D rendering is unavailable. Enable WebGL 2 or try another browser.', retry: 'Retry',
    time: 'X · Time', price: 'Y · Price', volume: 'Z · Estimated bin volume', inspect: 'Inspect this observation',
    close: 'Close observation', recentVolume: 'Reported volume · 3 bars', activity: 'Relative volume', change: 'Net price change',
    complete: 'Through completed bar', insufficient: 'Waiting for 23 completed candles with volume and price range.',
    observationHelp: 'Descriptive price / volume observations; not measured buy/sell flow or trading instructions.',
    level: { center: 'Volume center', upper: 'Upper cluster', lower: 'Lower cluster' },
    state: { buyer: 'Upward progress', seller: 'Downward progress', upThin: 'Low-volume rise', downThin: 'Low-volume decline', contested: 'Activity, little progress', quiet: 'Quiet trading', balanced: 'Balanced', upStall: 'Rise retraced', downStall: 'Decline retraced' },
    reason: {
      buyer: 'Price advanced with above-baseline activity.', seller: 'Price declined with above-baseline activity.',
      upThin: 'Price advanced on below-baseline volume.', downThin: 'Price declined on below-baseline volume.',
      contested: 'Volume increased while net price movement remained small.', quiet: 'Reported volume was below its recent baseline.', balanced: 'No pronounced directional price / volume pattern.',
      upStall: 'Higher activity accompanied a rise that was mostly given back.', downStall: 'Higher activity accompanied a decline that was mostly recovered.'
    }
  },
  'zh-CN': {
    chart: 'Dinger 时间、价格与成交量图表', terrain: '3D 山地', cells: '3D 触价', heatmap: '俯视热力',
    observations: '价量观察', rotate: '旋转 3D', pan: '移动时间', latest: '回到最新', reset: '重置视角',
    source: '价位分布估算', sourceHelp: '将每根 K 线的真实成交量分配到其最高价与最低价之间。各价位的量是估算，不是逐笔成交、挂单深度或资金流入。',
    up: '↑ 阳线', down: '↓ 阴线', neutral: '— 中性', intensity: '低 → 高',
    empty: '传入 K 线数据，开始探索', unavailable: '暂时无法绘制 3D 图表，请启用 WebGL 2 或尝试其他浏览器。', retry: '重试',
    time: 'X · 时间', price: 'Y · 价格', volume: 'Z · 价位量（估算）', inspect: '查看这处价量观察',
    close: '关闭观察', recentVolume: '真实成交量 · 3 根', activity: '相对成交量', change: '价格净变化',
    complete: '截至已完成 K 线', insufficient: '等待 23 根有成交量和价格波动的已完成 K 线。',
    observationHelp: '仅描述价量表现，不是实测主动买卖力量或交易指令。',
    level: { center: '成交中枢', upper: '上方密集区', lower: '下方密集区' },
    state: { buyer: '向上推进', seller: '向下推进', upThin: '缩量上行', downThin: '缩量下行', contested: '放量争夺', quiet: '交投清淡', balanced: '价量均衡', upStall: '上涨回吐', downStall: '下跌收回' },
    reason: {
      buyer: '价格上行，成交活跃度高于近期基准。', seller: '价格下行，成交活跃度高于近期基准。',
      upThin: '价格上行，成交量低于近期基准。', downThin: '价格下行，成交量低于近期基准。',
      contested: '成交放大，但价格净位移较小。', quiet: '成交量低于近期基准。', balanced: '暂无突出的方向性价量表现。',
      upStall: '成交放大，但这段上涨大部分被回吐。', downStall: '成交放大，但这段下跌大部分被收回。'
    }
  }
}

export function dictionary(locale, overrides = {}) {
  const base = locales[locale] || locales.en
  return { ...base, ...overrides, level: { ...base.level, ...overrides.level }, state: { ...base.state, ...overrides.state }, reason: { ...base.reason, ...overrides.reason } }
}
