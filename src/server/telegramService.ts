import type { ScreeningRunResult, ScreenedStock, TelegramReportScope } from '../types/screener.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatRp(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

function formatEntryRange(min: number, max: number): string {
  if (min === max) return formatRp(min);
  return `Rp ${Math.round(min).toLocaleString('id-ID')}–${Math.round(max).toLocaleString('id-ID')}`;
}

function appendBucketLines(
  lines: string[],
  headingPrefix: string,
  gapUp: ScreenedStock[],
  ara: ScreenedStock[],
  rebound: ScreenedStock[]
): void {
  lines.push('');
  lines.push(`<b>${escapeHtml(headingPrefix)}1. TOP 5 POTENSI GAP UP (Tertinggi ke Terendah)</b>`);
  gapUp.forEach((s, idx) => {
    const sign = s.technical.change1dPct >= 0 ? '+' : '';
    const p = s.tradePlans.gapUp;
    lines.push(
      `${idx + 1}. <b>${escapeHtml(s.ticker)}</b> · ${formatRp(s.technical.lastClose)} (${sign}${s.technical.change1dPct}%) | Est Gap: <b>+${s.estimatedGapPct.toFixed(2)}%</b> | Vol ${s.technical.volumeRatio}x`
    );
    lines.push(
      `   ↳ Masuk: <code>${formatEntryRange(p.entryMin, p.entryMax)}</code> | Keluar TP: <code>${formatRp(p.tp1)}</code> (+${p.tp1Pct}%) / <code>${formatRp(p.tp2)}</code> | SL: <code>${formatRp(p.stopLoss)}</code> (${p.stopLossPct}%)`
    );
  });

  lines.push('');
  lines.push(`<b>${escapeHtml(headingPrefix)}2. TOP 5 BERPOTENSI ARA HARI INI</b>`);
  ara.forEach((s, idx) => {
    const p = s.tradePlans.ara;
    lines.push(
      `${idx + 1}. <b>${escapeHtml(s.ticker)}</b> · ${formatRp(s.technical.lastClose)} | Target ARA (+${s.technical.araLimitPct}%): <b>${formatRp(s.technical.araTargetPrice)}</b> | Vol ${s.technical.volumeRatio}x | Skor ${s.araScore}/100`
    );
    lines.push(
      `   ↳ Masuk: <code>${formatEntryRange(p.entryMin, p.entryMax)}</code> | Keluar TP: <code>${formatRp(p.tp1)}</code> (+${p.tp1Pct}%) / ARA <code>${formatRp(p.tp2)}</code> | SL: <code>${formatRp(p.stopLoss)}</code> (${p.stopLossPct}%)`
    );
  });

  lines.push('');
  lines.push(`<b>${escapeHtml(headingPrefix)}3. TOP 5 REBOUND KUAT SETELAH KOREKSI</b>`);
  rebound.forEach((s, idx) => {
    const p = s.tradePlans.rebound;
    lines.push(
      `${idx + 1}. <b>${escapeHtml(s.ticker)}</b> · ${formatRp(s.technical.lastClose)} | Koreksi ${s.technical.drawdownFrom20dHighPct}% | RSI ${s.technical.rsi14} | Fund ${s.fundamental.fundamentalScore}/100`
    );
    lines.push(
      `   ↳ Masuk: <code>${formatEntryRange(p.entryMin, p.entryMax)}</code> | Keluar TP: <code>${formatRp(p.tp1)}</code> (+${p.tp1Pct}%) / <code>${formatRp(p.tp2)}</code> | SL: <code>${formatRp(p.stopLoss)}</code> (${p.stopLossPct}%)`
    );
  });
}

export function formatTelegramScreeningMessage(
  run: ScreeningRunResult,
  scope: TelegramReportScope = 'all'
): string {
  const lines: string[] = [];

  const titleSuffix =
    scope === 'sharia'
      ? ' (KHUSUS SYARIAH)'
      : scope === 'both'
      ? ' (REGULER + SYARIAH)'
      : '';
  lines.push(`<b>IDX ALPHA SCREENER — PRE-MARKET BRIEF${titleSuffix}</b>`);
  lines.push(`Waktu: <code>${escapeHtml(run.wibTimestamp)}</code>`);

  if (run.ihsg && (scope === 'all' || scope === 'both')) {
    const sign = run.ihsg.change1dPct >= 0 ? '+' : '';
    lines.push(
      `IHSG: <b>${run.ihsg.lastClose.toLocaleString('id-ID')}</b> (${sign}${run.ihsg.change1dPct}% · Regime: ${escapeHtml(run.ihsg.regime)})`
    );
  }
  if (run.jii && (scope === 'sharia' || scope === 'both')) {
    const sign = run.jii.change1dPct >= 0 ? '+' : '';
    lines.push(
      `JII (Syariah): <b>${run.jii.lastClose.toLocaleString('id-ID')}</b> (${sign}${run.jii.change1dPct}% · Regime: ${escapeHtml(run.jii.regime)})`
    );
  }

  if (run.aiBrief?.summary) {
    lines.push('');
    lines.push(`<b>Sentimen Pagi:</b> ${escapeHtml(run.aiBrief.summary)}`);
  }

  if (scope === 'all' || scope === 'both') {
    appendBucketLines(
      lines,
      scope === 'both' ? '[REGULER] ' : '',
      run.topGapUp,
      run.topAra,
      run.topRebound
    );
  }

  if (scope === 'sharia' || scope === 'both') {
    appendBucketLines(
      lines,
      '[SYARIAH JII/ISSI] ',
      run.shariaTopGapUp,
      run.shariaTopAra,
      run.shariaTopRebound
    );
  }

  lines.push('');
  lines.push(`<i>Catatan: Screening otomatis berbasis data historis BEI &amp; rasio fundamental. Kelola risiko &amp; konfirmasi bid/offer pra-pembukaan 08:45 WIB.</i>`);

  return lines.join('\n');
}

export async function sendTelegramHtmlMessage(
  botToken: string,
  chatId: string,
  htmlText: string
): Promise<{ ok: boolean; message: string }> {
  const cleanToken = botToken.trim();
  const cleanChatId = chatId.trim();

  if (!cleanToken) {
    return { ok: false, message: 'Token Bot Telegram belum dikonfigurasi.' };
  }
  if (!cleanChatId) {
    return { ok: false, message: 'Chat ID Telegram belum dikonfigurasi.' };
  }

  const endpoint = `https://api.telegram.org/bot${cleanToken}/sendMessage`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cleanChatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const payload = (await res.json()) as {
      ok?: boolean;
      description?: string;
      result?: { message_id?: number };
    };

    if (!res.ok || !payload.ok) {
      return {
        ok: false,
        message: payload.description || `Telegram API error (HTTP ${res.status})`,
      };
    }

    return {
      ok: true,
      message: `Terkirim ke Telegram (Message ID #${payload.result?.message_id ?? 'OK'})`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal menghubungi Telegram API: ${err instanceof Error ? err.message : 'Network error'}`,
    };
  }
}
