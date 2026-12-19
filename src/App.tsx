import { useCallback, useEffect, useState } from 'react';
import { Code2, RefreshCw } from 'lucide-react';
import type {
  DeliveryLogEntry,
  SchedulerSettings,
  ScreenedStock,
  ScreeningRunResult,
} from './types/screener';
import { MorningSummaryView } from './components/MorningSummaryView';
import { AllStocksView } from './components/AllStocksView';
import { MethodologyView } from './components/MethodologyView';
import { TelegramScheduleView } from './components/TelegramScheduleView';
import { CodeExportView } from './components/CodeExportView';
import { StockDetailPanel } from './components/StockDetailPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { apiUrl } from './lib/api';

type ActiveTab = 'summary' | 'sharia' | 'all' | 'methodology' | 'telegram' | 'code';

const DEFAULT_SETTINGS: SchedulerSettings = {
  enabled: true,
  scheduleTimeWib: '08:15',
  weekdaysOnly: true,
  includeAiBrief: true,
  telegramScope: 'both',
  telegramChatId: '',
  hasTelegramToken: false,
  maskedTelegramToken: '',
  tokenSource: 'none',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('summary');
  const [latest, setLatest] = useState<ScreeningRunResult | null>(null);
  const [settings, setSettings] = useState<SchedulerSettings>(DEFAULT_SETTINGS);
  const [deliveryLogs, setDeliveryLogs] = useState<DeliveryLogEntry[]>([]);
  const [wibNow, setWibNow] = useState<string>('');

  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isRunningScreen, setIsRunningScreen] = useState<boolean>(false);
  const [isSendingTelegram, setIsSendingTelegram] = useState<boolean>(false);
  const [selectedStock, setSelectedStock] = useState<ScreenedStock | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadLatest = useCallback(async () => {
    setIsInitialLoading(true);
    try {
      const res = await fetch(apiUrl('/api/screener/latest?init=1'));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data screener');
      setLatest(data.latest ?? null);
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.deliveryLogs)) setDeliveryLogs(data.deliveryLogs);
      if (data.wibNow) setWibNow(data.wibNow);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal terhubung ke server');
    } finally {
      setIsInitialLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadLatest();
  }, [loadLatest]);

  const handleRunScreening = async () => {
    setIsRunningScreen(true);
    try {
      const res = await fetch(apiUrl('/api/screener/run'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sendToTelegram: false,
          includeAiBrief: settings.includeAiBrief,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjalankan screening');
      setLatest(data.latest);
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.deliveryLogs)) setDeliveryLogs(data.deliveryLogs);
      if (data.wibNow) setWibNow(data.wibNow);
      showToast(
        'success',
        `Screening selesai (${data.latest.universeCount} emiten IDX diperbarui).`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menjalankan screening');
    } finally {
      setIsRunningScreen(false);
    }
  };

  const handleSendTelegram = async (scope: 'all' | 'sharia') => {
    if (!settings.hasTelegramToken || !settings.telegramChatId) {
      setActiveTab('telegram');
      showToast('error', 'Lengkapi Bot Token dan Chat ID Telegram terlebih dahulu.');
      return;
    }

    setIsSendingTelegram(true);
    try {
      const res = await fetch(apiUrl('/api/telegram/send-latest'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope }),
      });
      const data = await res.json();
      if (data.latest) setLatest(data.latest);
      if (Array.isArray(data.deliveryLogs)) setDeliveryLogs(data.deliveryLogs);
      if (!res.ok || !data.ok) {
        throw new Error(data.message || data.error || 'Gagal mengirim ke Telegram');
      }
      showToast('success', data.message);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengirim ke Telegram');
    } finally {
      setIsSendingTelegram(false);
    }
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'summary', label: 'Ringkasan Pagi' },
    { id: 'sharia', label: 'Saham Syariah' },
    { id: 'all', label: 'Semua Saham' },
    { id: 'methodology', label: 'Metodologi' },
    { id: 'telegram', label: 'Telegram & Jadwal' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            IDX AlphaScreener
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-teal-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleRunScreening}
              disabled={isRunningScreen}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRunningScreen ? 'animate-spin' : ''}`}
              />
              <span>{isRunningScreen ? 'Memindai BEI...' : 'Jalankan Screening'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-slate-100 px-4 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-teal-700 text-slate-900'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast Notification Banner */}
      {toast && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs font-semibold underline shrink-0"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'summary' && (
          <MorningSummaryView
            mode="all"
            latest={latest}
            settings={settings}
            isLoading={isInitialLoading || isRunningScreen}
            isSendingTelegram={isSendingTelegram}
            onSelectStock={setSelectedStock}
            onSendTelegram={handleSendTelegram}
            onRunScreening={handleRunScreening}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'sharia' && (
          <MorningSummaryView
            mode="sharia"
            latest={latest}
            settings={settings}
            isLoading={isInitialLoading || isRunningScreen}
            isSendingTelegram={isSendingTelegram}
            onSelectStock={setSelectedStock}
            onSendTelegram={handleSendTelegram}
            onRunScreening={handleRunScreening}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'all' && (
          <AllStocksView
            stocks={latest?.allScreened ?? []}
            onSelectStock={setSelectedStock}
          />
        )}

        {activeTab === 'methodology' && <MethodologyView />}

        {activeTab === 'telegram' && (
          <TelegramScheduleView
            settings={settings}
            deliveryLogs={deliveryLogs}
            wibNow={wibNow}
            onSettingsUpdated={(nextSettings, nextLogs) => {
              setSettings(nextSettings);
              setDeliveryLogs(nextLogs);
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'code' && <CodeExportView onNotify={showToast} />}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>IDX AlphaScreener · Analisis Kuantitatif Bursa Efek Indonesia</span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800 font-semibold whitespace-nowrap cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Unduh / Copy Source Code</span>
            </button>
            <span aria-hidden="true">·</span>
            <span>Bukan ajakan beli/jual. Selalu konfirmasi bid/offer saat pra-pembukaan 08:45 WIB.</span>
          </div>
        </div>
      </footer>

      {/* Slide-over Stock Detail Inspector */}
      <StockDetailPanel stock={selectedStock} onClose={() => setSelectedStock(null)} />
      <OfflineIndicator />
    </div>
  );
}
