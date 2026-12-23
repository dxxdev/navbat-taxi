import { strings } from "@/l10n/strings";

// O'zbekiston: UTC+5, yozgi vaqtga o'tish yo'q. Vaqt bazada UTC, ko'rsatishda +5 soat.
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** UTC ISO -> "Bugun, 09:40" | "Kecha, 18:05" | "03.12, 07:30" (Asia/Tashkent) */
export function formatUpdatedAt(iso: string, now: Date = new Date()): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";

  const shifted = new Date(t + TASHKENT_OFFSET_MS);
  const clock = `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;

  const diffDays =
    Math.floor((now.getTime() + TASHKENT_OFFSET_MS) / DAY_MS) -
    Math.floor((t + TASHKENT_OFFSET_MS) / DAY_MS);

  if (diffDays === 0) return `${strings.queue.today}, ${clock}`;
  if (diffDays === 1) return `${strings.queue.yesterday}, ${clock}`;
  return `${pad(shifted.getUTCDate())}.${pad(shifted.getUTCMonth() + 1)}, ${clock}`;
}

/** UTC ISO -> "10:12" (Asia/Tashkent) */
export function formatClock(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const d = new Date(t + TASHKENT_OFFSET_MS);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}