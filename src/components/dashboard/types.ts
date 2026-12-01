export type ProvinceStat = {
  id: string;
  name: string;
  count: number;
  dominantIntensity: "LOW" | "MEDIUM" | "HIGH" | null;
};

export type DashboardData = {
  period: string;
  overview: { verified: number; activeProvinces: number; monitoredAreas: number; highIntensity: number };
  intensityBreakdown?: { LOW: number; MEDIUM: number; HIGH: number };
  topContexts?: { context: string; count: number }[];
  provinces: ProvinceStat[];
  topProvinces: ProvinceStat[];
  topRegions: {
    rank: number;
    id: string;
    name: string;
    provinceName: string;
    count: number;
    percentage: number;
    dominantIntensity: "LOW" | "MEDIUM" | "HIGH" | null;
  }[];
};

export type ProvinceDetail = {
  province: { id: string; name: string };
  total: number;
  intensity: { LOW: number; MEDIUM: number; HIGH: number };
  regencies: { id: string; name: string; count: number; dominantIntensity: "LOW" | "MEDIUM" | "HIGH" | null }[];
  contexts: { context: string; count: number }[];
};

export const MAP_COLORS = [
  "#E5E7EB", // 0: Tidak ada laporan (Neutral Gray)
  "#BFDBFE", // 1–3: Rendah (Light Blue)
  "#60A5FA", // 4–5: Sedang (Blue)
  "#F59E0B", // 6–7: Tinggi (Amber)
  "#B91C1C", // 8–18+: Tertinggi (Danger Red)
] as const;

export type MapBin = {
  color: string;
  category: string;
  label: string;
  min: number;
  max: number;
};

/** Builds verified-count classification bins preserving exact thresholds and danger-red peak. */
export function buildMapBins(max: number): MapBin[] {
  const bins: MapBin[] = [
    { color: MAP_COLORS[0], category: "Tidak ada laporan", label: "0", min: 0, max: 0 },
  ];
  if (max <= 0) return bins;
  const upperTop = Math.max(9, max);
  return [
    ...bins,
    { color: MAP_COLORS[1], category: "Rendah", label: "1–3", min: 1, max: 3 },
    { color: MAP_COLORS[2], category: "Sedang", label: "4–5", min: 4, max: 5 },
    { color: MAP_COLORS[3], category: "Tinggi", label: "6–7", min: 6, max: 7 },
    {
      color: MAP_COLORS[4],
      category: "Tertinggi",
      label: upperTop === 9 ? "8–9" : `8–${upperTop}`,
      min: 8,
      max: upperTop,
    },
  ];
}

export function binFor(count: number, bins: MapBin[]): MapBin {
  return bins.find((b) => count >= b.min && count <= b.max) ?? bins[0];
}

export function colorFor(count: number, bins: MapBin[]) {
  return binFor(count, bins).color;
}
