# Dinger Charts

**以时间、价格、成交量三个维度，观察同一份行情。**

[English](README.md) · [API 文档](docs/API.md) · [数据说明](docs/DATA_MODEL.md)

Dinger Charts 是 Open Byte Inc. 开发的独立 MIT 图表库，提供 **3D 山地、3D 触价、俯视热力与等高线**。
可以单独使用，也可以作为现有 K 线图的联动附图。

核心不依赖 Vue、React、QuantDinger 服务、登录账号或行情供应商。调用方传入数据即可使用，
图表库不会请求行情、上传数据、发送遥测或执行交易。

## 第一版功能

- 三种视图切换，自由旋转、平移时间与键盘操作。
- 明暗主题、随主色变化的配色、中英文及自定义文案。
- 实时更新最新 K 线、追加新 K 线、向前补历史并保持原有视窗位置。
- 在图内显示可开关的价量观察和历史状态标记。
- TypeScript 类型声明、React/Vue 3 接入示例。
- 可选 KLineCharts 9.x 适配器，联动缩放、历史加载与十字光标。

**数据口径：** K 线总成交量使用调用方提供的真实值；各价格格子的成交量按最高价至最低价
均匀分配，因此属于“价位分布估算”。不是实测主动买卖量、盘口挂单或资金净流入。
触价视图在这一版也不代表真实逐价成交足迹。具体见[数据说明](docs/DATA_MODEL.md)。

## 本地运行

建议使用 Node.js 22 LTS，最低版本 20.19。

```sh
git clone https://github.com/OpenByteInc/dinger-charts.git
cd dinger-charts
npm ci
npm run dev
```

打开终端显示的地址。演示使用明确标注的模拟 OHLCV 数据，可离线运行、补载历史和回放更新。
演示不连接交易所，也不把模拟价格显示为实时行情。

## 接入自己的系统

在图表库目录运行 `npm pack`，得到 `dinger-charts-0.1.0.tgz`。在自己的项目安装：

```sh
npm install /path/to/dinger-charts-0.1.0.tgz
```

```js
import { createDingerChart } from 'dinger-charts'
import 'dinger-charts/style.css'

const chart = createDingerChart(document.querySelector('#chart'), {
  locale: 'zh-CN',
  view: 'terrain',
  theme: { mode: 'light', primary: '#13c2c2' },
  priceUnit: 'USDT',
  volumeUnit: 'BTC',
  observations: true
})

chart.setData(candles)
chart.update(latestCandle)
chart.prepend(olderCandles)
```

容器需要有高度，例如 `<div id="chart" style="height:480px"></div>`。
数据字段为 `timestamp, open, high, low, close, volume`，时间戳使用 **UTC 毫秒**，按时间升序且不能重复。
`update` 只替换最后一根或追加更新的 K 线；`prepend` 只接受不重叠的更早数据。
离开页面时调用 `chart.destroy()` 释放事件和 WebGL 资源。

最后一根默认视为尚未完成，不进入价量观察；数据源确认收盘后可设置 `closed: true`。
原始成交量单位由调用方设置，合约张数、股票股数和币数量不能混为一谈。

## 与现有 K 线联动

```js
import { connectKLineCharts } from 'dinger-charts/adapters/klinecharts'
const disconnect = connectKLineCharts(chart, existingKlineChart)
```

适配器面向 KLineCharts 9.x，已使用 9.8.0 验证。由主图管理行情、补历史、指标和时间视窗；
不重复请求数据。销毁主图前先调用 `disconnect()`。其他图表引擎可以通过通用事件和范围接口接入。

React 和 Vue 3 组件示例在 `examples/react`、`examples/vue`；网页演示在 `examples/main.js`。
桌面软件可用支持 WebGL 2 的 WebView 接入；当前不是原生移动端 SDK。

## 测试与构建

```sh
npm run check
npx playwright install chromium
npm run test:browser
npm run build:demo
npm pack
```

GitHub 源码开源与 npm 注册表发布是两件事；当前安装说明以源码构建的压缩包为准。
发布包包含 ESM、CSS、类型声明和许可证，Three.js 为独立运行时依赖。

## 许可证

本仓库单独使用 [MIT](LICENSE)，可免费商用、修改、分发和接入闭源软件，需保留版权及许可证声明。
不要求 QuantDinger 账号、商业授权或强制界面水印。其他 QuantDinger 仓库仍遵循各自的许可证。

初始图表来自 Open Byte Inc. 的 Dinger 实现，由版权方在此单独以 MIT 发布；之后在本仓库独立维护。
名称代表这一实现及其接口，不主张 3D 图、成交量分布、热力图或等高线本身为首创。
