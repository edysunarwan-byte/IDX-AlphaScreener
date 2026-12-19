import { useState } from 'react';
import { Code2, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onOpenCodeExport?: () => void;
}

export function PWAInstallButton({ onOpenCodeExport }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4 text-teal-700" />
        <span>Pasang di Android</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-4 h-4 text-teal-700" />
        <span>{isIOS ? 'Pasang di iOS' : 'Aplikasi Android'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-base font-bold text-slate-900">
                {isIOS ? 'Pasang di iPhone / iPad' : 'Pasang di Android / Compile APK'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan"
                className="p-1 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-slate-600 space-y-2 list-decimal pl-5">
                <li>Ketuk ikon <strong>Bagikan (Share)</strong> pada bilah Safari.</li>
                <li>Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</li>
              </ol>
            ) : (
              <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
                <div>
                  <div className="font-semibold text-slate-900">
                    1. Pasang Langsung di HP Android (Instan)
                  </div>
                  <p className="text-xs mt-1">
                    Buka aplikasi ini di Chrome Android, ketuk menu titik tiga (⋮), lalu pilih{' '}
                    <strong>Tambahkan ke Layar Utama / Install App</strong> untuk memasang ikon
                    standalone dengan cache offline.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <div className="font-semibold text-slate-900">
                    2. Build File .APK via Project Android (Capacitor)
                  </div>
                  <p className="text-xs mt-1">
                    Project Gradle Android siap-build tersedia di folder{' '}
                    <code className="font-mono bg-slate-100 px-1 rounded">android/</code> dan
                    workflow otomatis GitHub Actions{' '}
                    <code className="font-mono bg-slate-100 px-1 rounded">
                      .github/workflows/android-apk.yml
                    </code>
                    . Jalankan <code className="font-mono bg-slate-100 px-1 rounded">npm run android:apk</code>{' '}
                    di komputer dengan Android SDK / JDK untuk menghasilkan file{' '}
                    <code className="font-mono bg-slate-100 px-1 rounded">app-debug.apk</code>.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {onOpenCodeExport && (
                <button
                  type="button"
                  onClick={() => {
                    setShowGuide(false);
                    onOpenCodeExport();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Code2 className="w-4 h-4 text-teal-700" />
                  <span>Unduh / Salin Kode</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex-1 py-2 px-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
