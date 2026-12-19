import type {
  FundamentalMetrics,
  IhsgSnapshot,
  OhlcvBar,
  ScreenedStock,
  ScreeningCategory,
  StockTradePlans,
  TechnicalMetrics,
  TradePlan,
} from '../types/screener.ts';
import { IDX_UNIVERSE_CLEAN, type IdxUniverseEntry } from './idxUniverse.ts';

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        symbol?: string;
        regularMarketPrice?: number;
        chartPreviousClose?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: Array<number | null>;
          high?: Array<number | null>;
          low?: Array<number | null>;
          close?: Array<number | null>;
          volume?: Array<number | null>;
        }>;
      };
    }>;
  };
}

function formatWibDate(unixSec: number): string {
  const date = new Date(unixSec * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

async function fetchYahooBars(symbol: string): Promise<OhlcvBar[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=4mo&interval=1d`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; IDXAlphaScreener/1.0)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${symbol}`);
    }
    const json = (await res.json()) as YahooChartResponse;
    const result = json.chart?.result?.[0];
    const timestamps = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0];
    if (!quote || timestamps.length < 20) {
      return [];
    }

    const bars: OhlcvBar[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open?.[i];
      const h = quote.high?.[i];
      const l = quote.low?.[i];
      const c = quote.close?.[i];
      const v = quote.volume?.[i] ?? 0;

      if (
        typeof o === 'number' &&
        typeof h === 'number' &&
        typeof l === 'number' &&
        typeof c === 'number' &&
        c > 0 &&
        h >= l
      ) {
        bars.push({
          date: formatWibDate(timestamps[i]),
          open: Math.round(o),
          high: Math.round(h),
          low: Math.round(l),
          close: Math.round(c),
          volume: typeof v === 'number' && v >= 0 ? Math.round(v) : 0,
        });
      }
    }

    // Deduplicate same-day entries (keep latest)
    const dedup = new Map<string, OhlcvBar>();
    for (const bar of bars) {
      dedup.set(bar.date, bar);
    }
    return Array.from(dedup.values()).sort((a, b) => a.date.localeCompare(b.date));
  } finally {
    clearTimeout(timeout);
  }
}

// IDX Official Tick Size (Peraturan BEI II-A)
export function getIdxTickSize(price: number): number {
  if (price < 200) return 1;
  if (price < 500) return 2;
  if (price < 2000) return 5;
  if (price < 5000) return 10;
  return 25;
}

export function roundIdxPrice(price: number, mode: 'nearest' | 'floor' | 'ceil' = 'nearest'): number {
  const safe = Math.max(50, price);
  const tick = getIdxTickSize(safe);
  if (mode === 'floor') return Math.max(50, Math.floor(safe / tick) * tick);
  if (mode === 'ceil') return Math.max(50, Math.ceil(safe / tick) * tick);
  return Math.max(50, Math.round(safe / tick) * tick);
}

// IDX Official Auto Rejection Atas (ARA) rules
export function computeIdxAra(prevClose: number): { araLimitPct: number; araTargetPrice: number } {
  let araLimitPct = 20;
  if (prevClose <= 200) {
    araLimitPct = 35;
  } else if (prevClose <= 5000) {
    araLimitPct = 25;
  }
  const rawMax = prevClose * (1 + araLimitPct / 100);
  const tick = getIdxTickSize(rawMax);
  const araTargetPrice = Math.floor(rawMax / tick) * tick;
  return { araLimitPct, araTargetPrice };
}

function calcEmaSeries(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const result: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    result.push(values[i] * k + result[i - 1] * (1 - k));
  }
  return result;
}

function calcRsi14(closes: number[]): number {
  if (closes.length < 15) return 50;
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= 14; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) avgGain += diff;
    else avgLoss += Math.abs(diff);
  }
  avgGain /= 14;
  avgLoss /= 14;

  for (let i = 15; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * 13 + gain) / 14;
    avgLoss = (avgLoss * 13 + loss) / 14;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Number((100 - 100 / (1 + rs)).toFixed(1));
}

function calcStochasticK(bars: OhlcvBar[], period = 14): number {
  if (bars.length < period) return 50;
  const slice = bars.slice(-period);
  const highest = Math.max(...slice.map((b) => b.high));
  const lowest = Math.min(...slice.map((b) => b.low));
  const lastClose = slice[slice.length - 1].close;
  if (highest === lowest) return 50;
  return Number((((lastClose - lowest) / (highest - lowest)) * 100).toFixed(1));
}

function calcBollinger(closes: number[], period = 20): { upper: number; middle: number; lower: number } {
  const slice = closes.slice(-period);
  const n = slice.length;
  const mean = slice.reduce((a, b) => a + b, 0) / n;
  const variance = slice.reduce((acc, val) => acc + (val - mean) ** 2, 0) / n;
  const std = Math.sqrt(variance);
  return {
    upper: Math.round(mean + 2 * std),
    middle: Math.round(mean),
    lower: Math.round(mean - 2 * std),
  };
}

function calcAtrPct(bars: OhlcvBar[], period = 14): number {
  if (bars.length < period + 1) return 2.5;
  const trs: number[] = [];
  for (let i = 1; i < bars.length; i++) {
    const curr = bars[i];
    const prevClose = bars[i - 1].close;
    const tr = Math.max(
      curr.high - curr.low,
      Math.abs(curr.high - prevClose),
      Math.abs(curr.low - prevClose)
    );
    trs.push(tr);
  }
  const recent = trs.slice(-period);
  const atr = recent.reduce((a, b) => a + b, 0) / recent.length;
  const lastClose = bars[bars.length - 1].close;
  return Number(((atr / lastClose) * 100).toFixed(2));
}

function computeFundamentalScore(entry: IdxUniverseEntry): FundamentalMetrics {
  let score = 50;

  // ROE quality
  if (entry.roe >= 20) score += 20;
  else if (entry.roe >= 14) score += 14;
  else if (entry.roe >= 9) score += 8;
  else if (entry.roe < 4) score -= 14;

  // Valuation (PER & PBV)
  if (entry.per > 0 && entry.per <= 10) score += 14;
  else if (entry.per > 10 && entry.per <= 18) score += 9;
  else if (entry.per > 35 || entry.per <= 0) score -= 8;

  if (entry.pbv <= 1.2) score += 10;
  else if (entry.pbv <= 2.5) score += 5;
  else if (entry.pbv > 6) score -= 8;

  // Leverage safety (DER)
  if (entry.der <= 0.5) score += 7;
  else if (entry.der > 1.3) score -= 7;

  // Dividend cushion
  if (entry.divYield >= 5) score += 7;
  else if (entry.divYield >= 2) score += 3;

  const fundamentalScore = Math.max(15, Math.min(98, Math.round(score)));
  return {
    per: entry.per,
    pbv: entry.pbv,
    roe: entry.roe,
    der: entry.der,
    divYield: entry.divYield,
    marketCapT: entry.marketCapT,
    fundamentalScore,
  };
}

function analyzeStock(entry: IdxUniverseEntry, bars: OhlcvBar[]): ScreenedStock | null {
  if (bars.length < 25) return null;

  const last = bars[bars.length - 1];
  const prev = bars[bars.length - 2];
  const prev5 = bars[Math.max(0, bars.length - 6)];

  const closes = bars.map((b) => b.close);
  const ema10Series = calcEmaSeries(closes, 10);
  const ema20Series = calcEmaSeries(closes, 20);
  const ema50Series = calcEmaSeries(closes, 50);

  const ema10 = Math.round(ema10Series[ema10Series.length - 1]);
  const ema20 = Math.round(ema20Series[ema20Series.length - 1]);
  const ema50 = Math.round(ema50Series[ema50Series.length - 1]);

  const rsi14 = calcRsi14(closes);
  const stochK = calcStochasticK(bars, 14);
  const bb = calcBollinger(closes, 20);
  const atrPct = calcAtrPct(bars, 14);

  const volSlice20 = bars.slice(-21, -1);
  const avgVolume20d =
    volSlice20.length > 0
      ? Math.round(volSlice20.reduce((sum, b) => sum + b.volume, 0) / volSlice20.length)
      : Math.max(1, last.volume);

  const volumeRatio = avgVolume20d > 0 ? Number((last.volume / avgVolume20d).toFixed(2)) : 1;
  const adtvBillionIdr = Number(((avgVolume20d * last.close) / 1_000_000_000).toFixed(1));

  const range = Math.max(1, last.high - last.low);
  const closePositionInRange = Number(((last.close - last.low) / range).toFixed(2));
  const bodyLow = Math.min(last.open, last.close);
  const lowerWickRatio = Number(((bodyLow - last.low) / range).toFixed(2));

  const change1dPct = Number((((last.close - prev.close) / prev.close) * 100).toFixed(2));
  const change5dPct = Number((((last.close - prev5.close) / prev5.close) * 100).toFixed(2));

  const high20d = Math.max(...bars.slice(-20).map((b) => b.high));
  const high60d = Math.max(...bars.slice(-60).map((b) => b.high));
  const drawdownFrom20dHighPct = Number((((last.close - high20d) / high20d) * 100).toFixed(2));
  const drawdownFrom60dHighPct = Number((((last.close - high60d) / high60d) * 100).toFixed(2));
  const distanceTo20dHighPct = Number((((high20d - last.close) / last.close) * 100).toFixed(2));

  const { araLimitPct, araTargetPrice } = computeIdxAra(last.close);

  // Base Technical Score
  let techBase = 50;
  if (last.close > ema20) techBase += 14;
  if (ema10 > ema20) techBase += 8;
  if (last.close > ema50) techBase += 8;
  if (volumeRatio >= 1.4) techBase += 10;
  if (rsi14 >= 48 && rsi14 <= 68) techBase += 8;
  if (closePositionInRange >= 0.7) techBase += 6;
  const technicalScore = Math.max(10, Math.min(99, Math.round(techBase)));

  const fundamental = computeFundamentalScore(entry);

  // 1) GAP UP POTENTIAL SCORE & ESTIMATED OPEN GAP %
  // Strong close near high of day + volume surge + positive trend + room before overbought
  let gapUpScore = 20;
  const gapUpReasons: string[] = [];

  if (closePositionInRange >= 0.78) {
    gapUpScore += 24;
    gapUpReasons.push(`Penutupan kuat di area pucuk (${Math.round(closePositionInRange * 100)}% range harian)`);
  } else if (closePositionInRange >= 0.6) {
    gapUpScore += 14;
    gapUpReasons.push(`Tekanan beli bertahan hingga penutupan (${Math.round(closePositionInRange * 100)}% range)`);
  }

  if (volumeRatio >= 1.8) {
    gapUpScore += 22;
    gapUpReasons.push(`Lonjakan volume akumulasi ${volumeRatio}x rata-rata 20 hari`);
  } else if (volumeRatio >= 1.25) {
    gapUpScore += 13;
    gapUpReasons.push(`Volume menguat ${volumeRatio}x rata-rata 20 hari`);
  }

  if (change1dPct >= 1.5 && change1dPct <= 14) {
    gapUpScore += 14;
    gapUpReasons.push(`Momentum D-1 positif +${change1dPct}% dengan sisa ruang kenaikan`);
  } else if (change1dPct > 0) {
    gapUpScore += 7;
  } else {
    gapUpScore -= 8;
  }

  if (last.close > ema10 && ema10 >= ema20) {
    gapUpScore += 11;
    gapUpReasons.push('Struktur tren bullish (Harga > EMA10 > EMA20)');
  } else if (last.close > ema20) {
    gapUpScore += 6;
  }

  if (rsi14 >= 50 && rsi14 <= 72) {
    gapUpScore += 6;
  } else if (rsi14 > 78) {
    gapUpScore -= 10;
  }

  // Fundamental filter weight
  gapUpScore += Math.round((fundamental.fundamentalScore - 50) * 0.12);
  gapUpScore = Math.max(5, Math.min(99, Math.round(gapUpScore)));

  // Estimated Gap Up % at 09:00 open (realistic IDX pre-opening gap range ~0.5% to ~4.8%)
  const estimatedGapPct = Number(
    Math.max(
      0.3,
      Math.min(
        5.5,
        (closePositionInRange * 1.45 +
          Math.min(volumeRatio, 3.0) * 0.65 +
          Math.max(0, Math.min(change1dPct, 10)) * 0.14 +
          (last.close > ema20 ? 0.35 : -0.3)) *
          (0.65 + entry.betaFactor * 0.25)
      )
    ).toFixed(2)
  );

  // 2) ARA POTENTIAL SCORE
  // Unusual volume explosion + near/breaking 20D high + high beta/volatility + strong closing
  let araScore = 15;
  const araReasons: string[] = [];

  if (volumeRatio >= 2.0) {
    araScore += 28;
    araReasons.push(`Ledakan volume ekstrem ${volumeRatio}x rata-rata 20 hari`);
  } else if (volumeRatio >= 1.4) {
    araScore += 16;
    araReasons.push(`Peningkatan volume signifikan ${volumeRatio}x`);
  }

  if (distanceTo20dHighPct <= 2.5) {
    araScore += 20;
    araReasons.push(
      distanceTo20dHighPct === 0
        ? 'Breakout level tertinggi 20 hari'
        : `Hanya berjarak ${distanceTo20dHighPct}% dari breakout high 20 hari`
    );
  } else if (distanceTo20dHighPct <= 6) {
    araScore += 10;
  }

  if (closePositionInRange >= 0.75 && change1dPct >= 2) {
    araScore += 18;
    araReasons.push(`Candle dominan buyer (+${change1dPct}%, close di ${Math.round(closePositionInRange * 100)}% high)`);
  } else if (change1dPct >= 4) {
    araScore += 12;
    araReasons.push(`Dorongan momentum harian kuat (+${change1dPct}%)`);
  }

  if (entry.betaFactor >= 1.5) {
    araScore += 12;
    araReasons.push(`Volatilitas & elastisitas historis tinggi (ATR ${atrPct}%)`);
  } else if (atrPct >= 3.2) {
    araScore += 8;
    araReasons.push(`Ekspansi rentang harian tinggi (ATR ${atrPct}%)`);
  }

  if (araLimitPct >= 25 && last.close <= 5000) {
    araScore += 5;
    araReasons.push(`Batas ARA BEI +${araLimitPct}% (Target Rp ${araTargetPrice.toLocaleString('id-ID')})`);
  }

  araScore = Math.max(5, Math.min(99, Math.round(araScore)));

  // 3) STRONG REBOUND AFTER CORRECTION SCORE
  // Meaningful pullback (-5% to -28% from high), oversold RSI/Stoch, near EMA50/Lower BB, lower wick rejection, SOLID fundamentals
  let reboundScore = 10;
  const reboundReasons: string[] = [];

  const corrDepth = Math.abs(drawdownFrom20dHighPct);
  const corrDepth60 = Math.abs(drawdownFrom60dHighPct);

  if (corrDepth >= 5 && corrDepth <= 24) {
    reboundScore += 22;
    reboundReasons.push(`Koreksi sehat ${drawdownFrom20dHighPct}% dari puncak 20 hari`);
  } else if (corrDepth60 >= 8 && corrDepth60 <= 32) {
    reboundScore += 16;
    reboundReasons.push(`Area diskon ${drawdownFrom60dHighPct}% dari swing high 60 hari`);
  } else if (corrDepth < 3) {
    reboundScore -= 18; // Not in correction
  }

  if (rsi14 <= 36) {
    reboundScore += 24;
    reboundReasons.push(`RSI(14) jenuh jual di ${rsi14} — siap pantulan teknikal`);
  } else if (rsi14 <= 46) {
    reboundScore += 15;
    reboundReasons.push(`RSI(14) mendingin di area ${rsi14} (Stoch %K ${stochK})`);
  } else if (rsi14 > 60) {
    reboundScore -= 15;
  }

  // Near lower Bollinger Band or EMA50 support
  const distToLowerBb = ((last.close - bb.lower) / bb.lower) * 100;
  const distToEma50 = Math.abs(((last.close - ema50) / ema50) * 100);
  if (distToLowerBb <= 2.5) {
    reboundScore += 16;
    reboundReasons.push(`Harga menyentuh support Lower Bollinger Band (Rp ${bb.lower.toLocaleString('id-ID')})`);
  } else if (distToEma50 <= 3.0) {
    reboundScore += 12;
    reboundReasons.push(`Bertahan di area support dinamis EMA50 (Rp ${ema50.toLocaleString('id-ID')})`);
  }

  if (lowerWickRatio >= 0.35 || (change1dPct >= 0.3 && rsi14 <= 48)) {
    reboundScore += 13;
    reboundReasons.push('Terbentuk perlawanan beli (lower shadow / reversal awal)');
  }

  // Fundamental quality guard (avoid value traps!)
  if (fundamental.fundamentalScore >= 70) {
    reboundScore += 16;
    reboundReasons.push(`Fundamental solid (Skor ${fundamental.fundamentalScore}/100 · ROE ${fundamental.roe}% · PER ${fundamental.per}x)`);
  } else if (fundamental.fundamentalScore >= 55) {
    reboundScore += 8;
    reboundReasons.push(`Fundamental terjaga (PBV ${fundamental.pbv}x · ROE ${fundamental.roe}%)`);
  } else {
    reboundScore -= 10;
  }

  reboundScore = Math.max(5, Math.min(99, Math.round(reboundScore)));

  if (gapUpReasons.length === 0) {
    gapUpReasons.push(`Skor teknikal ${technicalScore}/100 dengan likuiditas Rp ${adtvBillionIdr}M/hari`);
  }
  if (araReasons.length === 0) {
    araReasons.push(`Target ARA +${araLimitPct}% di Rp ${araTargetPrice.toLocaleString('id-ID')}`);
  }
  if (reboundReasons.length === 0) {
    reboundReasons.push(`RSI ${rsi14} dengan jarak ${drawdownFrom60dHighPct}% dari puncak 60H`);
  }

  const buildPlan = (
    strategy: ScreeningCategory,
    actionLabel: string,
    rawEntryMin: number,
    rawEntryMax: number,
    rawTp1: number,
    rawTp2: number,
    rawSl: number,
    exitRule: string
  ): TradePlan => {
    const entryMin = roundIdxPrice(Math.min(rawEntryMin, rawEntryMax), 'floor');
    const entryMax = Math.max(entryMin, roundIdxPrice(Math.max(rawEntryMin, rawEntryMax), 'ceil'));
    const entryMid = (entryMin + entryMax) / 2;

    const minSlCap = roundIdxPrice(entryMin * 0.98, 'floor');
    const stopLoss = Math.min(minSlCap, roundIdxPrice(rawSl, 'floor'));

    const minTp1 = roundIdxPrice(entryMax * 1.025, 'ceil');
    const tp1 = Math.min(araTargetPrice, Math.max(minTp1, roundIdxPrice(rawTp1, 'nearest')));
    const minTp2 = roundIdxPrice(tp1 * 1.02, 'ceil');
    const tp2 = Math.min(araTargetPrice, Math.max(minTp2, roundIdxPrice(rawTp2, 'nearest')));

    const tp1Pct = Number((((tp1 - entryMid) / entryMid) * 100).toFixed(1));
    const tp2Pct = Number((((tp2 - entryMid) / entryMid) * 100).toFixed(1));
    const stopLossPct = Number((((stopLoss - entryMid) / entryMid) * 100).toFixed(1));

    const risk = Math.max(1, entryMid - stopLoss);
    const reward = Math.max(1, tp1 - entryMid);
    const rr = (reward / risk).toFixed(1);

    return {
      strategy,
      actionLabel,
      entryMin,
      entryMax,
      tp1,
      tp2,
      tp1Pct,
      tp2Pct,
      stopLoss,
      stopLossPct,
      riskReward: `1 : ${rr}`,
      exitRule,
    };
  };

  const atrVal = Math.max(getIdxTickSize(last.close) * 2, (atrPct / 100) * last.close);

  // Strategy 1: Gap Up Plan
  const gapEntryMin = Math.min(last.close, Math.max(ema10, last.close * 0.99));
  const gapEntryMax = last.close * (1 + Math.min(estimatedGapPct, 2.2) / 100);
  const gapTp1 = Math.max(last.high + atrVal * 1.1, entryRatioClamp(last.close * 1.04, araTargetPrice));
  const gapTp2 = Math.max(gapTp1 + atrVal * 1.2, high20d * 1.03);
  const gapSl = Math.min(last.low * 0.99, last.close - atrVal * 1.15);
  const gapUpPlan = buildPlan(
    'gap_up',
    'Masuk saat open / retest area penutupan kemarin (hindari kejar >+3,5%)',
    gapEntryMin,
    gapEntryMax,
    gapTp1,
    gapTp2,
    gapSl,
    'Ambil profit bertahap di TP1/TP2; keluar disiplin jika tembus di bawah Low D-1 atau EMA10'
  );

  // Strategy 2: Potensi ARA Plan
  const araEntryMin = last.close;
  const araEntryMax = Math.max(last.high, last.close * 1.025);
  const araTp1 = Math.max(last.close * 1.08, last.close + atrVal * 2.2);
  const araTp2 = araTargetPrice;
  const araSl = Math.min(last.low, last.close - atrVal * 1.3);
  const araPlan = buildPlan(
    'ara',
    'Beli breakout High D-1 saat volume pagi ≥1,5x rata-rata',
    araEntryMin,
    araEntryMax,
    araTp1,
    araTp2,
    araSl,
    'Kunci profit sebelum/saat menyentuh ARA; cut loss ketat jika gagal bertahan di atas Low D-1'
  );

  // Strategy 3: Rebound Plan
  const supportAnchor = Math.min(last.close, Math.max(bb.lower, ema50 * 0.97));
  const rebEntryMin = Math.min(last.low, supportAnchor);
  const rebEntryMax = last.close * 1.01;
  const rebTp1 = Math.max(ema20, bb.middle, last.close * 1.045);
  const rebTp2 = Math.max(high20d * 0.98, rebTp1 * 1.04);
  const rebSl = Math.min(last.low, bb.lower) * 0.975;
  const reboundPlan = buildPlan(
    'rebound',
    'Cicil beli di area support EMA50 / Lower BB saat muncul candle pantulan',
    rebEntryMin,
    rebEntryMax,
    rebTp1,
    rebTp2,
    rebSl,
    'Take profit di area resistensi EMA20 / BB Tengah; keluar jika breakdown di bawah support'
  );

  let recommendedStrategy: ScreeningCategory = 'gap_up';
  if (araScore >= gapUpScore && araScore >= reboundScore) recommendedStrategy = 'ara';
  else if (reboundScore >= gapUpScore && reboundScore >= araScore) recommendedStrategy = 'rebound';

  const tradePlans: StockTradePlans = {
    gapUp: gapUpPlan,
    ara: araPlan,
    rebound: reboundPlan,
    recommendedStrategy,
  };

  return {
    ticker: entry.ticker,
    yahooSymbol: `${entry.ticker}.JK`,
    name: entry.name,
    sector: entry.sector,
    indexGroup: entry.indexGroup,
    isSharia: entry.isSharia,
    shariaIndex: entry.shariaIndex,
    lastBarDate: last.date,
    fundamental,
    technical: {
      lastClose: last.close,
      prevClose: prev.close,
      change1dPct,
      change5dPct,
      openPrice: last.open,
      highPrice: last.high,
      lowPrice: last.low,
      volume: last.volume,
      avgVolume20d,
      volumeRatio,
      adtvBillionIdr,
      rsi14,
      stochK,
      ema10,
      ema20,
      ema50,
      bbUpper: bb.upper,
      bbMiddle: bb.middle,
      bbLower: bb.lower,
      atrPct,
      closePositionInRange,
      lowerWickRatio,
      drawdownFrom20dHighPct,
      drawdownFrom60dHighPct,
      distanceTo20dHighPct,
      araLimitPct,
      araTargetPrice,
      technicalScore,
    },
    gapUpScore,
    estimatedGapPct,
    araScore,
    reboundScore,
    gapUpReasons: gapUpReasons.slice(0, 3),
    araReasons: araReasons.slice(0, 3),
    reboundReasons: reboundReasons.slice(0, 3),
    tradePlans,
    history: bars.slice(-30),
  };
}

function entryRatioClamp(val: number, ceiling: number): number {
  return Math.min(val, ceiling);
}

async function fetchIndexSnapshot(symbol: string): Promise<IhsgSnapshot | null> {
  try {
    const bars = await fetchYahooBars(symbol);
    if (bars.length < 15) return null;
    const last = bars[bars.length - 1];
    const prev = bars[bars.length - 2];
    const prev5 = bars[Math.max(0, bars.length - 6)];
    const closes = bars.map((b) => b.close);
    const ema20Series = calcEmaSeries(closes, 20);
    const ema20 = Math.round(ema20Series[ema20Series.length - 1]);
    const rsi14 = calcRsi14(closes);
    const change1dPct = Number((((last.close - prev.close) / prev.close) * 100).toFixed(2));
    const change5dPct = Number((((last.close - prev5.close) / prev5.close) * 100).toFixed(2));

    let regime: 'Bullish' | 'Konsolidasi' | 'Koreksi' = 'Konsolidasi';
    if (last.close > ema20 && change5dPct >= 0.4) regime = 'Bullish';
    else if (last.close < ema20 && change5dPct <= -0.8) regime = 'Koreksi';

    return {
      symbol,
      lastClose: last.close,
      change1dPct,
      change5dPct,
      lastBarDate: last.date,
      ema20,
      rsi14,
      regime,
    };
  } catch {
    return null;
  }
}

function selectTopBuckets(pool: ScreenedStock[]): {
  topGapUp: ScreenedStock[];
  topAra: ScreenedStock[];
  topRebound: ScreenedStock[];
} {
  // 1. Gap Up: sorted strictly highest estimatedGapPct -> lowest (tie-break by gapUpScore)
  const topGapUp = [...pool]
    .sort((a, b) => {
      if (b.estimatedGapPct !== a.estimatedGapPct) {
        return b.estimatedGapPct - a.estimatedGapPct;
      }
      return b.gapUpScore - a.gapUpScore;
    })
    .slice(0, 5);

  // 2. Potensi ARA: sorted by araScore descending
  const topAra = [...pool]
    .sort((a, b) => {
      if (b.araScore !== a.araScore) {
        return b.araScore - a.araScore;
      }
      return b.technical.volumeRatio - a.technical.volumeRatio;
    })
    .slice(0, 5);

  // 3. Rebound Kuat Setelah Koreksi: sorted by reboundScore descending
  const topRebound = [...pool]
    .sort((a, b) => {
      if (b.reboundScore !== a.reboundScore) {
        return b.reboundScore - a.reboundScore;
      }
      return b.fundamental.fundamentalScore - a.fundamental.fundamentalScore;
    })
    .slice(0, 5);

  return { topGapUp, topAra, topRebound };
}

export async function runIdxQuantitativeScreening(): Promise<{
  ihsg: IhsgSnapshot | null;
  jii: IhsgSnapshot | null;
  allScreened: ScreenedStock[];
  topGapUp: ScreenedStock[];
  topAra: ScreenedStock[];
  topRebound: ScreenedStock[];
  shariaTopGapUp: ScreenedStock[];
  shariaTopAra: ScreenedStock[];
  shariaTopRebound: ScreenedStock[];
}> {
  const ihsgPromise = fetchIndexSnapshot('^JKSE');
  const jiiPromise = fetchIndexSnapshot('^JKII');

  // Fetch universe in parallel chunks of 12 to avoid overwhelming upstream socket
  const results: ScreenedStock[] = [];
  const chunkSize = 12;
  for (let i = 0; i < IDX_UNIVERSE_CLEAN.length; i += chunkSize) {
    const chunk = IDX_UNIVERSE_CLEAN.slice(i, i + chunkSize);
    const settled = await Promise.allSettled(
      chunk.map(async (entry) => {
        const bars = await fetchYahooBars(`${entry.ticker}.JK`);
        return analyzeStock(entry, bars);
      })
    );
    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value) {
        results.push(item.value);
      }
    }
  }

  const [ihsg, jii] = await Promise.all([ihsgPromise, jiiPromise]);

  const regular = selectTopBuckets(results);
  const shariaPool = results.filter((s) => s.isSharia);
  const sharia = selectTopBuckets(shariaPool);

  const allScreened = [...results].sort((a, b) => b.gapUpScore - a.gapUpScore);

  return {
    ihsg,
    jii,
    allScreened,
    topGapUp: regular.topGapUp,
    topAra: regular.topAra,
    topRebound: regular.topRebound,
    shariaTopGapUp: sharia.topGapUp,
    shariaTopAra: sharia.topAra,
    shariaTopRebound: sharia.topRebound,
  };
}
