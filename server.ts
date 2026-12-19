import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import cron, { type ScheduledTask } from 'node-cron';
import { runIdxQuantitativeScreening } from './src/server/idxScreener.ts';
import { generatePreMarketAiBrief } from './src/server/geminiBrief.ts';
import {
  formatTelegramScreeningMessage,
  sendTelegramHtmlMessage,
} from './src/server/telegramService.ts';
import {
  appendDeliveryLog,
  getDeliveryLogs,
  getEffectiveTelegramCredentials,
  getLatestRun,
  getPublicSettings,
  saveLatestRun,
  updateSettings,
} from './src/server/stateStore.ts';
import {
  buildProjectZipBuffer,
  listExportableFiles,
  readExportableRawFile,
  readExportableTextFile,
} from './src/server/codeExporter.ts';
import type { ScreeningRunResult, TelegramReportScope } from './src/types/screener.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

let activeCronTask: ScheduledTask | null = null;
let isScreeningInProgress = false;

function formatWibNow(): string {
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date()) + ' WIB'
  );
}

async function executeFullScreening(options: {
  trigger: 'manual' | 'scheduled' | 'startup';
  sendToTelegram: boolean;
  includeAiBrief?: boolean;
}): Promise<ScreeningRunResult> {
  if (isScreeningInProgress) {
    const cached = getLatestRun();
    if (cached) return cached;
  }

  isScreeningInProgress = true;
  try {
    const settings = getPublicSettings();
    const useAi = options.includeAiBrief ?? settings.includeAiBrief;

    const quant = await runIdxQuantitativeScreening();

    let aiBrief = null;
    if (useAi && quant.allScreened.length > 0) {
      aiBrief = await generatePreMarketAiBrief(
        quant.ihsg,
        quant.topGapUp,
        quant.topAra,
        quant.topRebound,
        [...quant.shariaTopGapUp, ...quant.shariaTopAra, ...quant.shariaTopRebound]
      );
    }

    // Attach per-stock AI catalyst if available
    if (aiBrief?.stockCatalysts) {
      const attach = (list: typeof quant.topGapUp) =>
        list.map((item) => ({
          ...item,
          aiCatalyst: aiBrief?.stockCatalysts[item.ticker] || item.aiCatalyst,
        }));
      quant.topGapUp = attach(quant.topGapUp);
      quant.topAra = attach(quant.topAra);
      quant.topRebound = attach(quant.topRebound);
      quant.shariaTopGapUp = attach(quant.shariaTopGapUp);
      quant.shariaTopAra = attach(quant.shariaTopAra);
      quant.shariaTopRebound = attach(quant.shariaTopRebound);
      quant.allScreened = attach(quant.allScreened);
    }

    const shariaUniverseCount = quant.allScreened.filter((s) => s.isSharia).length;

    const runResult: ScreeningRunResult = {
      runId: `run_${Date.now()}`,
      timestamp: new Date().toISOString(),
      wibTimestamp: formatWibNow(),
      trigger: options.trigger,
      universeCount: quant.allScreened.length,
      shariaUniverseCount,
      ihsg: quant.ihsg,
      jii: quant.jii,
      topGapUp: quant.topGapUp,
      topAra: quant.topAra,
      topRebound: quant.topRebound,
      shariaTopGapUp: quant.shariaTopGapUp,
      shariaTopAra: quant.shariaTopAra,
      shariaTopRebound: quant.shariaTopRebound,
      allScreened: quant.allScreened,
      aiBrief,
      telegramSent: false,
      telegramStatusMessage: options.sendToTelegram
        ? 'Memproses pengiriman...'
        : 'Tidak dikirim otomatis (hanya pratinjau web)',
    };

    if (options.sendToTelegram) {
      const creds = getEffectiveTelegramCredentials();
      const messageHtml = formatTelegramScreeningMessage(runResult, settings.telegramScope);
      const tgResult = await sendTelegramHtmlMessage(creds.botToken, creds.chatId, messageHtml);
      runResult.telegramSent = tgResult.ok;
      runResult.telegramStatusMessage = tgResult.message;

      appendDeliveryLog({
        id: `log_${Date.now()}`,
        timestampWib: runResult.wibTimestamp,
        trigger: options.trigger === 'scheduled' ? 'scheduled' : 'manual',
        success: tgResult.ok,
        message: tgResult.message,
        topTickersSummary:
          settings.telegramScope === 'sharia'
            ? `[Syariah] Gap: ${runResult.shariaTopGapUp.map((s) => s.ticker).join(', ')} | ARA: ${runResult.shariaTopAra.map((s) => s.ticker).join(', ')}`
            : `Gap: ${runResult.topGapUp.map((s) => s.ticker).join(', ')} | ARA: ${runResult.topAra.map((s) => s.ticker).join(', ')} | Rebound: ${runResult.topRebound.map((s) => s.ticker).join(', ')}`,
      });
    }

    saveLatestRun(runResult);
    return runResult;
  } finally {
    isScreeningInProgress = false;
  }
}

function reconfigureCronScheduler(): void {
  if (activeCronTask) {
    activeCronTask.stop();
    activeCronTask = null;
  }

  const settings = getPublicSettings();
  if (!settings.enabled) {
    return;
  }

  const [hhStr, mmStr] = settings.scheduleTimeWib.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  const dayField = settings.weekdaysOnly ? '1-5' : '*';
  const expression = `${mm} ${hh} * * ${dayField}`;

  activeCronTask = cron.schedule(
    expression,
    async () => {
      console.log(`[Scheduler] Menjalankan screening pre-market otomatis (${settings.scheduleTimeWib} WIB)...`);
      try {
        await executeFullScreening({
          trigger: 'scheduled',
          sendToTelegram: true,
        });
      } catch (err) {
        console.error('[Scheduler] Gagal menjalankan screening terjadwal:', err);
      }
    },
    { timezone: 'Asia/Jakarta' }
  );

  console.log(
    `[Scheduler] Jadwal pre-market aktif: ${settings.scheduleTimeWib} WIB (${settings.weekdaysOnly ? 'Senin-Jumat' : 'Setiap Hari'})`
  );
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, wibNow: formatWibNow() });
  });

  // Get latest screening result, settings, and delivery logs
  app.get('/api/screener/latest', async (req, res) => {
    try {
      let latest = getLatestRun();
      const autoInit = req.query.init === '1';
      const missingFields =
        latest &&
        (!Array.isArray(latest.shariaTopGapUp) || !latest.topGapUp?.[0]?.tradePlans);
      if ((!latest || missingFields) && autoInit) {
        latest = await executeFullScreening({
          trigger: 'startup',
          sendToTelegram: false,
          includeAiBrief: false,
        });
      }
      res.json({
        latest,
        settings: getPublicSettings(),
        deliveryLogs: getDeliveryLogs(),
        wibNow: formatWibNow(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal memuat data screener',
      });
    }
  });

  // Run screening on demand
  app.post('/api/screener/run', async (req, res) => {
    try {
      const body = (req.body ?? {}) as {
        sendToTelegram?: boolean;
        includeAiBrief?: boolean;
      };
      const result = await executeFullScreening({
        trigger: 'manual',
        sendToTelegram: Boolean(body.sendToTelegram),
        includeAiBrief:
          typeof body.includeAiBrief === 'boolean' ? body.includeAiBrief : undefined,
      });
      res.json({
        latest: result,
        settings: getPublicSettings(),
        deliveryLogs: getDeliveryLogs(),
        wibNow: formatWibNow(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal menjalankan screening saham',
      });
    }
  });

  // Send latest screening result to Telegram without re-fetching market data
  app.post('/api/telegram/send-latest', async (req, res) => {
    try {
      const latest = getLatestRun();
      if (!latest) {
        res.status(400).json({ error: 'Belum ada hasil screening. Jalankan screening terlebih dahulu.' });
        return;
      }
      const body = (req.body ?? {}) as { scope?: TelegramReportScope };
      const settings = getPublicSettings();
      const scope: TelegramReportScope =
        body.scope === 'all' || body.scope === 'sharia' || body.scope === 'both'
          ? body.scope
          : settings.telegramScope;

      const creds = getEffectiveTelegramCredentials();
      const html = formatTelegramScreeningMessage(latest, scope);
      const tgRes = await sendTelegramHtmlMessage(creds.botToken, creds.chatId, html);

      const updated: ScreeningRunResult = {
        ...latest,
        telegramSent: tgRes.ok,
        telegramStatusMessage: tgRes.message,
      };
      saveLatestRun(updated);

      const gapList = scope === 'sharia' ? latest.shariaTopGapUp : latest.topGapUp;
      const araList = scope === 'sharia' ? latest.shariaTopAra : latest.topAra;
      const rebList = scope === 'sharia' ? latest.shariaTopRebound : latest.topRebound;

      appendDeliveryLog({
        id: `log_${Date.now()}`,
        timestampWib: formatWibNow(),
        trigger: 'manual',
        success: tgRes.ok,
        message: tgRes.message,
        topTickersSummary: `${scope === 'sharia' ? '[Syariah] ' : ''}Gap: ${gapList.map((s) => s.ticker).join(', ')} | ARA: ${araList.map((s) => s.ticker).join(', ')} | Rebound: ${rebList.map((s) => s.ticker).join(', ')}`,
      });

      res.status(tgRes.ok ? 200 : 400).json({
        ok: tgRes.ok,
        message: tgRes.message,
        latest: updated,
        deliveryLogs: getDeliveryLogs(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal mengirim ke Telegram',
      });
    }
  });

  // Test Telegram Bot Token & Chat ID
  app.post('/api/telegram/test', async (req, res) => {
    try {
      const body = (req.body ?? {}) as { botToken?: string; chatId?: string };
      const creds = getEffectiveTelegramCredentials();
      const testToken = body.botToken?.trim() || creds.botToken;
      const testChatId = body.chatId?.trim() || creds.chatId;

      const testHtml = [
        `<b>IDX ALPHA SCREENER — TES KONEKSI</b>`,
        `Waktu Server: <code>${formatWibNow()}</code>`,
        `Koneksi bot Telegram berhasil. Ringkasan pre-market IDX siap dikirim otomatis sebelum pembukaan bursa (09:00 WIB).`,
      ].join('\n');

      const result = await sendTelegramHtmlMessage(testToken, testChatId, testHtml);
      appendDeliveryLog({
        id: `log_${Date.now()}`,
        timestampWib: formatWibNow(),
        trigger: 'test',
        success: result.ok,
        message: result.message,
        topTickersSummary: 'Pesan Uji Koneksi Bot',
      });

      res.status(result.ok ? 200 : 400).json({
        ok: result.ok,
        message: result.message,
        deliveryLogs: getDeliveryLogs(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal menguji koneksi Telegram',
      });
    }
  });

  // Get & update scheduler + Telegram settings
  app.get('/api/settings', (_req, res) => {
    res.json({
      settings: getPublicSettings(),
      deliveryLogs: getDeliveryLogs(),
      wibNow: formatWibNow(),
    });
  });

  app.put('/api/settings', (req, res) => {
    const body = (req.body ?? {}) as {
      enabled?: boolean;
      scheduleTimeWib?: string;
      weekdaysOnly?: boolean;
      includeAiBrief?: boolean;
      telegramScope?: TelegramReportScope;
      telegramChatId?: string;
      telegramBotToken?: string;
      clearCustomToken?: boolean;
    };

    const updated = updateSettings(body);
    reconfigureCronScheduler();
    res.json({
      settings: updated,
      deliveryLogs: getDeliveryLogs(),
      wibNow: formatWibNow(),
    });
  });

  // Preview formatted Telegram HTML text for UI preview
  app.get('/api/telegram/preview', (req, res) => {
    const latest = getLatestRun();
    if (!latest) {
      res.json({ previewText: '' });
      return;
    }
    const qScope = req.query.scope;
    const settings = getPublicSettings();
    const scope: TelegramReportScope =
      qScope === 'all' || qScope === 'sharia' || qScope === 'both'
        ? qScope
        : settings.telegramScope;
    res.json({ previewText: formatTelegramScreeningMessage(latest, scope) });
  });

  // List exportable source files (excludes secrets, .env, state files, node_modules, build outputs)
  app.get('/api/code/files', (_req, res) => {
    const files = listExportableFiles();
    const totalBytes = files.reduce((acc, f) => acc + f.size, 0);
    res.json({
      files,
      totalFiles: files.length,
      totalBytes,
    });
  });

  // Read single allowlisted source file text for preview & clipboard copy
  app.get('/api/code/file', (req, res) => {
    const reqPath = typeof req.query.path === 'string' ? req.query.path : '';
    const fileData = readExportableTextFile(reqPath);
    if (!fileData) {
      res.status(404).json({ error: 'File tidak ditemukan atau tidak diizinkan.' });
      return;
    }
    res.json(fileData);
  });

  // Download single allowlisted file
  app.get('/api/code/raw', (req, res) => {
    const reqPath = typeof req.query.path === 'string' ? req.query.path : '';
    const raw = readExportableRawFile(reqPath);
    if (!raw) {
      res.status(404).json({ error: 'File tidak ditemukan atau tidak diizinkan.' });
      return;
    }
    const safeFileName = raw.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(raw.buffer);
  });

  // Download complete project or Android/APK project as ZIP archive
  app.get('/api/code/download', async (req, res) => {
    try {
      const scope = req.query.scope === 'android' ? 'android' : 'all';
      const zipBuffer = await buildProjectZipBuffer(scope);
      const filename =
        scope === 'android'
          ? 'idx-alphascreener-android-project.zip'
          : 'idx-alphascreener-source-code.zip';
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(zipBuffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal membuat arsip ZIP kode sumber',
      });
    }
  });

  // Frontend middleware / static serving
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output tidak ditemukan.');
      }
    });
  }

  reconfigureCronScheduler();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] IDX AlphaScreener berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
