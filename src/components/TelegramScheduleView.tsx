import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Send, ShieldCheck } from 'lucide-react';
import type {
  DeliveryLogEntry,
  SchedulerSettings,
  TelegramReportScope,
} from '../types/screener';
import { apiUrl } from '../lib/api';

interface TelegramScheduleViewProps {
  settings: SchedulerSettings;
  deliveryLogs: DeliveryLogEntry[];
  wibNow: string;
  onSettingsUpdated: (next: SchedulerSettings, logs: DeliveryLogEntry[]) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function TelegramScheduleView({
  settings,
  deliveryLogs,
  wibNow,
  onSettingsUpdated,
  onNotify,
}: TelegramScheduleViewProps) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [scheduleTimeWib, setScheduleTimeWib] = useState(settings.scheduleTimeWib);
  const [weekdaysOnly, setWeekdaysOnly] = useState(settings.weekdaysOnly);
  const [includeAiBrief, setIncludeAiBrief] = useState(settings.includeAiBrief);
  const [telegramScope, setTelegramScope] = useState<TelegramReportScope>(
    settings.telegramScope || 'both'
  );
  const [telegramChatId, setTelegramChatId] = useState(settings.telegramChatId);
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [previewText, setPreviewText] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    setEnabled(settings.enabled);
    setScheduleTimeWib(settings.scheduleTimeWib);
    setWeekdaysOnly(settings.weekdaysOnly);
    setIncludeAiBrief(settings.includeAiBrief);
    setTelegramScope(settings.telegramScope || 'both');
    setTelegramChatId(settings.telegramChatId);
  }, [settings]);

  useEffect(() => {
    fetch(apiUrl(`/api/telegram/preview?scope=${encodeURIComponent(telegramScope)}`))
      .then((r) => r.json())
      .then((d: { previewText?: string }) => {
        if (d.previewText) setPreviewText(d.previewText);
      })
      .catch(() => {});
  }, [deliveryLogs.length, telegramScope]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch(apiUrl('/api/settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          scheduleTimeWib,
          weekdaysOnly,
          includeAiBrief,
          telegramScope,
          telegramChatId,
          ...(telegramBotToken.trim() ? { telegramBotToken: telegramBotToken.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan pengaturan');
      onSettingsUpdated(data.settings, data.deliveryLogs);
      setTelegramBotToken('');
      onNotify('success', `Pengaturan disimpan. Jadwal otomatis ${data.settings.scheduleTimeWib} WIB.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestTelegram = async () => {
    setIsTesting(true);
    try {
      const res = await fetch(apiUrl('/api/telegram/test'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: telegramChatId,
          ...(telegramBotToken.trim() ? { botToken: telegramBotToken.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (data.deliveryLogs) {
        onSettingsUpdated(settings, data.deliveryLogs);
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.message || data.error || 'Tes pengiriman Telegram gagal');
      }
      onNotify('success', data.message);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Tes Telegram gagal');
    } finally {
      setIsTesting(false);
    }
  };

  const presetTimes = ['07:45', '08:00', '08:15', '08:30'];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">Otomatisasi Pengiriman Pagi</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Jadwal Pre-Market &amp; Integrasi Telegram
          </h1>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-teal-700" />
          <span>Waktu Server: {wibNow}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Configuration Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Konfigurasi Jadwal &amp; Bot Telegram
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Bursa Efek Indonesia buka pukul 09:00 WIB. Jadwal dibatasi maksimal pukul 08:30 WIB
              (minimal 30 menit sebelum pembukaan).
            </p>
          </div>

          {/* Schedule Controls */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Aktifkan Screening &amp; Kirim Otomatis
                </div>
                <div className="text-xs text-slate-500">
                  Menjalankan engine screener dan mengirim hasil ke Telegram sesuai jadwal WIB
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => setEnabled(!enabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  enabled ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Jam Pengiriman Harian (Zona Waktu Asia/Jakarta - WIB)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {presetTimes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setScheduleTimeWib(t)}
                    className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium rounded-lg border transition-colors ${
                      scheduleTimeWib === t
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {t} WIB
                  </button>
                ))}
                <input
                  type="time"
                  min="06:00"
                  max="08:30"
                  value={scheduleTimeWib}
                  onChange={(e) => setScheduleTimeWib(e.target.value)}
                  className="px-3 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={weekdaysOnly}
                  onChange={(e) => setWeekdaysOnly(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Khusus Hari Bursa (Senin–Jumat)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Lewati hari Sabtu dan Minggu
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={includeAiBrief}
                  onChange={(e) => setIncludeAiBrief(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Sertakan Ringkasan Katalis AI
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Cari sentimen global &amp; komoditas terkini
                  </div>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Cakupan Saham pada Laporan Telegram Pagi
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { value: 'both', label: 'Reguler + Syariah' },
                    { value: 'all', label: 'Semua IDX (Reguler)' },
                    { value: 'sharia', label: 'Khusus Saham Syariah' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTelegramScope(opt.value)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      telegramScope === opt.value
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Telegram Bot Inputs */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Kredensial Bot Telegram</h3>
              {settings.hasTelegramToken && (
                <span className="text-xs text-emerald-700 inline-flex items-center gap-1 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Token aktif ({settings.maskedTelegramToken})
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telegram Bot Token (dari @BotFather)
              </label>
              <input
                type="password"
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder={
                  settings.hasTelegramToken
                    ? `Tersimpan di server (${settings.maskedTelegramToken}) — isi untuk mengganti`
                    : 'Contoh: 7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxx'
                }
                autoComplete="off"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Disimpan khusus di server backend dan tidak pernah dikirim kembali ke browser.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telegram Chat ID / Channel ID
              </label>
              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="Contoh: 123456789 atau -1001234567890"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Chat ID pribadi bisa didapat dari @userinfobot; pastikan Anda sudah klik /start
                pada bot Anda.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleTestTelegram}
              disabled={isTesting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-teal-700" />
              <span>{isTesting ? 'Mengirim Tes...' : 'Kirim Pesan Tes'}</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
          </div>
        </form>

        {/* Right: Telegram Preview & Delivery Logs */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
              Pratinjau Format Pesan Telegram
            </div>
            {previewText ? (
              <pre className="mt-3 p-3.5 bg-slate-900 text-slate-100 rounded-lg text-[11px] font-mono leading-relaxed whitespace-pre-wrap overflow-x-auto max-h-80">
                {previewText.replace(/<[^>]+>/g, '')}
              </pre>
            ) : (
              <p className="text-xs text-slate-500 mt-3">
                Jalankan screening sekali untuk melihat pratinjau pesan yang akan dikirim ke
                Telegram.
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Riwayat Pengiriman Telegram</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {deliveryLogs.length} catatan
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {deliveryLogs.length === 0 ? (
                <div className="p-5 text-xs text-slate-500 text-center">
                  Belum ada riwayat pengiriman ke Telegram.
                </div>
              ) : (
                deliveryLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono tabular-nums text-slate-500">
                        {log.timestampWib}
                      </span>
                      <span
                        className={`font-semibold ${
                          log.success ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {log.success ? 'Berhasil' : 'Gagal'} · {log.trigger}
                      </span>
                    </div>
                    <div className="text-slate-800 font-medium">{log.message}</div>
                    <div className="text-slate-500 truncate">{log.topTickersSummary}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
