const SMALL_WORDS = new Set(["di", "dan"]);

/** Region names come uppercase from the source dataset; display them in title case. */
export function titleCase(name: string) {
  return name
    .toLowerCase()
    .split(" ")
    .map((w, i) => (SMALL_WORDS.has(w) && i > 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ")
    .replace(/\bDki\b/, "DKI")
    .replace(/\bDi\b/, "DI");
}

export function formatDateTime(iso: string | Date) {
  return new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export function formatPercent(n: number) {
  return `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
}

export function formatBytes(n: number) {
  return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}
