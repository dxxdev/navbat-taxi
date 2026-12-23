import { useState } from "react";

// Qiymat yo'qolib qolsa (masalan, mashina navbatdan chiqdi), oxirgi ma'lum qiymatni qaytaradi.
// Render paytida state'ni moslashtirish (React tavsiya qilgan usul).
export function useLatest<T>(value: T | undefined): T | undefined {
  const [kept, setKept] = useState<T | undefined>(value);
  if (value !== undefined && value !== kept) setKept(value);
  return value ?? kept;
}