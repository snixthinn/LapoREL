export const INTENSITIES = ["LOW", "MEDIUM", "HIGH"] as const;
export type Intensity = (typeof INTENSITIES)[number];

export const INTENSITY_LABEL: Record<Intensity, string> = {
  LOW: "Rendah",
  MEDIUM: "Sedang",
  HIGH: "Tinggi",
};

export const INTENSITY_HINT: Record<Intensity, string> = {
  LOW: "1–2 orang",
  MEDIUM: "3–5 orang",
  HIGH: "Lebih dari 5 orang",
};

// Placeholder category set confirmed with the project owner; edit here only.
export const AREA_CONTEXTS = [
  "Sekolah",
  "Kampus",
  "Tempat Umum",
  "Transportasi Umum",
  "Pusat Perbelanjaan",
  "Permukiman",
  "Lainnya",
] as const;
export type AreaContext = (typeof AREA_CONTEXTS)[number];

export const STATUSES = ["PENDING", "VERIFIED", "REJECTED"] as const;
export type ReportStatus = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<ReportStatus, string> = {
  PENDING: "Menunggu",
  VERIFIED: "Terverifikasi",
  REJECTED: "Ditolak",
};

export const PERIODS = ["7d", "30d", "90d", "365d", "all"] as const;
export type Period = (typeof PERIODS)[number];

export const PERIOD_LABEL: Record<Period, string> = {
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
  "90d": "90 hari terakhir",
  "365d": "12 bulan terakhir",
  all: "Semua waktu",
};

export const EVIDENCE_MAX_BYTES = 5 * 1024 * 1024;
export const EVIDENCE_TYPES = ["image/jpeg", "image/png", "application/pdf"] as const;

export const TRANSPARENCY_NOTE = "Jumlah laporan bukan prevalensi penggunaan.";
