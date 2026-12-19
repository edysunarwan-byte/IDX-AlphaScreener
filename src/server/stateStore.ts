import fs from 'fs';
import path from 'path';
import type {
  DeliveryLogEntry,
  SchedulerSettings,
  ScreeningRunResult,
  TelegramReportScope,
} from '../types/screener.ts';

interface PersistedState {
  enabled: boolean;
  scheduleTimeWib: string;
  weekdaysOnly: boolean;
  includeAiBrief: boolean;
  telegramScope: TelegramReportScope;
  telegramChatId: string;
  customTelegramBotToken: string;
  latestRun: ScreeningRunResult | null;
  deliveryLogs: DeliveryLogEntry[];
}

const STATE_FILE = path.resolve(process.cwd(), '.idx-screener-state.json');

const DEFAULT_STATE: PersistedState = {
  enabled: true,
  scheduleTimeWib: '08:15', // 45 menit sebelum IDX open 09:00 WIB
  weekdaysOnly: true,
  includeAiBrief: true,
  telegramScope: 'both',
  telegramChatId: '',
  customTelegramBotToken: '',
  latestRun: null,
  deliveryLogs: [],
};

let stateCache: PersistedState | null = null;

function loadState(): PersistedState {
  if (stateCache) return stateCache;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      stateCache = {
        ...DEFAULT_STATE,
        ...parsed,
        deliveryLogs: Array.isArray(parsed.deliveryLogs) ? parsed.deliveryLogs.slice(0, 30) : [],
      };
      return stateCache;
    }
  } catch (err) {
    console.warn('[StateStore] Gagal membaca state file, memakai default:', err);
  }
  stateCache = { ...DEFAULT_STATE };
  return stateCache;
}

function saveState(next: PersistedState): void {
  stateCache = next;
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[StateStore] Gagal menyimpan state file:', err);
  }
}

export function getEffectiveTelegramCredentials(): {
  botToken: string;
  chatId: string;
  tokenSource: 'env' | 'custom' | 'none';
} {
  const s = loadState();
  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const envChatId = process.env.TELEGRAM_CHAT_ID?.trim() || '';

  const botToken = envToken || s.customTelegramBotToken.trim();
  const chatId = s.telegramChatId.trim() || envChatId;

  const tokenSource = envToken ? 'env' : s.customTelegramBotToken.trim() ? 'custom' : 'none';
  return { botToken, chatId, tokenSource };
}

function maskToken(token: string): string {
  if (!token) return '';
  if (token.length <= 10) return '••••••••';
  return `${token.slice(0, 5)}••••••${token.slice(-4)}`;
}

export function getPublicSettings(): SchedulerSettings {
  const s = loadState();
  const creds = getEffectiveTelegramCredentials();
  return {
    enabled: s.enabled,
    scheduleTimeWib: s.scheduleTimeWib,
    weekdaysOnly: s.weekdaysOnly,
    includeAiBrief: s.includeAiBrief,
    telegramScope: s.telegramScope || 'both',
    telegramChatId: creds.chatId,
    hasTelegramToken: Boolean(creds.botToken),
    maskedTelegramToken: maskToken(creds.botToken),
    tokenSource: creds.tokenSource,
  };
}

export function updateSettings(patch: {
  enabled?: boolean;
  scheduleTimeWib?: string;
  weekdaysOnly?: boolean;
  includeAiBrief?: boolean;
  telegramScope?: TelegramReportScope;
  telegramChatId?: string;
  telegramBotToken?: string;
  clearCustomToken?: boolean;
}): SchedulerSettings {
  const s = loadState();
  const next: PersistedState = { ...s };

  if (typeof patch.enabled === 'boolean') next.enabled = patch.enabled;
  if (typeof patch.weekdaysOnly === 'boolean') next.weekdaysOnly = patch.weekdaysOnly;
  if (typeof patch.includeAiBrief === 'boolean') next.includeAiBrief = patch.includeAiBrief;
  if (
    patch.telegramScope === 'all' ||
    patch.telegramScope === 'sharia' ||
    patch.telegramScope === 'both'
  ) {
    next.telegramScope = patch.telegramScope;
  }

  if (typeof patch.scheduleTimeWib === 'string' && /^\d{2}:\d{2}$/.test(patch.scheduleTimeWib)) {
    const [hh, mm] = patch.scheduleTimeWib.split(':').map(Number);
    // Enforce pre-market window <= 08:30 WIB (at least 30 mins before 09:00 IDX open)
    if (hh >= 0 && hh <= 8 && mm >= 0 && mm <= 59 && !(hh === 8 && mm > 30)) {
      next.scheduleTimeWib = patch.scheduleTimeWib;
    }
  }

  if (typeof patch.telegramChatId === 'string') {
    next.telegramChatId = patch.telegramChatId.trim();
  }
  if (patch.clearCustomToken) {
    next.customTelegramBotToken = '';
  } else if (typeof patch.telegramBotToken === 'string' && patch.telegramBotToken.trim()) {
    next.customTelegramBotToken = patch.telegramBotToken.trim();
  }

  saveState(next);
  return getPublicSettings();
}

export function getLatestRun(): ScreeningRunResult | null {
  return loadState().latestRun;
}

export function saveLatestRun(run: ScreeningRunResult): void {
  const s = loadState();
  saveState({ ...s, latestRun: run });
}

export function getDeliveryLogs(): DeliveryLogEntry[] {
  return loadState().deliveryLogs;
}

export function appendDeliveryLog(entry: DeliveryLogEntry): void {
  const s = loadState();
  const nextLogs = [entry, ...s.deliveryLogs].slice(0, 30);
  saveState({ ...s, deliveryLogs: nextLogs });
}
