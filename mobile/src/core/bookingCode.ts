// Bandlovning qisqa ko'rinadigan raqami: booking_id'ning dastlabki 6 belgisi.
// Bazada alohida ustun yo'q; bu faqat ko'rsatish uchun.
export function bookingCode(bookingId: string): string {
  return `NT-${bookingId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}