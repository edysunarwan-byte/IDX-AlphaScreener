import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ScreenedStock, ScreeningCategory } from '../types/screener';
import { StockChart } from './StockChart';

interface StockDetailPanelProps {
  stock: ScreenedStock | null;
  onClose: () => void;
}

export function StockDetailPanel({ stock, onClose }: StockDetailPanelProps) {
  const [selectedStrategy, setSelectedStrategy] = useState<ScreeningCategory>('gap_up');

  useEffect(() => {
    if (stock?.tradePlans?.recommendedStrategy) {
      setSelectedStrategy(stock.tradePlans.recommendedStrategy);
    }
  }, [stock]);

  if (!stock) return null;

  const t = stock.technical;
  const f = stock.fundamental;
  const sign1d = t.change1dPct >= 0 ? '+' : '';
  const sign5d = t.change5dPct >= 0 ? '+' : '';

  const activePlan = stock.tradePlans
    ? selectedStrategy === 'ara'
      ? stock.tradePlans.ara
      : selectedStrategy === 'rebound'
      ? stock.tradePlans.rebound
      : stock.tradePlans.gapUp
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-xl bg-white h-full border-l border-slate-200 overflow-y-auto p-6 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
              <span className="font-mono font-semibold text-slate-700">{stock.yahooSymbol}</span>
              <span aria-hidden="true">·</span>
              <span>{stock.sector}</span>
              <span aria-hidden="true">·</span>
              <span>{stock.indexGroup}</span>
              <span aria-hidden="true">·</span>
              <span className={stock.isSharia ? 'font-semibold text-teal-700' : 'text-slate-500'}>
                {stock.isSharia ? `Syariah (${stock.shariaIndex})` : 'Non-Syariah'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">{stock.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Price Summary */}
        <div className="grid grid-cols-3 gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500">Penutupan Terakhir</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              Rp {t.lastClose.toLocaleString('id-ID')}
            </div>
            <div
              className={`text-xs font-mono tabular-nums mt-0.5 ${
                t.change1dPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              1H {sign1d}
              {t.change1dPct}% · 5H {sign5d}
              {t.change5dPct}%
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Target ARA (+{t.araLimitPct}%)</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-0.5">
              Rp {t.araTargetPrice.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Sesuai fraksi harga BEI</div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Estimasi Gap Pembukaan</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-teal-700 mt-0.5">
              +{stock.estimatedGapPct.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
              ADTV Rp {t.adtvBillionIdr}M
            </div>
          </div>
        </div>

        {/* 30D Candlestick Chart */}
        <div>
          <div className="text-xs font-semibold text-slate-700 mb-2">
            Pergerakan Harga 30 Hari Terakhir &amp; Volume
          </div>
          <StockChart
            bars={stock.history}
            ema20={t.ema20}
            ema50={t.ema50}
            araTargetPrice={t.araTargetPrice}
            tp1={activePlan?.tp1}
            stopLoss={activePlan?.stopLoss}
          />
        </div>

        {/* Rekomendasi Masuk & Keluar */}
        {activePlan && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                Rekomendasi Masuk &amp; Keluar
              </span>
              <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg">
                {(
                  [
                    { id: 'gap_up', label: 'Gap Up' },
                    { id: 'ara', label: 'Potensi ARA' },
                    { id: 'rebound', label: 'Rebound' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedStrategy(tab.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      selectedStrategy === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] text-slate-500">Area Rekomendasi Masuk</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    Rp {activePlan.entryMin.toLocaleString('id-ID')}–{activePlan.entryMax.toLocaleString('id-ID')}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] text-slate-500">Keluar Profit (TP1 / TP2)</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                    Rp {activePlan.tp1.toLocaleString('id-ID')} (+{activePlan.tp1Pct}%)
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    TP2 Rp {activePlan.tp2.toLocaleString('id-ID')} (+{activePlan.tp2Pct}%)
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] text-slate-500">Keluar Risiko (Stop Loss)</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-rose-700 mt-0.5">
                    Rp {activePlan.stopLoss.toLocaleString('id-ID')} ({activePlan.stopLossPct}%)
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    Risk/Reward {activePlan.riskReward}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1 pt-1">
                <div>
                  <strong className="text-slate-800">Panduan Masuk:</strong> {activePlan.actionLabel}
                </div>
                <div>
                  <strong className="text-slate-800">Panduan Keluar:</strong> {activePlan.exitRule}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Scores Breakdown */}
        <div className="grid grid-cols-3 gap-3">
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-xs text-slate-500">Skor Gap Up</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {stock.gapUpScore}/100
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-xs text-slate-500">Skor Potensi ARA</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {stock.araScore}/100
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-xs text-slate-500">Skor Rebound</div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {stock.reboundScore}/100
            </div>
          </div>
        </div>

        {/* AI Catalyst if present */}
        {stock.aiCatalyst && (
          <div className="border border-teal-200 bg-teal-50/50 rounded-lg p-3.5">
            <div className="text-xs font-semibold text-teal-900">Katalis Pre-Market</div>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed">{stock.aiCatalyst}</p>
          </div>
        )}

        {/* Screening Signals */}
        <div className="space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-1.5">Alasan Sinyal Gap Up</h3>
            <ul className="space-y-1 text-sm text-slate-600">
              {stock.gapUpReasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-1.5">Alasan Potensi ARA</h3>
            <ul className="space-y-1 text-sm text-slate-600">
              {stock.araReasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-1.5">Alasan Potensi Rebound</h3>
            <ul className="space-y-1 text-sm text-slate-600">
              {stock.reboundReasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Fundamental & Technical Tables */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">Rasio Fundamental</span>
              <span className="text-xs font-mono tabular-nums font-semibold text-teal-700">
                {f.fundamentalScore}/100
              </span>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">PER</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {f.per > 0 ? `${f.per}x` : 'Negatif'}
                </span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">PBV</span>
                <span className="font-mono tabular-nums text-slate-900">{f.pbv}x</span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">ROE</span>
                <span className="font-mono tabular-nums text-slate-900">{f.roe}%</span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">DER</span>
                <span className="font-mono tabular-nums text-slate-900">{f.der}x</span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">Dividen Yield</span>
                <span className="font-mono tabular-nums text-slate-900">{f.divYield}%</span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">Kapitalisasi Pasar</span>
                <span className="font-mono tabular-nums text-slate-900">Rp {f.marketCapT}T</span>
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">Indikator Teknikal</span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-800">
                {t.technicalScore}/100
              </span>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">RSI (14)</span>
                <span className="font-mono tabular-nums text-slate-900">{t.rsi14}</span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">Stochastic %K</span>
                <span className="font-mono tabular-nums text-slate-900">{t.stochK}</span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">Rasio Volume (20H)</span>
                <span className="font-mono tabular-nums text-slate-900">{t.volumeRatio}x</span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">Bollinger (Bawah/Atas)</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {t.bbLower.toLocaleString('id-ID')} / {t.bbUpper.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">Koreksi dr High 20H</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {t.drawdownFrom20dHighPct}%
                </span>
              </div>
              <div className="px-3.5 py-2 flex justify-between">
                <span className="text-slate-500">Volatilitas ATR (14)</span>
                <span className="font-mono tabular-nums text-slate-900">{t.atrPct}%</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
