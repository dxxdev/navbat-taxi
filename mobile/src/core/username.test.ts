import { isValidUsername, normalizeUsername, usernameToEmail } from "@/core/username";

describe("username", () => {
  it("normalizeUsername: bo'shliq va katta harfni tozalaydi", () => {
    expect(normalizeUsername("  Ali_123 ")).toBe("ali_123");
  });

  it("isValidUsername", () => {
    expect(isValidUsername("ali_123")).toBe(true);
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("a".repeat(21))).toBe(false);
    expect(isValidUsername("ali-123")).toBe(false);
    expect(isValidUsername("Ali")).toBe(false);
    expect(isValidUsername("ali 123")).toBe(false);
  });

  it("usernameToEmail", () => {
    expect(usernameToEmail("ali_123")).toBe("ali_123@navbattaxi.uz");
  });
});