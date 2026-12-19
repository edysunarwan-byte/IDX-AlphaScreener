export type ScreeningCategory = 'gap_up' | 'ara' | 'rebound';

export interface OhlcvBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface FundamentalMetrics {
  per: number; // Price to Earnings Ratio (x)
  pbv: number; // Price to Book Value (x)
  roe: number; // Return on Equity (%)
  der: number; // Debt to Equity Ratio (x)
  divYield: number; // Dividend Yield (%)
  marketCapT: number; // Market Cap (Rp Triliun)
  fundamentalScore: number; // 0 - 100 composite quality & valuation score
}

export interface TechnicalMetrics {
  lastClose: number;
  prevClose: number;
  change1dPct: number;
  change5dPct: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  avgVolume20d: number;
  volumeRatio: number;
  adtvBillionIdr: number; // Average Daily Transaction Value (Rp Miliar)
  rsi14: number;
  stochK: number;
  ema10: number;
  ema20: number;
  ema50: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  atrPct: number; // ATR(14) as % of price
  closePositionInRange: number; // 0..1 ((close - low) / (high - low))
  lowerWickRatio: number; // (min(open, close) - low) / (high - low)
  drawdownFrom20dHighPct: number; // negative % from 20D high
  drawdownFrom60dHighPct: number; // negative % from 60D high
  distanceTo20dHighPct: number;
  araLimitPct: number; // 20 | 25 | 35
  araTargetPrice: number; // Exact IDX tick-rounded ARA ceiling
  technicalScore: number; // 0 - 100
}

export type ShariaIndexType = 'JII' | 'JII70' | 'ISSI' | 'Non-Syariah';
export type TelegramReportScope = 'all' | 'sharia' | 'both';

export interface TradePlan {
  strategy: ScreeningCategory;
  actionLabel: string; // e.g. "Beli Saat Open / Retest", "Breakout High D-1", "Cicil di Support"
  entryMin: number;
  entryMax: number;
  tp1: number;
  tp2: number;
  tp1Pct: number;
  tp2Pct: number;
  stopLoss: number;
  stopLossPct: number;
  riskReward: string; // e.g. "1 : 2.1"
  exitRule: string;
}

export interface StockTradePlans {
  gapUp: TradePlan;
  ara: TradePlan;
  rebound: TradePlan;
  recommendedStrategy: ScreeningCategory;
}

export interface ScreenedStock {
  ticker: string; // e.g. "BBCA"
  yahooSymbol: string; // e.g. "BBCA.JK"
  name: string;
  sector: string;
  indexGroup: string; // "LQ45" | "IDX80" | "Komoditas & Energi" | "High-Beta Mover"
  isSharia: boolean;
  shariaIndex: ShariaIndexType;
  lastBarDate: string;
  fundamental: FundamentalMetrics;
  technical: TechnicalMetrics;
  gapUpScore: number;
  estimatedGapPct: number;
  araScore: number;
  reboundScore: number;
  gapUpReasons: string[];
  araReasons: string[];
  reboundReasons: string[];
  tradePlans: StockTradePlans;
  aiCatalyst?: string;
  history: OhlcvBar[]; // Last 30 trading days for chart rendering
}

export interface IhsgSnapshot {
  symbol: string;
  lastClose: number;
  change1dPct: number;
  change5dPct: number;
  lastBarDate: string;
  ema20: number;
  rsi14: number;
  regime: 'Bullish' | 'Konsolidasi' | 'Koreksi';
}

export interface AiMarketBrief {
  generatedAt: string;
  summary: string;
  globalDrivers: string[];
  sectorFocus: string[];
  stockCatalysts: Record<string, string>;
  sources: Array<{ title: string; url: string }>;
  usedSearchGrounding: boolean;
}

export interface ScreeningRunResult {
  runId: string;
  timestamp: string;
  wibTimestamp: string;
  trigger: 'manual' | 'scheduled' | 'startup';
  universeCount: number;
  shariaUniverseCount: number;
  ihsg: IhsgSnapshot | null;
  jii: IhsgSnapshot | null;
  topGapUp: ScreenedStock[];
  topAra: ScreenedStock[];
  topRebound: ScreenedStock[];
  shariaTopGapUp: ScreenedStock[];
  shariaTopAra: ScreenedStock[];
  shariaTopRebound: ScreenedStock[];
  allScreened: ScreenedStock[];
  aiBrief: AiMarketBrief | null;
  telegramSent: boolean;
  telegramStatusMessage: string;
}

export interface SchedulerSettings {
  enabled: boolean;
  scheduleTimeWib: string; // "HH:MM" in Asia/Jakarta (default "08:15", at least 30 mins before 09:00 open)
  weekdaysOnly: boolean;
  includeAiBrief: boolean;
  telegramScope: TelegramReportScope;
  telegramChatId: string;
  hasTelegramToken: boolean;
  maskedTelegramToken: string;
  tokenSource: 'env' | 'custom' | 'none';
}

export interface DeliveryLogEntry {
  id: string;
  timestampWib: string;
  trigger: 'manual' | 'scheduled' | 'test';
  success: boolean;
  message: string;
  topTickersSummary: string;
}
