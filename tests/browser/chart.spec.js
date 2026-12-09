import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.dinger-scene canvas')).toBeVisible()
  await expect(page.locator('.live-price-label')).toBeAttached()
})
test('renders every mode, theme and custom accent without browser errors', async ({ page }, testInfo) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  for (const name of ['Price cells', 'Contour heatmap', '3D terrain']) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.dinger-status')).toBeHidden()
  }
  await page.screenshot({ path: testInfo.outputPath('dark-terrain.png'), fullPage: true })
  await page.locator('#theme').click()
  await expect(page.locator('.dinger-chart')).toHaveAttribute('data-theme', 'light')
  await page.locator('#accent').fill('#8a4dce')
  await page.getByRole('button', { name: 'Contour heatmap', exact: true }).click()
  await expect(page.locator('.contour-label').first()).toBeAttached()
  await page.screenshot({ path: testInfo.outputPath('light-heatmap.png'), fullPage: true })
  expect(errors).toEqual([])
})
test('history prepends preserve the visible candles and live updates preserve a historical viewport', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { chart, all } = window.playground
    chart.setData(all.slice(200, 400))
    chart.setVisibleRange({ from: 20, to: 100 })
    const time = chart.getData()[20].timestamp
    chart.prepend(all.slice(100, 200))
    const afterPrepend = chart.getVisibleRange()
    chart.update(all[400])
    const afterUpdate = chart.getVisibleRange()
    let rejected = false
    try { chart.update({ ...all[400], volume: -1 }) } catch { rejected = true }
    return { time, visibleTime: chart.getData()[afterPrepend.from].timestamp, afterPrepend, afterUpdate, rejected, count: chart.getData().length }
  })
  expect(result.time).toBe(result.visibleTime)
  expect(result.afterUpdate).toEqual(result.afterPrepend)
  expect(result.rejected).toBe(true)
  expect(result.count).toBe(301)
})
test('KLineCharts host pan, data updates and crosshair are linked and detach safely', async ({ page }, testInfo) => {
  await page.locator('#linked').click()
  await expect(page.locator('#host-chart canvas').first()).toBeVisible()
  const result = await page.evaluate(async () => {
    const { chart, getHost, step } = window.playground
    const host = getHost()
    const before = chart.getVisibleRange()
    host.scrollByDistance(200, 0)
    await new Promise(resolve => setTimeout(resolve, 120))
    const after = chart.getVisibleRange()
    step()
    await new Promise(resolve => setTimeout(resolve, 120))
    const rows = host.getDataList()
    const visible = chart.getVisibleRange()
    const index = Math.max(0, Math.min(rows.length - 2, Math.floor((visible.from + visible.to) / 2)))
    const selected = rows[index]
    host.executeAction('onCrosshairChange', { ...host.convertToPixel({ dataIndex: index, value: selected.close }, { paneId: 'candle_pane' }), paneId: 'candle_pane' })
    await new Promise(resolve => requestAnimationFrame(resolve))
    const date = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(selected.timestamp)
    const hostToDinger = document.querySelector('.dinger-readout').textContent.startsWith(date)
    let selectedByDinger
    const onCrosshair = event => { selectedByDinger = event.kLineData?.timestamp }
    host.subscribeAction('onCrosshairChange', onCrosshair)
    chart.select(rows[index + 1].timestamp, rows[index + 1].close)
    host.unsubscribeAction('onCrosshairChange', onCrosshair)
    return { before, after, sameCount: rows.length === chart.getData().length, sameLast: rows.at(-1).timestamp === chart.getData().at(-1).timestamp, hostToDinger, dingerToHost: selectedByDinger === rows[index + 1].timestamp }
  })
  expect(result.after.from).not.toBe(result.before.from)
  expect(result.sameCount).toBe(true)
  expect(result.sameLast).toBe(true)
  expect(result.hostToDinger).toBe(true)
  expect(result.dingerToHost).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('linked.png'), fullPage: true })
  await page.locator('#standalone').click()
  await expect(page.locator('#host-wrap')).toBeHidden()
  await expect(page.locator('.dinger-status')).toBeHidden()
})
test('empty data clears old geometry; observations can be disabled and inspected in the plot', async ({ page }) => {
  await page.locator('.dinger-summary').click()
  await expect(page.locator('.dinger-evidence')).toBeVisible()
  await expect(page.locator('.dinger-metrics dd')).toHaveCount(3)
  await page.getByRole('button', { name: 'Price / volume', exact: true }).click()
  await expect(page.locator('.dinger-observation')).toBeHidden()
  await page.evaluate(() => window.playground.chart.setData([]))
  await expect(page.getByText('Add candle data to explore')).toBeVisible()
  await expect(page.locator('.live-price-label')).toHaveCount(0)
})
test('mobile controls remain reachable and locale switches all chart copy', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#locale').click()
  await page.getByRole('button', { name: '俯视热力', exact: true }).click()
  await expect(page.getByText('价位分布估算', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('mobile.png'), fullPage: true })
})
test('multiple instances isolate state and repeated destruction releases their DOM', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createDingerChart } = await import('/src/index.js')
    const parent = document.createElement('div')
    parent.style.cssText = 'width:600px;height:350px'
    document.body.append(parent)
    const original = window.playground.chart.getData().length
    const second = createDingerChart(parent, { toolbar: false, theme: { mode: 'light' } })
    second.setData(window.playground.all.slice(0, 30))
    await new Promise(resolve => requestAnimationFrame(resolve))
    const count = second.getData().length
    second.destroy(); second.destroy()
    const left = parent.childElementCount
    const third = createDingerChart(parent)
    third.destroy()
    parent.remove()
    return { count, left, original, unchanged: window.playground.chart.getData().length }
  })
  expect(result.count).toBe(30)
  expect(result.left).toBe(0)
  expect(result.unchanged).toBe(result.original)
})
test('missing WebGL produces an actionable error without destroying unrelated content', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createDingerChart } = await import('/src/index.js')
    const parent = document.createElement('div')
    parent.innerHTML = '<span>Owned by host</span>'
    document.body.append(parent)
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = () => null
    let chart
    try { chart = createDingerChart(parent) } finally { HTMLCanvasElement.prototype.getContext = original }
    const message = parent.textContent
    chart.destroy()
    const remaining = parent.textContent
    parent.remove()
    return { message, remaining }
  })
  expect(result.message).toContain('Enable WebGL 2')
  expect(result.remaining).toBe('Owned by host')
})
