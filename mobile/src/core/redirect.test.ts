import {
  clearPendingRedirect,
  getPendingRedirect,
  sanitizeRedirect,
  setPendingRedirect,
} from "@/core/redirect";

describe("sanitizeRedirect (open redirect himoyasi)", () => {
  it("yo'lovchi bo'limi yo'llariga ruxsat", () => {
    expect(sanitizeRedirect("/passenger")).toBe("/passenger");
    expect(sanitizeRedirect("/passenger/book/abc?routeId=1")).toBe("/passenger/book/abc?routeId=1");
  });
  it.each([
    "https://evil.com",
    "//evil.com",
    "/passenger\\..\\x",
    "/driver",
    "/passengerX",
    "javascript://x",
    "",
  ])("rad etadi: %s", (raw) => {
    expect(sanitizeRedirect(raw)).toBeNull();
  });
  it("satr bo'lmagan qiymat", () => {
    expect(sanitizeRedirect(undefined)).toBeNull();
    expect(sanitizeRedirect(123)).toBeNull();
    expect(sanitizeRedirect(["/passenger"])).toBeNull();
  });
});

describe("pending redirect", () => {
  it("o'rnatiladi, o'qiladi va tozalanadi", () => {
    setPendingRedirect("/passenger/booking");
    expect(getPendingRedirect()).toBe("/passenger/booking");
    clearPendingRedirect();
    expect(getPendingRedirect()).toBeNull();
  });
  it("xavfli yo'l saqlanmaydi", () => {
    setPendingRedirect("https://evil.com");
    expect(getPendingRedirect()).toBeNull();
  });
});