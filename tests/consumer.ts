import { createDingerChart, type Candle, type DingerChart } from 'dinger-charts';
import { connectKLineCharts } from 'dinger-charts/adapters/klinecharts';

declare const node: HTMLElement;
declare const candles: Candle[];
declare const host: object;
const chart: DingerChart = createDingerChart(node, { view: 'terrain', theme: { primary: '#13c2c2' }, messages: { state: { buyer: 'Advance' } } });
chart.setData(candles).update(candles[0]).prepend(candles).setOptions({ observations: false });
chart.setVisibleRange({ from: -10, to: 120 }).select(1, 100, false);
chart.on('select', sample => sample.estimatedVolume.toFixed(2));
chart.on('historyRequest', event => event.before.toFixed());
chart.on('error', error => error.message.toUpperCase());
const disconnect: () => void = connectKLineCharts(chart, host);
disconnect();
// @ts-expect-error Only supported views can be selected.
chart.setOptions({ view: 'unsupported' });
// @ts-expect-error Event names are part of the public contract.
chart.on('unknown', () => {});
chart.destroy();
