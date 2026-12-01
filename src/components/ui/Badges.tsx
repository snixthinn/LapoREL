import { INTENSITY_LABEL, STATUS_LABEL, type Intensity, type ReportStatus } from "@/lib/constants";
import { IconCheck, IconClock, IconX } from "./Icons";

const STATUS_ICON = { PENDING: IconClock, VERIFIED: IconCheck, REJECTED: IconX } as const;
const LEVELS: Record<Intensity, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };

export function StatusBadge({ status }: { status: ReportStatus }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className={`badge badge-${status}`}>
      <Icon />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Intensity is conveyed by label + a 3-step level glyph + tonal navy fill, never color alone. */
export function IntensityBadge({ intensity }: { intensity: Intensity | null }) {
  if (!intensity) return <span className="muted">—</span>;
  return (
    <span className={`badge badge-${intensity}`}>
      <span className="level" aria-hidden="true">
        {[1, 2, 3].map((n) => <i key={n} className={n <= LEVELS[intensity] ? "on" : undefined} />)}
      </span>
      {INTENSITY_LABEL[intensity]}
    </span>
  );
}
