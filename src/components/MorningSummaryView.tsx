import { ArrowUpRight, ChevronRight, Code2, Send } from 'lucide-react';
import type {
  SchedulerSettings,
  ScreenedStock,
  ScreeningRunResult,
} from '../types/screener';
import { PWAInstallButton } from './PWAInstallButton';

interface MorningSummaryViewProps {
  mode: 'all' | 'sharia';
  latest: ScreeningRunResult | null;
  settings: SchedulerSettings;
  isLoading: boolean;
  isSendingTelegram: boolean;
  onSelectStock: (stock: ScreenedStock) => void;
  onSendTelegram: (scope: 'all' | 'sharia') => void;
  onRunScreening: () => void;
  onNavigateTab: (tab: 'summary' | 'sharia' | 'all' | 'methodology' | 'telegram' | 'code') => void;
}

export function MorningSummaryView({
  mode,
  latest,
  settings,
  isLoading,
  isSendingTelegram,
  onSelectStock,
  onSendTelegram,
  onRunScreening,
  onNavigateTab,
}: MorningSummaryViewProps) {
  if (!latest && isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!latest) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
        <h2 className="text-xl font-bold text-slate-900">
          Belum Ada Hasil Screening Pre-Market
        </h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Jalankan screening sekarang untuk menarik data penutupan terakhir Bursa Efek
          Indonesia (BEI), menghitung indikator teknikal &amp; fundamental, dan menyusun
          Top 5 Gap Up, Potensi ARA, serta Rebound Kuat.
        </p>
        <button
          type="button"
          onClick={onRunScreening}
          className="mt-5 px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
        >
          Jalankan Screening Sekarang
        </button>
      </div>
    );
  }

  const isShariaMode = mode === 'sharia';
  const benchmark = isShariaMode ? latest.jii : latest.ihsg;
  const benchmarkLabel = isShariaMode
    ? 'Jakarta Islamic Index (^JKII)'
    : 'Indeks Harga Saham Gabungan';
  const benchmarkSign = benchmark && benchmark.change1dPct >= 0 ? '+' : '';

  const gapList = isShariaMode ? latest.shariaTopGapUp ?? [] : latest.topGapUp;
  const araList = isShariaMode ? latest.shariaTopAra ?? [] : latest.topAra;
  const reboundList = isShariaMode ? latest.shariaTopRebound ?? [] : latest.topRebound;
  const countLabel = isShariaMode
    ? `${latest.shariaUniverseCount ?? 0} Emiten Syariah`
    : `${latest.universeCount} Emiten Likuid`;

  return (
    <div className="space-y-8">
      {/* Top Action Context Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
            <span>
              {isShariaMode
                ? 'Daftar Efek Syariah BEI (JII / JII70 / ISSI)'
                : 'Bursa Efek Indonesia (IDX)'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Pembaruan Terakhir: {latest.wibTimestamp}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{countLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            {isShariaMode
              ? 'Ringkasan Screening Saham Syariah Pre-Market'
              : 'Ringkasan Screening Saham Pre-Market'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <PWAInstallButton onOpenCodeExport={() => onNavigateTab('code')} />
          <button
            type="button"
            onClick={() => onNavigateTab('code')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-4 h-4 text-teal-700" />
            <span>Unduh / Copy Kode</span>
          </button>
          <button
            type="button"
            onClick={() => onSendTelegram(mode)}
            disabled={isSendingTelegram}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4 text-teal-700" />
            <span>
              {isSendingTelegram
                ? 'Mengirim...'
                : isShariaMode
                ? 'Kirim Syariah ke Telegram'
                : 'Kirim ke Telegram'}
            </span>
          </button>
        </div>
      </div>

      {/* 4-Column Full-Width KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{benchmarkLabel}</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {benchmark ? benchmark.lastClose.toLocaleString('id-ID') : '—'}
            </span>
            {benchmark && (
              <span
                className={`text-xs font-mono tabular-nums font-semibold ${
                  benchmark.change1dPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {benchmarkSign}
                {benchmark.change1dPct}%
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {benchmark
              ? `Regime ${benchmark.regime} · RSI ${benchmark.rsi14}`
              : 'Data indeks tidak tersedia'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Jadwal Otomatis Pagi</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {settings.scheduleTimeWib} WIB
            </span>
            <span
              className={`text-xs font-medium ${
                settings.enabled ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {settings.enabled ? 'Aktif' : 'Nonaktif'}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            45+ menit sebelum pembukaan 09:00 WIB
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {isShariaMode ? 'Kandidat Gap Up Syariah #1' : 'Kandidat Gap Up #1'}
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {gapList[0]?.ticker ?? '—'}
            </span>
            {gapList[0] && (
              <span className="text-xs font-mono tabular-nums font-semibold text-teal-700">
                Est. +{gapList[0].estimatedGapPct.toFixed(2)}%
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {gapList[0]
              ? `Vol ${gapList[0].technical.volumeRatio}x · Fund ${gapList[0].fundamental.fundamentalScore}/100`
              : 'Menunggu screening'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Status Telegram Bot</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-lg font-bold text-slate-900 truncate">
              {settings.hasTelegramToken && settings.telegramChatId
                ? 'Terhubung'
                : 'Belum Diatur'}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between gap-2">
            <span className="truncate">{latest.telegramStatusMessage}</span>
            <button
              type="button"
              onClick={() => onNavigateTab('telegram')}
              className="text-teal-700 hover:underline font-medium whitespace-nowrap shrink-0"
            >
              Atur
            </button>
          </div>
        </div>
      </div>

      {/* Gemini Pre-Market Brief (if active & returned) */}
      {latest.aiBrief && (
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Ringkasan Sentimen Global &amp; Katalis Pre-Market
            </h2>
            <span className="text-xs text-slate-500">
              {latest.aiBrief.usedSearchGrounding
                ? 'Diperkaya pencarian berita & komoditas terkini'
                : 'Analisis kontekstual pre-market'}
            </span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed mt-3">{latest.aiBrief.summary}</p>
          {latest.aiBrief.globalDrivers.length > 0 && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
              <div>
                <div className="font-semibold text-slate-700 mb-1.5">Penggerak Global &amp; Komoditas</div>
                <ul className="space-y-1 text-slate-600">
                  {latest.aiBrief.globalDrivers.map((d, idx) => (
                    <li key={idx}>• {d}</li>
                  ))}
                </ul>
              </div>
              {latest.aiBrief.sources.length > 0 && (
                <div>
                  <div className="font-semibold text-slate-700 mb-1.5">Sumber Referensi Berita</div>
                  <ul className="space-y-1">
                    {latest.aiBrief.sources.slice(0, 3).map((src, idx) => (
                      <li key={idx} className="truncate">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-teal-700 hover:underline inline-flex items-center gap-1"
                        >
                          <span className="truncate">{src.title}</span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Bucket 1: Top 5 Gap Up Pembukaan (Highest to Lowest) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isShariaMode
                ? '01. Top 5 Saham Syariah Potensi Gap Up Pembukaan (Tertinggi ke Terendah)'
                : '01. Top 5 Potensi Gap Up Pembukaan (Tertinggi ke Terendah)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Berdasarkan kekuatan penutupan di puncak harian, lonjakan volume akumulasi, dan keselarasan EMA10/20
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            Urut Est. Gap Up ↓
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-10">#</th>
                <th className="py-2.5 px-4">Emiten &amp; Sektor</th>
                <th className="py-2.5 px-4 text-right">Harga Close</th>
                <th className="py-2.5 px-4 text-right">Est. Gap Up</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Masuk</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Keluar (TP / SL)</th>
                <th className="py-2.5 px-4 text-right">Vol / Fund</th>
                <th className="py-2.5 px-4 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {gapList.map((s, idx) => {
                const sign = s.technical.change1dPct >= 0 ? '+' : '';
                const plan = s.tradePlans?.gapUp;
                return (
                  <tr
                    key={s.ticker}
                    onClick={() => onSelectStock(s)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{s.ticker}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[190px]">
                        {s.sector} · {isShariaMode ? s.shariaIndex : s.indexGroup}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-medium text-slate-900">
                        Rp {s.technical.lastClose.toLocaleString('id-ID')}
                      </div>
                      <div
                        className={`text-xs ${
                          s.technical.change1dPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        D-1 {sign}
                        {s.technical.change1dPct}%
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-teal-700 whitespace-nowrap">
                      +{s.estimatedGapPct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {plan ? (
                        <>
                          <div className="font-semibold text-slate-900">
                            Rp {plan.entryMin.toLocaleString('id-ID')}–{plan.entryMax.toLocaleString('id-ID')}
                          </div>
                          <div className="text-[11px] font-sans text-slate-500">Open / Retest</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {plan ? (
                        <>
                          <div className="text-xs font-semibold text-emerald-700">
                            TP Rp {plan.tp1.toLocaleString('id-ID')} (+{plan.tp1Pct}%)
                          </div>
                          <div className="text-xs text-rose-700">
                            SL Rp {plan.stopLoss.toLocaleString('id-ID')} ({plan.stopLossPct}%) · R/R {plan.riskReward}
                          </div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      <div>{s.technical.volumeRatio}x Vol</div>
                      <div className="text-slate-500">Fund {s.fundamental.fundamentalScore}/100</div>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400">
                      <ChevronRight className="w-4 h-4 inline" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bucket 2: Top 5 Berpotensi ARA Hari Ini */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isShariaMode
                ? '02. Top 5 Saham Syariah Berpotensi ARA (Auto Rejection Atas) Hari Ini'
                : '02. Top 5 Berpotensi ARA (Auto Rejection Atas) Hari Ini'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unusual volume &ge;1.4x, dekat/breakout high 20 hari, volatilitas tinggi, dan target harga ARA sesuai fraksi BEI
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            Urut Skor ARA ↓
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-10">#</th>
                <th className="py-2.5 px-4">Emiten &amp; Sektor</th>
                <th className="py-2.5 px-4 text-right">Harga Close</th>
                <th className="py-2.5 px-4 text-right">Target ARA</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Masuk</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Keluar (TP / SL)</th>
                <th className="py-2.5 px-4 text-right">Vol / Skor</th>
                <th className="py-2.5 px-4 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {araList.map((s, idx) => {
                const plan = s.tradePlans?.ara;
                return (
                  <tr
                    key={s.ticker}
                    onClick={() => onSelectStock(s)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{s.ticker}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[190px]">
                        {s.sector} · {isShariaMode ? s.shariaIndex : s.indexGroup}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      Rp {s.technical.lastClose.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-bold text-amber-700">
                        Rp {s.technical.araTargetPrice.toLocaleString('id-ID')}
                      </div>
                      <div className="text-xs text-slate-500">Batas +{s.technical.araLimitPct}%</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {plan ? (
                        <>
                          <div className="font-semibold text-slate-900">
                            Rp {plan.entryMin.toLocaleString('id-ID')}–{plan.entryMax.toLocaleString('id-ID')}
                          </div>
                          <div className="text-[11px] font-sans text-slate-500">BO High D-1</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {plan ? (
                        <>
                          <div className="text-xs font-semibold text-emerald-700">
                            TP1 Rp {plan.tp1.toLocaleString('id-ID')} (+{plan.tp1Pct}%) / ARA
                          </div>
                          <div className="text-xs text-rose-700">
                            SL Rp {plan.stopLoss.toLocaleString('id-ID')} ({plan.stopLossPct}%) · R/R {plan.riskReward}
                          </div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{s.technical.volumeRatio}x Vol</div>
                      <div className="text-slate-500">Skor {s.araScore}/100</div>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400">
                      <ChevronRight className="w-4 h-4 inline" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bucket 3: Top 5 Rebound Kuat Setelah Koreksi */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isShariaMode
                ? '03. Top 5 Saham Syariah Potensi Rebound Kuat Setelah Koreksi'
                : '03. Top 5 Potensi Rebound Kuat Setelah Koreksi'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Terkoreksi ke area jenuh jual (RSI rendah / support EMA50 &amp; Lower Bollinger) namun berfundamental solid (ROE &amp; valuasi sehat)
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            Urut Skor Rebound ↓
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-10">#</th>
                <th className="py-2.5 px-4">Emiten &amp; Sektor</th>
                <th className="py-2.5 px-4 text-right">Harga Close</th>
                <th className="py-2.5 px-4 text-right">Koreksi / RSI</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Masuk</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Keluar (TP / SL)</th>
                <th className="py-2.5 px-4 text-right">Fund / Rebound</th>
                <th className="py-2.5 px-4 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {reboundList.map((s, idx) => {
                const plan = s.tradePlans?.rebound;
                return (
                  <tr
                    key={s.ticker}
                    onClick={() => onSelectStock(s)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900">{s.ticker}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[190px]">
                        {isShariaMode ? `${s.shariaIndex} · ` : ''}
                        {s.sector} · ROE {s.fundamental.roe}%
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      Rp {s.technical.lastClose.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="text-rose-700">{s.technical.drawdownFrom20dHighPct}%</div>
                      <div className="text-xs text-slate-500">RSI {s.technical.rsi14}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {plan ? (
                        <>
                          <div className="font-semibold text-slate-900">
                            Rp {plan.entryMin.toLocaleString('id-ID')}–{plan.entryMax.toLocaleString('id-ID')}
                          </div>
                          <div className="text-[11px] font-sans text-slate-500">Area Support</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {plan ? (
                        <>
                          <div className="text-xs font-semibold text-emerald-700">
                            TP Rp {plan.tp1.toLocaleString('id-ID')} (+{plan.tp1Pct}%)
                          </div>
                          <div className="text-xs text-rose-700">
                            SL Rp {plan.stopLoss.toLocaleString('id-ID')} ({plan.stopLossPct}%) · R/R {plan.riskReward}
                          </div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                      <div className="font-semibold text-emerald-700">
                        {s.fundamental.fundamentalScore} / {s.reboundScore}
                      </div>
                      <div className="text-slate-500">EMA50 {s.technical.ema50.toLocaleString('id-ID')}</div>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400">
                      <ChevronRight className="w-4 h-4 inline" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
