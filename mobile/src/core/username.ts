// Username <-> ichki email. Foydalanuvchi email'ni hech qachon ko'rmaydi.
// Diqqat: hosted Supabase ba'zan soxta domenlarni rad etishi mumkin; shunda faqat shu doimiyni almashtiring.
export const USERNAME_DOMAIN = "navbattaxi.uz";

// 3..20 belgi: kichik lotin harflari, raqamlar va pastki chiziq (DB cheklovi bilan bir xil)
export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

export const MIN_PASSWORD_LENGTH = 8;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  return USERNAME_RE.test(username);
}

export function usernameToEmail(username: string): string {
  return `${username}@${USERNAME_DOMAIN}`;
}