import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { ScreenedStock } from '../types/screener';

interface AllStocksViewProps {
  stocks: ScreenedStock[];
  onSelectStock: (stock: ScreenedStock) => void;
}

type SortKey = 'gapUp' | 'ara' | 'rebound' | 'fundamental' | 'volumeRatio';

export function AllStocksView({ stocks, onSelectStock }: AllStocksViewProps) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('Semua');
  const [shariaOnly, setShariaOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortKey>('gapUp');

  const groups = ['Semua', 'LQ45', 'IDX80', 'Komoditas & Energi', 'High-Beta Mover'];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...stocks]
      .filter((s) => {
        if (shariaOnly && !s.isSharia) return false;
        if (groupFilter !== 'Semua' && s.indexGroup !== groupFilter) return false;
        if (!q) return true;
        return (
          s.ticker.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.sector.toLowerCase().includes(q) ||
          s.shariaIndex.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'gapUp') return b.estimatedGapPct - a.estimatedGapPct;
        if (sortBy === 'ara') return b.araScore - a.araScore;
        if (sortBy === 'rebound') return b.reboundScore - a.reboundScore;
        if (sortBy === 'fundamental')
          return b.fundamental.fundamentalScore - a.fundamental.fundamentalScore;
        return b.technical.volumeRatio - a.technical.volumeRatio;
      });
  }, [stocks, query, groupFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Daftar Lengkap Emiten Terscreening
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Evaluasi serentak rasio fundamental dan indikator teknikal seluruh saham likuid dalam radar BEI.
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {groups.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                groupFilter === grp
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={() => setShariaOnly(!shariaOnly)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              shariaOnly
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Khusus Syariah
          </button>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode / sektor..."
              className="w-full sm:w-52 pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Urutkan berdasarkan"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
          >
            <option value="gapUp">Urutkan: Potensi Gap Up</option>
            <option value="ara">Urutkan: Skor Potensi ARA</option>
            <option value="rebound">Urutkan: Skor Rebound</option>
            <option value="fundamental">Urutkan: Skor Fundamental</option>
            <option value="volumeRatio">Urutkan: Lonjakan Volume</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Emiten</th>
                <th className="py-2.5 px-4 text-right">Harga Close</th>
                <th className="py-2.5 px-4 text-right">1H</th>
                <th className="py-2.5 px-4 text-right">Vol / RSI</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Masuk</th>
                <th className="py-2.5 px-4 text-right">Rekomendasi Keluar (TP / SL)</th>
                <th className="py-2.5 px-4 text-right">Est. Gap</th>
                <th className="py-2.5 px-4 text-right">Fund</th>
                <th className="py-2.5 px-4 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-slate-500">
                    Tidak ada emiten yang cocok dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const sign = s.technical.change1dPct >= 0 ? '+' : '';
                  const strat = s.tradePlans?.recommendedStrategy ?? 'gap_up';
                  const plan =
                    strat === 'ara'
                      ? s.tradePlans?.ara
                      : strat === 'rebound'
                      ? s.tradePlans?.rebound
                      : s.tradePlans?.gapUp;
                  const stratLabel =
                    strat === 'ara' ? 'Potensi ARA' : strat === 'rebound' ? 'Rebound' : 'Gap Up';
                  return (
                    <tr
                      key={s.ticker}
                      onClick={() => onSelectStock(s)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-mono font-bold text-slate-900">{s.ticker}</div>
                        <div className="text-xs text-slate-500 truncate max-w-[210px]">
                          {s.sector} · {s.shariaIndex}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        Rp {s.technical.lastClose.toLocaleString('id-ID')}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                          s.technical.change1dPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {sign}
                        {s.technical.change1dPct}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        <div>{s.technical.volumeRatio}x Vol</div>
                        <div className="text-slate-500">RSI {s.technical.rsi14}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {plan ? (
                          <>
                            <div className="text-xs font-semibold text-slate-900">
                              Rp {plan.entryMin.toLocaleString('id-ID')}–{plan.entryMax.toLocaleString('id-ID')}
                            </div>
                            <div className="text-[11px] font-sans text-slate-500">{stratLabel}</div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {plan ? (
                          <>
                            <div className="text-xs font-semibold text-emerald-700">
                              TP Rp {plan.tp1.toLocaleString('id-ID')} (+{plan.tp1Pct}%)
                            </div>
                            <div className="text-xs text-rose-700">
                              SL Rp {plan.stopLoss.toLocaleString('id-ID')} ({plan.stopLossPct}%)
                            </div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-teal-700">
                        +{s.estimatedGapPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {s.fundamental.fundamentalScore}
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-400">
                        <ChevronRight className="w-4 h-4 inline" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
