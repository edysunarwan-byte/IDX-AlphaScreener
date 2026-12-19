export function MethodologyView() {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <div className="text-xs text-slate-500">Panduan Screening Kuantitatif BEI</div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
          Cara Screening Saham IDX Berbasis Fundamental &amp; Teknikal
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Kerangka kerja yang digunakan oleh IDX AlphaScreener menggabungkan penyaringan kualitas
          fundamental dan likuiditas terlebih dahulu, lalu memetakan struktur harga &amp; volume
          harian ke dalam tiga skenario perdagangan pagi sebelum sesi Bursa Efek Indonesia dibuka
          pukul 09:00 WIB.
        </p>
      </div>

      {/* Section 1: Fundamental Screening */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          01. Lapis Pertama: Screening Fundamental &amp; Likuiditas
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Di pasar Indonesia, saham berkapitalisasi sangat kecil atau tidak likuid rentan terhadap
          jebakan bid kosong dan Papan Pemantauan Khusus (FCA). Karena itu, screening selalu
          dimulai dengan menyaring kualitas bisnis dan nilai transaksi harian:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-sm font-semibold text-slate-900">Profitabilitas (ROE &ge; 12%)</div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Mengukur efisiensi perusahaan menghasilkan laba bersih dari ekuitas. Saham dengan ROE
              konsisten di atas 12–15% cenderung lebih cepat pulih saat pasar terkoreksi.
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-sm font-semibold text-slate-900">Valuasi Wajar (PER &amp; PBV)</div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Membandingkan harga terhadap laba (PER &le; 15x untuk nilai) dan ekuitas (PBV
              terukur terhadap historis sektornya) agar tidak membeli di puncak valuasi.
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-sm font-semibold text-slate-900">Struktur Utang (DER &le; 1,0x)</div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Rasio utang berbunga terhadap ekuitas yang terkendali menjaga margin tetap aman saat
              suku bunga tinggi atau nilai tukar rupiah berfluktuasi.
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="text-sm font-semibold text-slate-900">Likuiditas ADTV &amp; Dividen</div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Nilai transaksi harian rata-rata (ADTV 20 hari) memastikan posisi mudah masuk dan
              keluar, sementara dividen yield menjadi bantalan harga saat koreksi.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: 3 Technical Strategies */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-lg font-bold text-slate-900">
          02. Lapis Kedua: 3 Kriteria Screening Teknikal Pagi
        </h2>

        <div className="divide-y divide-slate-200">
          <div className="pb-5">
            <h3 className="text-sm font-bold text-teal-800">
              A. Saham Berpotensi Gap Up Pembukaan (09:00 WIB)
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Gap up terjadi ketika minat beli di akhir sesi kemarin berlanjut hingga sesi
              pre-opening (08:45–08:55 WIB). Kriteria utamanya adalah{' '}
              <strong>Close Position in Range &ge; 70%</strong> (harga ditutup sangat dekat titik
              tertinggi harian, menandakan tekanan beli belum habis saat penutupan), didukung{' '}
              <strong>Volume Ratio &ge; 1,25x</strong> rata-rata 20 hari, dan posisi harga di atas
              EMA10 &amp; EMA20.
            </p>
          </div>

          <div className="py-5">
            <h3 className="text-sm font-bold text-amber-800">
              B. Saham Berpotensi ARA (Auto Rejection Atas) Hari Ini
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Kandidat ARA membutuhkan kombinasi <strong>ledakan volume tidak wajar</strong> (Volume
              Ratio &ge; 1,5x–2,0x), posisi harga sangat dekat atau baru menembus{' '}
              <strong>Breakout High 20 Hari</strong> (minim resistensi atas), serta ekspansi rentang
              harian (ATR tinggi) pada emiten ber-beta tinggi. Batas ARA resmi BEI dihitung
              otomatis sesuai fraksi harga: <strong>+35%</strong> (Rp 50–200),{' '}
              <strong>+25%</strong> (Rp 201–5.000), dan <strong>+20%</strong> (&gt;Rp 5.000).
            </p>
          </div>

          <div className="pt-5">
            <h3 className="text-sm font-bold text-emerald-800">
              C. Saham Berpotensi Rebound Kuat Setelah Koreksi
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Untuk menghindari menangkap pisau jatuh, kandidat rebound harus memenuhi dua syarat:
              (1) sedang mengalami koreksi sehat <strong>-5% s.d. -25%</strong> dari puncak 20/60
              hari hingga masuk area jenuh jual (<strong>RSI 14 &le; 42</strong>, menyentuh{' '}
              <strong>Lower Bollinger Band</strong> atau <strong>support dinamis EMA50</strong>{' '}
              dengan sinyal ekor bawah/pantulan awal), dan (2) memiliki{' '}
              <strong>skor fundamental solid</strong> sehingga penurunan lebih dipicu rotasi
              jangka pendek bukan memburuknya kinerja bisnis.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Morning Routine */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          03. Rutinitas Eksekusi Pre-Market (08:15 – 09:00 WIB)
        </h2>
        <ol className="space-y-2 text-sm text-slate-600 list-decimal pl-5 leading-relaxed">
          <li>
            <strong>08:15 WIB (Laporan Telegram Otomatis):</strong> Terima 15 emiten teratas (5
            Gap Up, 5 ARA, 5 Rebound) beserta ringkasan katalis komoditas/IHSG sebelum meja bursa
            ramai.
          </li>
          <li>
            <strong>08:45 – 08:55 WIB (Sesi Pre-Opening BEI):</strong> Cek antrean IEOP (Indicative
            Equilibrium Price) pada broker untuk memvalidasi apakah kandidat Gap Up/ARA benar
            membentuk antrean bid tebal.
          </li>
          <li>
            <strong>09:00 WIB (Pembukaan Pasar):</strong> Masuk pada area rekomendasi beli yang
            sudah dibulatkan ke fraksi harga resmi BEI. Hindari mengejar harga jika gap pembukaan
            sudah melampaui batas wajar (&gt;+3,5% tanpa dukungan bid).
          </li>
          <li>
            <strong>Aturan Keluar (Take Profit &amp; Stop Loss):</strong> Gunakan{' '}
            <strong>TP1 &amp; TP2</strong> berbasis ATR(14), resistensi 20 hari, EMA20/BB Tengah
            (untuk rebound), atau target ARA BEI untuk ambil untung bertahap, serta pasang{' '}
            <strong>Stop Loss</strong> disiplin di bawah Low D-1 atau area support terdekat.
          </li>
        </ol>
      </section>
    </div>
  );
}
