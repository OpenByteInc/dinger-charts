import { readFile, readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const { createDingerChart } = await import('../dist/dinger-charts.js')
assert.equal(typeof createDingerChart, 'function', 'Package must import without browser globals')
const assets = await readdir(new URL('../demo-dist/assets/', import.meta.url))
const styles = await Promise.all(assets.filter(name => name.endsWith('.css')).map(name => readFile(new URL(`../demo-dist/assets/${name}`, import.meta.url), 'utf8')))
assert.ok(styles.some(style => style.includes('.dinger-chart')), 'Production playground must include the chart stylesheet')
for (const name of ['three-MIT.txt', 'klinecharts-Apache-2.0.txt', 'klinecharts-NOTICE.txt']) {
  assert.ok((await readFile(new URL(`../demo-dist/licenses/${name}`, import.meta.url), 'utf8')).length > 0)
}
console.log('SSR import, production chart CSS and third-party notices verified.')
