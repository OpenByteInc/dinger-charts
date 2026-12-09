import type { DingerChart } from './index.js';

/** KLineCharts 9.x only. Disconnect before disposing the host chart. */
export function connectKLineCharts(dinger: DingerChart, host: object): () => void;
