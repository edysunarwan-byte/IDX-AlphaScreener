import { useState } from 'react';
import type { OhlcvBar } from '../types/screener';

interface StockChartProps {
  bars: OhlcvBar[];
  ema20: number;
  ema50: number;
  araTargetPrice: number;
  tp1?: number;
  stopLoss?: number;
}

export function StockChart({ bars, ema20, ema50, araTargetPrice, tp1, stopLoss }: StockChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (bars.length < 2) {
    return (
      <div className="h-48 flex items-center justify-center border border-slate-200 rounded-lg bg-slate-50 text-xs text-slate-500">
        Data historis grafik tidak tersedia.
      </div>
    );
  }

  const width = 620;
  const height = 220;
  const padLeft = 12;
  const padRight = 58;
  const padTop = 16;
  const priceHeight = 142;
  const volTop = 172;
  const volHeight = 34;

  const prices = bars.flatMap((b) => [b.high, b.low]);
  prices.push(ema20, ema50);
  if (tp1) prices.push(tp1);
  if (stopLoss) prices.push(stopLoss);
  const minPrice = Math.min(...prices) * 0.985;
  const maxPrice = Math.max(...prices) * 1.015;
  const priceRange = Math.max(1, maxPrice - minPrice);

  const maxVol = Math.max(1, ...bars.map((b) => b.volume));
  const plotWidth = width - padLeft - padRight;
  const stepX = plotWidth / bars.length;

  const yForPrice = (p: number) =>
    padTop + priceHeight - ((p - minPrice) / priceRange) * priceHeight;

  const ema20Y = yForPrice(ema20);
  const ema50Y = yForPrice(ema50);
  const tp1Y = tp1 ? yForPrice(tp1) : null;
  const slY = stopLoss ? yForPrice(stopLoss) : null;

  const activeBar = hoverIdx !== null ? bars[hoverIdx] : bars[bars.length - 1];

  return (
    <div className="border border-slate-200 rounded-lg bg-white p-3">
      <div className="flex items-center justify-between gap-4 pb-2 mb-2 border-b border-slate-100 text-xs">
        <div className="font-mono tabular-nums text-slate-700 flex items-center gap-3 flex-wrap">
          <span className="font-semibold text-slate-900">{activeBar.date}</span>
          <span>O {activeBar.open.toLocaleString('id-ID')}</span>
          <span>H {activeBar.high.toLocaleString('id-ID')}</span>
          <span>L {activeBar.low.toLocaleString('id-ID')}</span>
          <span className="font-semibold text-slate-900">
            C {activeBar.close.toLocaleString('id-ID')}
          </span>
        </div>
        <div className="font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
          Vol {(activeBar.volume / 1_000_000).toFixed(2)}M
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Horizontal Grid Lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const val = minPrice + priceRange * (1 - t);
          const y = padTop + priceHeight * t;
          return (
            <g key={t}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#F1F5F9"
                strokeWidth="1"
              />
              <text
                x={width - padRight + 6}
                y={y + 3}
                fontSize="9.5"
                fill="#64748B"
                className="font-mono tabular-nums"
              >
                {Math.round(val).toLocaleString('id-ID')}
              </text>
            </g>
          );
        })}

        {/* EMA 20 & EMA 50 Reference Lines */}
        <line
          x1={padLeft}
          y1={ema20Y}
          x2={width - padRight}
          y2={ema20Y}
          stroke="#0D9488"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <line
          x1={padLeft}
          y1={ema50Y}
          x2={width - padRight}
          y2={ema50Y}
          stroke="#D97706"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        {tp1Y !== null && (
          <line
            x1={padLeft}
            y1={tp1Y}
            x2={width - padRight}
            y2={tp1Y}
            stroke="#16A34A"
            strokeWidth="1.2"
            strokeDasharray="5 3"
          />
        )}
        {slY !== null && (
          <line
            x1={padLeft}
            y1={slY}
            x2={width - padRight}
            y2={slY}
            stroke="#DC2626"
            strokeWidth="1.2"
            strokeDasharray="5 3"
          />
        )}

        {/* Candlesticks & Volume Bars */}
        {bars.map((bar, idx) => {
          const xCenter = padLeft + idx * stepX + stepX / 2;
          const isUp = bar.close >= bar.open;
          const color = isUp ? '#059669' : '#DC2626';
          const yHigh = yForPrice(bar.high);
          const yLow = yForPrice(bar.low);
          const yOpen = yForPrice(bar.open);
          const yClose = yForPrice(bar.close);
          const bodyTop = Math.min(yOpen, yClose);
          const bodyH = Math.max(1.5, Math.abs(yOpen - yClose));
          const candleW = Math.max(3, Math.min(9, stepX * 0.62));

          const vH = (bar.volume / maxVol) * volHeight;
          const vY = volTop + (volHeight - vH);

          return (
            <g
              key={bar.date}
              onMouseEnter={() => setHoverIdx(idx)}
              className="cursor-crosshair"
            >
              {hoverIdx === idx && (
                <rect
                  x={padLeft + idx * stepX}
                  y={padTop}
                  width={stepX}
                  height={height - padTop - 10}
                  fill="#0F172A"
                  fillOpacity="0.04"
                />
              )}
              <line
                x1={xCenter}
                y1={yHigh}
                x2={xCenter}
                y2={yLow}
                stroke={color}
                strokeWidth="1.2"
              />
              <rect
                x={xCenter - candleW / 2}
                y={bodyTop}
                width={candleW}
                height={bodyH}
                fill={color}
                rx="0.5"
              />
              <rect
                x={xCenter - candleW / 2}
                y={vY}
                width={candleW}
                height={Math.max(1, vH)}
                fill={color}
                fillOpacity="0.35"
              />
            </g>
          );
        })}
      </svg>

      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
        <div className="flex items-center gap-4">
          <span className="text-teal-700">EMA20: Rp {ema20.toLocaleString('id-ID')}</span>
          <span className="text-amber-700">EMA50: Rp {ema50.toLocaleString('id-ID')}</span>
        </div>
        <span>Batas ARA Hari Ini: Rp {araTargetPrice.toLocaleString('id-ID')}</span>
      </div>
    </div>
  );
}
