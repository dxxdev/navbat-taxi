import * as Crypto from "expo-crypto";

// Have I Been Pwned: parolning o'zi emas, faqat SHA-1 ning dastlabki 5 belgisi yuboriladi (k-anonymity)
const API = "https://api.pwnedpasswords.com/range/";
const TIMEOUT_MS = 4000;

/** Parol sizib chiqqan bazalarda necha marta uchragan (0 = topilmadi) */
export async function pwnedCount(password: string, signal?: AbortSignal): Promise<number> {
  const hash = (
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA1, password)
  ).toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  const res = await fetch(`${API}${prefix}`, {
    // Add-Padding: javob uzunligidan prefiksni taxmin qilib bo'lmasligi uchun (soxta qatorlarning soni 0)
    headers: { "Add-Padding": "true" },
    signal,
  });
  if (!res.ok) throw new Error(`HIBP ${res.status}`);

  const text = await res.text();
  for (const line of text.split("\n")) {
    const [s, c] = line.trim().split(":");
    if (s === suffix) return Number(c) || 0;
  }
  return 0;
}

/**
 * true = parol sizib chiqqan. Tarmoq xatosi yoki kechikishda false qaytaradi:
 * tashqi xizmat ishlamasa ro'yxatdan o'tish to'xtab qolmasin.
 */
export async function isPasswordPwned(password: string): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return (await pwnedCount(password, ctrl.signal)) > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}