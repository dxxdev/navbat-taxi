import { strings } from "@/l10n/strings";

// Faqat sinov uchun kutish variantlari (production'da yashiriladi)
export const TEST_WAITS = [1, 5];

// Navbat o'rniga qarab eng ko'p kutish vaqti (daqiqa).
// DIQQAT: bu qoida faqat mijozda (UI). Server faqat settings'dagi
// `booking.wait_options_min` ro'yxatini tekshiradi.
const CAPS: readonly { upToPosition: number; capMin: number }[] = [
  { upToPosition: 1, capMin: 15 },
  { upToPosition: 2, capMin: 60 },
];

export function waitCap(position: number): number {
  const rule = CAPS.find((r) => position <= r.upToPosition);
  return rule ? rule.capMin : Infinity;
}

export function isWaitAllowed(minutes: number, position: number): boolean {
  return minutes <= waitCap(position);
}

// Shu vaqt birinchi marta qaysi o'rindan boshlab mavjud bo'ladi
function unlockPosition(minutes: number): number {
  let p = 1;
  while (waitCap(p) < minutes) p++;
  return p;
}

/** "1-o‘rin: faqat 15 daqiqa. 90 daqiqa 3-o‘rindan boshlab mavjud." ko'rinishidagi izoh */
export function waitHint(position: number, options: readonly number[]): string | null {
  const sorted = [...options].sort((a, b) => a - b);
  const allowed = sorted.filter((m) => isWaitAllowed(m, position));
  if (allowed.length === 0 || allowed.length === sorted.length) return null;

  const f = strings.flow;
  const maxAllowed = allowed[allowed.length - 1];
  const longest = sorted[sorted.length - 1];
  const head = allowed.length === 1 ? f.waitOnly(position, maxAllowed) : f.waitUpTo(position, maxAllowed);
  return `${head} ${f.waitUnlock(longest, unlockPosition(longest))}`;
}