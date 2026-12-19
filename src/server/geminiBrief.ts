import { GoogleGenAI } from '@google/genai';
import type { AiMarketBrief, IhsgSnapshot, ScreenedStock } from '../types/screener.ts';

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function generatePreMarketAiBrief(
  ihsg: IhsgSnapshot | null,
  topGapUp: ScreenedStock[],
  topAra: ScreenedStock[],
  topRebound: ScreenedStock[],
  shariaStocks: ScreenedStock[] = []
): Promise<AiMarketBrief | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const uniqueTickers = Array.from(
    new Set([
      ...topGapUp.map((s) => s.ticker),
      ...topAra.map((s) => s.ticker),
      ...topRebound.map((s) => s.ticker),
      ...shariaStocks.map((s) => s.ticker),
    ])
  );

  const wibToday = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'full',
  }).format(new Date());

  const prompt = `Hari ini ${wibToday}. Anda adalah analis ekuitas senior di meja riset Bursa Efek Indonesia (IDX).
Data kuantitatif penutupan terakhir:
- IHSG: ${ihsg ? `${ihsg.lastClose.toLocaleString('id-ID')} (${ihsg.change1dPct >= 0 ? '+' : ''}${ihsg.change1dPct}%, regime: ${ihsg.regime})` : 'Tidak tersedia'}
- Kandidat Top Gap Up: ${topGapUp.map((s) => `${s.ticker} (Rp ${s.technical.lastClose}, Est Gap +${s.estimatedGapPct}%, Vol ${s.technical.volumeRatio}x)`).join('; ')}
- Kandidat Top Potensi ARA: ${topAra.map((s) => `${s.ticker} (Rp ${s.technical.lastClose}, Target ARA Rp ${s.technical.araTargetPrice}, Vol ${s.technical.volumeRatio}x)`).join('; ')}
- Kandidat Top Rebound Kuat: ${topRebound.map((s) => `${s.ticker} (Rp ${s.technical.lastClose}, Koreksi ${s.technical.drawdownFrom20dHighPct}%, RSI ${s.technical.rsi14})`).join('; ')}

Gunakan pencarian web untuk mengecek sentimen bursa global semalam (S&P 500, Nasdaq), harga komoditas utama (Emas, Batu Bara, Nikel, Minyak Brent), kurs USD/IDR, dan katalis berita/aksi korporasi terbaru untuk emiten IDX berikut: ${uniqueTickers.join(', ')}.

Kembalikan HANYA JSON valid dengan struktur persis ini:
{
  "summary": "Ringkasan sentimen pre-market IHSG hari ini dalam 2-3 kalimat padat bahasa Indonesia.",
  "globalDrivers": ["Poin driver global/komoditas 1", "Poin 2", "Poin 3"],
  "sectorFocus": ["Sektor potensial 1", "Sektor potensial 2"],
  "stockCatalysts": {
    "TICKER": "Catatan katalis berita/fundamental/teknikal singkat maksimal 15 kata"
  }
}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const sources: Array<{ title: string; url: string }> = [];
    const seenUrls = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                seenUrls.add(ann.url);
                sources.push({
                  title: ann.title || ann.url,
                  url: ann.url,
                });
              }
            }
          }
        }
      }
    }

    const rawText = interaction.output_text ?? '';
    const parsed = extractJsonObject(rawText);

    if (!parsed) {
      return {
        generatedAt: new Date().toISOString(),
        summary: rawText.slice(0, 420) || 'Ringkasan sentimen pre-market tersedia.',
        globalDrivers: [],
        sectorFocus: [],
        stockCatalysts: {},
        sources: sources.slice(0, 6),
        usedSearchGrounding: sources.length > 0,
      };
    }

    const stockCatalysts: Record<string, string> = {};
    if (parsed.stockCatalysts && typeof parsed.stockCatalysts === 'object') {
      for (const [k, v] of Object.entries(parsed.stockCatalysts as Record<string, unknown>)) {
        if (typeof v === 'string' && v.trim()) {
          stockCatalysts[k.toUpperCase().trim()] = v.trim();
        }
      }
    }

    return {
      generatedAt: new Date().toISOString(),
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : 'Analisis sentimen pre-market berhasil dibuat.',
      globalDrivers: Array.isArray(parsed.globalDrivers)
        ? parsed.globalDrivers.filter((x): x is string => typeof x === 'string').slice(0, 4)
        : [],
      sectorFocus: Array.isArray(parsed.sectorFocus)
        ? parsed.sectorFocus.filter((x): x is string => typeof x === 'string').slice(0, 4)
        : [],
      stockCatalysts,
      sources: sources.slice(0, 6),
      usedSearchGrounding: sources.length > 0,
    };
  } catch (err) {
    console.warn('[GeminiBrief] Gagal membuat ringkasan AI:', err instanceof Error ? err.message : err);
    return null;
  }
}
