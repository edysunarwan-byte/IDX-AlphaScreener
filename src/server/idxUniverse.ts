import type { ShariaIndexType } from '../types/screener.ts';

export interface IdxUniverseEntry {
  ticker: string;
  name: string;
  sector: string;
  indexGroup: 'LQ45' | 'IDX80' | 'Komoditas & Energi' | 'High-Beta Mover';
  isSharia: boolean;
  shariaIndex: ShariaIndexType;
  per: number;
  pbv: number;
  roe: number;
  der: number;
  divYield: number;
  marketCapT: number;
  betaFactor: number; // historical intraday elasticity for ARA/gap propensity
}

export const IDX_UNIVERSE_CLEAN: IdxUniverseEntry[] = [
  // Perbankan & Keuangan (Hanya perbankan syariah yang masuk DES/JII)
  { ticker: 'BBCA', name: 'Bank Central Asia Tbk', sector: 'Perbankan', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 21.8, pbv: 4.3, roe: 21.4, der: 0.1, divYield: 3.1, marketCapT: 1120, betaFactor: 0.85 },
  { ticker: 'BBRI', name: 'Bank Rakyat Indonesia Tbk', sector: 'Perbankan', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 10.9, pbv: 2.0, roe: 19.2, der: 0.3, divYield: 6.8, marketCapT: 635, betaFactor: 1.0 },
  { ticker: 'BMRI', name: 'Bank Mandiri (Persero) Tbk', sector: 'Perbankan', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 9.8, pbv: 1.9, roe: 20.5, der: 0.4, divYield: 6.1, marketCapT: 550, betaFactor: 1.05 },
  { ticker: 'BBNI', name: 'Bank Negara Indonesia Tbk', sector: 'Perbankan', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 8.4, pbv: 1.1, roe: 14.3, der: 0.4, divYield: 5.9, marketCapT: 185, betaFactor: 1.1 },
  { ticker: 'BRIS', name: 'Bank Syariah Indonesia Tbk', sector: 'Perbankan Syariah', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 17.5, pbv: 2.8, roe: 16.8, der: 0.2, divYield: 1.0, marketCapT: 132, betaFactor: 1.35 },
  { ticker: 'BBTN', name: 'Bank Tabungan Negara Tbk', sector: 'Perbankan', indexGroup: 'IDX80', isSharia: false, shariaIndex: 'Non-Syariah', per: 6.1, pbv: 0.55, roe: 10.6, der: 0.8, divYield: 3.9, marketCapT: 18, betaFactor: 1.25 },
  { ticker: 'NISP', name: 'Bank OCBC NISP Tbk', sector: 'Perbankan', indexGroup: 'IDX80', isSharia: false, shariaIndex: 'Non-Syariah', per: 6.4, pbv: 0.78, roe: 12.8, der: 0.2, divYield: 5.4, marketCapT: 30, betaFactor: 0.9 },
  { ticker: 'ARTO', name: 'Bank Jago Tbk', sector: 'Bank Digital', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 120.0, pbv: 3.5, roe: 3.1, der: 0.1, divYield: 0.0, marketCapT: 33, betaFactor: 1.65 },
  { ticker: 'BTPS', name: 'Bank BTPN Syariah Tbk', sector: 'Perbankan Syariah', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 8.6, pbv: 0.95, roe: 12.2, der: 0.1, divYield: 5.2, marketCapT: 9.5, betaFactor: 1.3 },

  // Energi, Batu Bara, Minyak & Gas
  { ticker: 'ADRO', name: 'Alamtri Resources Indonesia Tbk', sector: 'Batu Bara & Energi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 5.8, pbv: 0.95, roe: 18.2, der: 0.25, divYield: 9.5, marketCapT: 74, betaFactor: 1.35 },
  { ticker: 'PTBA', name: 'Bukit Asam Tbk', sector: 'Batu Bara & Energi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 6.5, pbv: 1.35, roe: 21.6, der: 0.12, divYield: 11.2, marketCapT: 32, betaFactor: 1.2 },
  { ticker: 'ITMG', name: 'Indo Tambangraya Megah Tbk', sector: 'Batu Bara & Energi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 5.9, pbv: 1.05, roe: 19.4, der: 0.05, divYield: 12.4, marketCapT: 29, betaFactor: 1.15 },
  { ticker: 'UNTR', name: 'United Tractors Tbk', sector: 'Alat Berat & Tambang', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 5.2, pbv: 1.08, roe: 21.2, der: 0.28, divYield: 8.6, marketCapT: 98, betaFactor: 1.1 },
  { ticker: 'PGAS', name: 'Perusahaan Gas Negara Tbk', sector: 'Minyak & Gas', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 7.4, pbv: 0.88, roe: 12.4, der: 0.45, divYield: 7.2, marketCapT: 39, betaFactor: 1.25 },
  { ticker: 'MEDC', name: 'Medco Energi Internasional Tbk', sector: 'Minyak & Gas', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 5.4, pbv: 0.92, roe: 17.5, der: 1.35, divYield: 3.6, marketCapT: 31, betaFactor: 1.55 },
  { ticker: 'ENRG', name: 'Energi Mega Persada Tbk', sector: 'Minyak & Gas', indexGroup: 'Komoditas & Energi', isSharia: true, shariaIndex: 'ISSI', per: 6.8, pbv: 0.72, roe: 11.5, der: 0.65, divYield: 0.0, marketCapT: 8, betaFactor: 1.75 },
  { ticker: 'AKRA', name: 'AKR Corporindo Tbk', sector: 'Distribusi Energi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 10.6, pbv: 2.2, roe: 21.8, der: 0.32, divYield: 5.8, marketCapT: 27, betaFactor: 1.25 },
  { ticker: 'ELSA', name: 'Elnusa Tbk', sector: 'Jasa Migas', indexGroup: 'Komoditas & Energi', isSharia: true, shariaIndex: 'ISSI', per: 5.9, pbv: 0.74, roe: 13.4, der: 0.38, divYield: 5.5, marketCapT: 3.5, betaFactor: 1.55 },
  { ticker: 'RAJA', name: 'Rukun Raharja Tbk', sector: 'Infrastruktur Migas', indexGroup: 'High-Beta Mover', isSharia: true, shariaIndex: 'ISSI', per: 16.4, pbv: 3.6, roe: 22.1, der: 0.55, divYield: 1.8, marketCapT: 11, betaFactor: 1.85 },
  { ticker: 'BUMI', name: 'Bumi Resources Tbk', sector: 'Batu Bara & Mineral', indexGroup: 'Komoditas & Energi', isSharia: false, shariaIndex: 'Non-Syariah', per: 14.5, pbv: 1.15, roe: 8.6, der: 0.22, divYield: 0.0, marketCapT: 46, betaFactor: 1.85 },
  { ticker: 'HRUM', name: 'Harum Energy Tbk', sector: 'Nikel & Batu Bara', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 9.2, pbv: 1.1, roe: 12.2, der: 0.18, divYield: 2.4, marketCapT: 17, betaFactor: 1.5 },
  { ticker: 'INDY', name: 'Indika Energy Tbk', sector: 'Batu Bara & Energi', indexGroup: 'IDX80', isSharia: false, shariaIndex: 'Non-Syariah', per: 6.4, pbv: 0.52, roe: 8.5, der: 0.85, divYield: 3.5, marketCapT: 8.5, betaFactor: 1.45 },

  // Logam, Tambang Mineral, Emas & Nikel
  { ticker: 'ANTM', name: 'Aneka Tambang Tbk', sector: 'Emas & Nikel', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 11.2, pbv: 1.25, roe: 12.6, der: 0.16, divYield: 4.9, marketCapT: 39, betaFactor: 1.5 },
  { ticker: 'INCO', name: 'Vale Indonesia Tbk', sector: 'Nikel', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 14.8, pbv: 1.02, roe: 7.4, der: 0.06, divYield: 1.8, marketCapT: 38, betaFactor: 1.45 },
  { ticker: 'MDKA', name: 'Merdeka Copper Gold Tbk', sector: 'Emas & Tembaga', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII70', per: 38.0, pbv: 2.8, roe: 7.5, der: 0.92, divYield: 0.0, marketCapT: 54, betaFactor: 1.65 },
  { ticker: 'AMMN', name: 'Amman Mineral Internasional Tbk', sector: 'Tembaga & Emas', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 34.0, pbv: 6.2, roe: 18.8, der: 0.88, divYield: 0.0, marketCapT: 590, betaFactor: 1.55 },
  { ticker: 'MBMA', name: 'Merdeka Battery Materials Tbk', sector: 'Material Baterai', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII70', per: 32.0, pbv: 2.1, roe: 6.8, der: 0.48, divYield: 0.0, marketCapT: 52, betaFactor: 1.7 },
  { ticker: 'NCKL', name: 'Trimegah Bangun Persada Tbk', sector: 'Nikel', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 9.1, pbv: 1.75, roe: 20.4, der: 0.42, divYield: 3.1, marketCapT: 54, betaFactor: 1.45 },
  { ticker: 'PSAB', name: 'J Resources Asia Pasifik Tbk', sector: 'Emas', indexGroup: 'High-Beta Mover', isSharia: true, shariaIndex: 'ISSI', per: 18.5, pbv: 1.45, roe: 8.2, der: 0.78, divYield: 0.0, marketCapT: 7.8, betaFactor: 1.9 },
  { ticker: 'TINS', name: 'Timah Tbk', sector: 'Timah & Mineral', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 9.8, pbv: 1.18, roe: 12.8, der: 0.52, divYield: 2.5, marketCapT: 8.4, betaFactor: 1.65 },

  // Petrokimia, Infrastruktur & Konglomerasi Mover
  { ticker: 'BRPT', name: 'Barito Pacific Tbk', sector: 'Petrokimia & Energi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 48.0, pbv: 2.9, roe: 6.4, der: 1.15, divYield: 0.2, marketCapT: 88, betaFactor: 1.75 },
  { ticker: 'TPIA', name: 'Chandra Asri Pacific Tbk', sector: 'Petrokimia', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 95.0, pbv: 11.5, roe: 4.5, der: 0.65, divYield: 0.1, marketCapT: 620, betaFactor: 1.6 },
  { ticker: 'BREN', name: 'Barito Renewables Energy Tbk', sector: 'Energi Terbarukan', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 180.0, pbv: 42.0, roe: 22.0, der: 2.4, divYield: 0.1, marketCapT: 880, betaFactor: 1.85 },
  { ticker: 'CUAN', name: 'Petrindo Jaya Kreasi Tbk', sector: 'Tambang & Energi', indexGroup: 'High-Beta Mover', isSharia: true, shariaIndex: 'ISSI', per: 65.0, pbv: 14.0, roe: 23.0, der: 1.2, divYield: 0.2, marketCapT: 98, betaFactor: 1.9 },
  { ticker: 'PTRO', name: 'Petrosea Tbk', sector: 'Kontraktor Tambang', indexGroup: 'High-Beta Mover', isSharia: true, shariaIndex: 'ISSI', per: 38.0, pbv: 7.4, roe: 19.5, der: 1.1, divYield: 0.5, marketCapT: 36, betaFactor: 1.9 },
  { ticker: 'PANI', name: 'Pantai Indah Kapuk Dua Tbk', sector: 'Properti', indexGroup: 'High-Beta Mover', isSharia: true, shariaIndex: 'JII', per: 98.0, pbv: 6.8, roe: 7.5, der: 0.18, divYield: 0.0, marketCapT: 195, betaFactor: 1.75 },
  { ticker: 'ESSA', name: 'ESSA Industries Indonesia Tbk', sector: 'Kimia & Amonia', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII70', per: 16.5, pbv: 2.1, roe: 13.8, der: 0.35, divYield: 1.2, marketCapT: 15, betaFactor: 1.6 },
  { ticker: 'INKP', name: 'Indah Kiat Pulp & Paper Tbk', sector: 'Kertas & Pulp', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 6.2, pbv: 0.48, roe: 8.4, der: 0.58, divYield: 1.1, marketCapT: 42, betaFactor: 1.3 },
  { ticker: 'SMGR', name: 'Semen Indonesia Tbk', sector: 'Material Konstruksi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 12.8, pbv: 0.55, roe: 4.6, der: 0.32, divYield: 3.4, marketCapT: 24, betaFactor: 1.25 },
  { ticker: 'JSMR', name: 'Jasa Marga (Persero) Tbk', sector: 'Jalan Tol', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 8.9, pbv: 0.98, roe: 11.4, der: 1.45, divYield: 1.9, marketCapT: 34, betaFactor: 1.15 },

  // Telekomunikasi, Menara & Teknologi
  { ticker: 'TLKM', name: 'Telkom Indonesia Tbk', sector: 'Telekomunikasi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 11.4, pbv: 2.0, roe: 18.2, der: 0.44, divYield: 6.2, marketCapT: 275, betaFactor: 0.95 },
  { ticker: 'ISAT', name: 'Indosat Ooredoo Hutchison Tbk', sector: 'Telekomunikasi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 14.2, pbv: 2.3, roe: 16.5, der: 0.95, divYield: 3.4, marketCapT: 78, betaFactor: 1.25 },
  { ticker: 'EXCL', name: 'XL Axiata Tbk', sector: 'Telekomunikasi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 16.8, pbv: 1.15, roe: 7.2, der: 0.88, divYield: 2.2, marketCapT: 30, betaFactor: 1.25 },
  { ticker: 'TOWR', name: 'Sarana Menara Nusantara Tbk', sector: 'Menara Telko', indexGroup: 'LQ45', isSharia: false, shariaIndex: 'Non-Syariah', per: 10.2, pbv: 1.95, roe: 20.1, der: 1.95, divYield: 3.6, marketCapT: 36, betaFactor: 1.15 },
  { ticker: 'MTEL', name: 'Dayamitra Telekomunikasi Tbk', sector: 'Menara Telko', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 24.5, pbv: 1.55, roe: 6.5, der: 0.54, divYield: 2.9, marketCapT: 53, betaFactor: 1.1 },
  { ticker: 'GOTO', name: 'GoTo Gojek Tokopedia Tbk', sector: 'Teknologi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'ISSI', per: 0.0, pbv: 2.1, roe: -4.2, der: 0.08, divYield: 0.0, marketCapT: 82, betaFactor: 1.75 },
  { ticker: 'WIFI', name: 'Solusi Sinergi Digital Tbk', sector: 'Infrastruktur Digital', indexGroup: 'High-Beta Mover', isSharia: true, shariaIndex: 'ISSI', per: 19.2, pbv: 3.8, roe: 20.4, der: 0.72, divYield: 0.0, marketCapT: 5.5, betaFactor: 1.9 },

  // Konsumer, Ritel, Otomotif & Kesehatan
  { ticker: 'ASII', name: 'Astra International Tbk', sector: 'Otomotif & Konglomerasi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 6.3, pbv: 0.96, roe: 16.2, der: 0.38, divYield: 8.5, marketCapT: 202, betaFactor: 1.05 },
  { ticker: 'ICBP', name: 'Indofood CBP Sukses Makmur Tbk', sector: 'Konsumer', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 14.2, pbv: 2.65, roe: 19.6, der: 0.68, divYield: 2.4, marketCapT: 132, betaFactor: 0.9 },
  { ticker: 'INDF', name: 'Indofood Sukses Makmur Tbk', sector: 'Konsumer', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 6.9, pbv: 0.95, roe: 14.5, der: 0.62, divYield: 4.1, marketCapT: 66, betaFactor: 0.95 },
  { ticker: 'MYOR', name: 'Mayora Indah Tbk', sector: 'Konsumer', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 16.8, pbv: 3.3, roe: 20.6, der: 0.35, divYield: 2.3, marketCapT: 56, betaFactor: 1.05 },
  { ticker: 'AMRT', name: 'Sumber Alfaria Trijaya Tbk', sector: 'Ritel', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 28.5, pbv: 7.4, roe: 26.8, der: 0.25, divYield: 1.2, marketCapT: 118, betaFactor: 1.15 },
  { ticker: 'ACES', name: 'Aspirasi Hidup Indonesia Tbk', sector: 'Ritel', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII70', per: 15.6, pbv: 2.15, roe: 14.2, der: 0.08, divYield: 4.3, marketCapT: 14, betaFactor: 1.3 },
  { ticker: 'MAPI', name: 'Mitra Adiperkasa Tbk', sector: 'Ritel', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII70', per: 12.1, pbv: 2.1, roe: 18.4, der: 0.42, divYield: 0.6, marketCapT: 24, betaFactor: 1.35 },
  { ticker: 'KLBF', name: 'Kalbe Farma Tbk', sector: 'Kesehatan & Farmasi', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 20.4, pbv: 2.9, roe: 14.8, der: 0.06, divYield: 2.4, marketCapT: 68, betaFactor: 1.05 },
  { ticker: 'MIKA', name: 'Mitra Keluarga Karyasehat Tbk', sector: 'Rumah Sakit', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII', per: 31.2, pbv: 5.8, roe: 19.4, der: 0.02, divYield: 1.4, marketCapT: 38, betaFactor: 1.1 },
  { ticker: 'HEAL', name: 'Medikaloka Hermina Tbk', sector: 'Rumah Sakit', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 34.5, pbv: 4.6, roe: 14.2, der: 0.45, divYield: 0.6, marketCapT: 22, betaFactor: 1.2 },

  // Properti & Kawasan Industri
  { ticker: 'CTRA', name: 'Ciputra Development Tbk', sector: 'Properti', indexGroup: 'LQ45', isSharia: true, shariaIndex: 'JII', per: 9.8, pbv: 0.96, roe: 10.2, der: 0.42, divYield: 1.8, marketCapT: 21, betaFactor: 1.35 },
  { ticker: 'BSDE', name: 'Bumi Serpong Damai Tbk', sector: 'Properti', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 7.4, pbv: 0.56, roe: 8.1, der: 0.28, divYield: 0.0, marketCapT: 22, betaFactor: 1.3 },
  { ticker: 'PWON', name: 'Pakuwon Jati Tbk', sector: 'Properti', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 9.5, pbv: 0.98, roe: 10.8, der: 0.26, divYield: 2.1, marketCapT: 21, betaFactor: 1.2 },
  { ticker: 'SMRA', name: 'Summarecon Agung Tbk', sector: 'Properti', indexGroup: 'IDX80', isSharia: true, shariaIndex: 'JII70', per: 8.2, pbv: 0.78, roe: 9.8, der: 0.58, divYield: 1.7, marketCapT: 9.5, betaFactor: 1.4 },
];
