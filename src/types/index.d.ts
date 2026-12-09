export interface Candle {
  /** UTC Unix timestamp in milliseconds. Must be unique and ascending. */
  timestamp: number;
  open: number; high: number; low: number; close: number; volume: number;
  /** The latest candle is excluded from observations unless explicitly closed. */
  closed?: boolean;
}
export type View = 'terrain' | 'cells' | 'heatmap';
export interface VisibleRange { from: number; to: number; }
export interface Theme { mode: 'light' | 'dark'; primary: string; }
export interface LocaleMessages {
  [key: string]: string | Record<string, string>;
  level: Record<string, string>; state: Record<string, string>; reason: Record<string, string>;
}
export interface ChartOptions {
  view?: View;
  theme?: Partial<Theme>;
  locale?: string;
  timeZone?: string;
  observations?: boolean;
  toolbar?: boolean;
  pricePrecision?: number;
  priceUnit?: string;
  volumeUnit?: string;
  navigation?: 'rotate' | 'pan';
  messages?: Partial<LocaleMessages>;
}
export interface Sample {
  timestamp: number; endTimestamp: number; price: number;
  estimatedVolume: number; reportedVolume: number;
  source: 'ohlcv-estimate'; volumeUnit: string;
}
export type ObservationState = 'buyer' | 'seller' | 'upThin' | 'downThin' | 'contested' | 'quiet' | 'balanced' | 'upStall' | 'downStall';
export interface PriceLevel { kind: 'center' | 'upper' | 'lower'; low: number; high: number; volume: number; share: number; }
export interface Observation {
  state: ObservationState; activity: number; movement: number; move: number; body: number;
  volume: number; change: number | null; retrace: number | null;
  startTimestamp: number; timestamp: number; close: number; count: number; levels: PriceLevel[];
}
export interface ChartEvents {
  select: Sample;
  observation: Observation | null;
  dataChange: { length: number };
  rangeChange: VisibleRange;
  historyRequest: { before: number };
  render: { source: 'ohlcv-estimate'; frames: number; priceBins: number };
  error: Error;
  destroy: undefined;
}
export interface NavigationRequest { kind: 'pan' | 'zoom' | 'latest'; value?: number; }
export type NavigationHandler = (event: NavigationRequest) => void;
export interface DingerChart {
  setData(candles: Candle[]): this;
  update(candle: Candle): this;
  prepend(candles: Candle[]): this;
  getData(): Candle[];
  getVisibleRange(): VisibleRange;
  setVisibleRange(range: VisibleRange): this;
  fitContent(): this;
  goLatest(): this;
  setOptions(options: ChartOptions): this;
  select(timestamp: number, price: number, notify?: boolean): this;
  setNavigationHandler(handler: NavigationHandler | undefined): NavigationHandler | undefined;
  on<K extends keyof ChartEvents>(event: K, listener: (payload: ChartEvents[K]) => void): () => void;
  resetView(): this;
  resize(): this;
  pause(): this;
  resume(): this;
  retry(): void;
  retryHistory(): this;
  destroy(): void;
}
export function createDingerChart(container: HTMLElement, options?: ChartOptions): DingerChart;
