// Login'dan keyin qaytish yo'li. Xotirada saqlanadi (sahifa qayta yuklansa, URL'dagi
// ?redirectTo= login ekranida qayta o'rnatiladi).

// Faqat yo'lovchi bo'limi ichidagi yo'llarga ruxsat (open redirect'ga qarshi)
export function sanitizeRedirect(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  if (raw.includes("://") || raw.includes("\\") || raw.startsWith("//")) return null;
  if (raw === "/passenger" || raw.startsWith("/passenger/")) return raw;
  return null;
}

let pending: string | null = null;

export function setPendingRedirect(raw: unknown) {
  pending = sanitizeRedirect(raw);
}

export function getPendingRedirect(): string | null {
  return pending;
}

export function clearPendingRedirect() {
  pending = null;
}