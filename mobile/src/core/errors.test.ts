import { getErrorCode, getErrorMessage } from "@/core/errors";
import { strings } from "@/l10n/strings";

// Backend (PT-xatolar) bergan barcha kodlar: ASOSIY QOIDALAR 6-band
const SERVER_CODES = [
  "UNAUTHENTICATED", "FORBIDDEN", "DRIVER_NOT_APPROVED", "OUTSIDE_STATION_AREA",
  "NOT_FOUND", "PROFILE_EXISTS", "PLATE_TAKEN", "ALREADY_IN_QUEUE",
  "SEATS_UNAVAILABLE", "NO_FREE_SEAT_FOR_INCREMENT", "ALREADY_HAS_ACTIVE_BOOKING",
  "ENTRY_NOT_BOOKABLE", "BOOKING_EXPIRED", "ACTIVE_BOOKINGS_PENDING",
  "INVALID_ROLE", "INVALID_NAME", "SEATS_INVALID", "FARE_OUT_OF_RANGE",
  "WAIT_TIME_NOT_ALLOWED",
] as const;

describe("errors", () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  it.each(SERVER_CODES)("%s uchun o'zbekcha matn bor", (code) => {
    const text = (strings.errors as Record<string, string>)[code];
    expect(typeof text).toBe("string");
    expect(text.trim().length).toBeGreaterThan(0);
  });

  it.each(SERVER_CODES)("%s PostgREST xatosidan to'g'ri ajratiladi", (code) => {
    const err = { message: code, code: "PT409" };
    expect(getErrorCode(err)).toBe(code);
    expect(getErrorMessage(err)).toBe((strings.errors as Record<string, string>)[code]);
  });

  it("strings.errors dagi hamma qiymat bo'sh emas", () => {
    for (const [k, v] of Object.entries(strings.errors)) {
      expect(typeof v).toBe("string");
      expect(v.trim().length).toBeGreaterThan(0);
      expect(getErrorCode({ message: k })).toBe(k);
    }
  });

  it("message atrofidagi bo'shliqlarni e'tiborsiz qoldiradi", () => {
    expect(getErrorCode({ message: " SEATS_INVALID " })).toBe("SEATS_INVALID");
  });

  it("code maydoni bizning kod bo'lsa, o'shani qaytaradi", () => {
    expect(getErrorCode({ code: "NOT_FOUND", message: "x" })).toBe("NOT_FOUND");
  });

  it("tarmoq xatolari", () => {
    expect(getErrorCode(new TypeError("Network request failed"))).toBe("NETWORK");
    expect(getErrorCode(new TypeError("Failed to fetch"))).toBe("NETWORK");
    expect(getErrorCode({ name: "AuthRetryableFetchError", message: "" })).toBe("NETWORK");
    expect(getErrorCode({ status: 0, message: "" })).toBe("NETWORK");
  });

  it("Auth va PostgREST tizim kodlari", () => {
    expect(getErrorCode({ code: "over_sms_send_rate_limit" })).toBe("RATE_LIMITED");
    expect(getErrorCode({ code: "otp_expired" })).toBe("OTP_INVALID");
    expect(getErrorCode({ code: "validation_failed" })).toBe("INVALID_PHONE");
    expect(getErrorCode({ code: "TELEGRAM_NOT_LINKED" })).toBe("TELEGRAM_NOT_LINKED");
    expect(getErrorCode({ code: "TELEGRAM_SEND_FAILED" })).toBe("TELEGRAM_SEND_FAILED");
    expect(getErrorCode({ message: "phone not confirmed" })).toBe("PHONE_NOT_CONFIRMED");
    expect(getErrorCode({ code: "PGRST301" })).toBe("UNAUTHENTICATED");
    expect(getErrorCode({ code: "42501" })).toBe("FORBIDDEN");
  });

  it("noma'lum va bo'sh xato -> UNKNOWN", () => {
    expect(getErrorCode(null)).toBe("UNKNOWN");
    expect(getErrorCode(undefined)).toBe("UNKNOWN");
    expect(getErrorCode({ message: "boshqa narsa" })).toBe("UNKNOWN");
    expect(getErrorMessage({ message: "boshqa narsa" })).toBe(strings.errors.UNKNOWN);
  });
});