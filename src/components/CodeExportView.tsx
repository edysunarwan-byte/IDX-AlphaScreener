import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FolderArchive,
  Search,
  Smartphone,
  Terminal,
} from 'lucide-react';
import { apiUrl } from '../lib/api';

type CodeFileCategory = 'config' | 'frontend' | 'backend' | 'android' | 'public';
type CategoryFilter = 'all' | CodeFileCategory;

interface ExportableFile {
  path: string;
  size: number;
  category: CodeFileCategory;
  isBinary: boolean;
}

interface LoadedFileContent {
  path: string;
  size: number;
  category: CodeFileCategory;
  isBinary: boolean;
  truncated: boolean;
  content: string | null;
}

interface CodeExportViewProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to textarea selection inside sandboxed iframes
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

const LOCAL_BUILD_CMD = 'npm install && npm run android:apk';
const GITHUB_PUSH_CMD =
  'git init && git add . && git commit -m "IDX AlphaScreener APK" && git branch -M main';

const CATEGORY_LABELS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'config', label: 'Utama' },
  { id: 'backend', label: 'Backend' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'android', label: 'Android & APK' },
  { id: 'public', label: 'Ikon' },
];

export function CodeExportView({ onNotify }: CodeExportViewProps) {
  const [files, setFiles] = useState<ExportableFile[]>([]);
  const [totalBytes, setTotalBytes] = useState<number>(0);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(true);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [loadedFile, setLoadedFile] = useState<LoadedFileContent | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState<boolean>(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingScope, setDownloadingScope] = useState<'all' | 'android' | 'file' | null>(null);

  const markCopied = useCallback((id: string) => {
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoadingFiles(true);
    fetch(apiUrl('/api/code/files'))
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar file kode');
        return data as { files: ExportableFile[]; totalBytes: number };
      })
      .then((data) => {
        if (!active) return;
        setFiles(data.files);
        setTotalBytes(data.totalBytes);
        const preferred =
          data.files.find((f) => f.path === 'server.ts') ||
          data.files.find((f) => f.path === 'src/server/idxScreener.ts') ||
          data.files[0];
        if (preferred) {
          setSelectedPath(preferred.path);
        }
      })
      .catch((err) => {
        if (!active) return;
        onNotify('error', err instanceof Error ? err.message : 'Gagal memuat daftar file');
      })
      .finally(() => {
        if (active) setIsLoadingFiles(false);
      });

    return () => {
      active = false;
    };
  }, [onNotify]);

  useEffect(() => {
    if (!selectedPath) return;
    let active = true;
    setIsLoadingContent(true);
    fetch(apiUrl(`/api/code/file?path=${encodeURIComponent(selectedPath)}`))
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal membaca isi file');
        return data as LoadedFileContent;
      })
      .then((data) => {
        if (!active) return;
        setLoadedFile(data);
      })
      .catch((err) => {
        if (!active) return;
        onNotify('error', err instanceof Error ? err.message : 'Gagal membuka file');
      })
      .finally(() => {
        if (active) setIsLoadingContent(false);
      });

    return () => {
      active = false;
    };
  }, [selectedPath, onNotify]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (q && !f.path.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [files, categoryFilter, searchQuery]);

  const handleDownloadZip = async (scope: 'all' | 'android') => {
    setDownloadingScope(scope);
    try {
      const res = await fetch(apiUrl(`/api/code/download?scope=${scope}`));
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mengunduh arsip kode sumber');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        scope === 'android'
          ? 'idx-alphascreener-android-project.zip'
          : 'idx-alphascreener-source-code.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify(
        'success',
        scope === 'android'
          ? 'Arsip project Android & Capacitor (.zip) berhasil diunduh.'
          : 'Seluruh kode sumber project (.zip) berhasil diunduh.'
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal mengunduh ZIP');
    } finally {
      setDownloadingScope(null);
    }
  };

  const handleDownloadSingleFile = async (filePath: string) => {
    setDownloadingScope('file');
    try {
      const res = await fetch(apiUrl(`/api/code/raw?path=${encodeURIComponent(filePath)}`));
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal mengunduh file');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filePath.split('/').pop() || 'source.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify('success', `File ${filePath} berhasil diunduh.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal mengunduh file');
    } finally {
      setDownloadingScope(null);
    }
  };

  const handleCopy = async (id: string, text: string, label: string) => {
    const ok = await copyTextSafe(text);
    if (ok) {
      markCopied(id);
      onNotify('success', `${label} berhasil disalin ke clipboard.`);
    } else {
      onNotify('error', 'Browser membatasi akses clipboard otomatis. Silakan blok teks kode dan salin manual.');
    }
  };

  const codeLines = useMemo(() => {
    if (!loadedFile?.content) return [];
    return loadedFile.content.split('\n');
  }, [loadedFile?.content]);

  return (
    <div className="space-y-6">
      {/* Header & Main Archive Download Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
            <span>Ekspor Kode Sumber &amp; Build Android APK</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{files.length} file siap unduh</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatBytes(totalBytes)}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Unduh &amp; Salin Kode Aplikasi
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Unduh seluruh kode sumber (.zip) atau salin file secara langsung. File kredensial (.env &amp; token Telegram tersimpan) otomatis dikecualikan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleDownloadZip('android')}
            disabled={downloadingScope !== null}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-teal-700" />
            <span>
              {downloadingScope === 'android' ? 'Menyiapkan ZIP...' : 'Unduh Project Android (.zip)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadZip('all')}
            disabled={downloadingScope !== null}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderArchive className="w-4 h-4" />
            <span>
              {downloadingScope === 'all' ? 'Mengemas ZIP...' : 'Unduh Semua Kode (.zip)'}
            </span>
          </button>
        </div>
      </div>

      {/* Quick Build Commands Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Terminal className="w-4 h-4 text-teal-700 shrink-0" />
              <span>Compile APK di Komputer (Android Studio / Java 21)</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('cmd-local', LOCAL_BUILD_CMD, 'Perintah build lokal')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'cmd-local' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
          <pre className="px-3 py-2 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto">
            {LOCAL_BUILD_CMD}
          </pre>
          <p className="text-xs text-slate-500">
            Ekstrak arsip ZIP, lalu jalankan perintah di atas. File APK hasil build ada di{' '}
            <span className="font-mono text-slate-700">android/app/build/outputs/apk/debug/app-debug.apk</span>.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Terminal className="w-4 h-4 text-teal-700 shrink-0" />
              <span>Build APK Otomatis via GitHub Actions</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('cmd-gh', GITHUB_PUSH_CMD, 'Perintah git')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'cmd-gh' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
          <pre className="px-3 py-2 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto">
            {GITHUB_PUSH_CMD}
          </pre>
          <p className="text-xs text-slate-500">
            Push ke repository GitHub Anda, lalu buka tab Actions untuk mengunduh artifact{' '}
            <span className="font-mono text-slate-700">IDX-AlphaScreener-debug-apk</span> tanpa instal Android Studio.
          </p>
        </div>
      </div>

      {/* Interactive File Explorer + Code Viewer */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: File List & Filter */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari file (mis. idxScreener, build.gradle)"
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {CATEGORY_LABELS.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[320px] lg:max-h-[600px] overflow-y-auto">
            {isLoadingFiles ? (
              <div className="p-6 text-xs text-slate-500 text-center">Memuat daftar file...</div>
            ) : filteredFiles.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 text-center">
                Tidak ada file yang cocok dengan pencarian Anda.
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = selectedPath === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-teal-50 text-teal-950'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <FileCode2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-teal-700' : 'text-slate-400'
                        }`}
                      />
                      <span
                        className={`text-xs font-mono truncate ${
                          isSelected ? 'font-semibold text-teal-950' : ''
                        }`}
                      >
                        {file.path}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {formatBytes(file.size)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Code Preview & Copy/Download Controls */}
        <div className="lg:col-span-8 flex flex-col min-w-0">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-mono font-bold text-slate-900 truncate">
                {selectedPath || 'Pilih file dari daftar'}
              </div>
              {loadedFile && (
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  {formatBytes(loadedFile.size)} · {loadedFile.isBinary ? 'File Biner' : `${codeLines.length} baris`}
                </div>
              )}
            </div>

            {selectedPath && (
              <div className="flex items-center gap-2 shrink-0">
                {loadedFile && !loadedFile.isBinary && loadedFile.content !== null && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(`file:${selectedPath}`, loadedFile.content ?? '', `Kode ${selectedPath}`)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedId === `file:${selectedPath}` ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Kode</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDownloadSingleFile(selectedPath)}
                  disabled={downloadingScope === 'file'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-teal-700" />
                  <span>Unduh File</span>
                </button>
              </div>
            )}
          </div>

          {isLoadingContent ? (
            <div className="p-8 text-xs text-slate-500 text-center">Membaca kode sumber...</div>
          ) : !loadedFile ? (
            <div className="p-8 text-xs text-slate-500 text-center">
              Pilih salah satu file di sebelah kiri untuk melihat, menyalin, atau mengunduh kodenya.
            </div>
          ) : loadedFile.isBinary ? (
            <div className="p-8 text-center space-y-3">
              <div className="text-sm font-semibold text-slate-900">
                File Biner ({loadedFile.path})
              </div>
              <p className="text-xs text-slate-500">
                File gambar atau arsip biner tidak dapat ditampilkan sebagai teks, tetapi tetap ikut tersimpan saat Anda mengunduh ZIP atau klik Unduh File.
              </p>
              <button
                type="button"
                onClick={() => handleDownloadSingleFile(loadedFile.path)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh File Ini ({formatBytes(loadedFile.size)})</span>
              </button>
            </div>
          ) : (
            <div className="bg-slate-900 text-slate-100 overflow-auto max-h-[600px] font-mono text-xs leading-relaxed">
              {loadedFile.truncated && (
                <div className="px-4 py-2 bg-amber-950/60 text-amber-200 border-b border-amber-800/60 text-[11px]">
                  Pratinjau dipotong pada 512 KB pertama. Gunakan tombol Unduh File untuk isi lengkap.
                </div>
              )}
              <table className="w-full border-collapse">
                <tbody>
                  {codeLines.map((line, i) => (
                    <tr key={i} className="hover:bg-slate-800/60">
                      <td className="select-none px-3 py-0.5 text-right text-slate-500 tabular-nums border-r border-slate-800 w-12 align-top">
                        {i + 1}
                      </td>
                      <td className="px-4 py-0.5 whitespace-pre text-slate-100">{line || ' '}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
