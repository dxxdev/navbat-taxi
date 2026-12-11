import { isPasswordPwned, pwnedCount } from "@/core/pwned";

// "password" ning SHA-1: 5BAA6 | 1E4C9B93F3F0682250B6CF8331B7EE68FD8
jest.mock("expo-crypto", () => ({
  CryptoDigestAlgorithm: { SHA1: "SHA-1" },
  digestStringAsync: jest.fn().mockResolvedValue("5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8"),
}));

const mockFetch = (body: string, ok = true) => {
  global.fetch = jest.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 503,
    text: async () => body,
  }) as unknown as typeof fetch;
};

describe("pwned", () => {
  it("faqat 5 belgili prefiks yuboriladi", async () => {
    mockFetch("");
    await pwnedCount("password");
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe(
      "https://api.pwnedpasswords.com/range/5BAA6",
    );
  });

  it("topilsa sonini qaytaradi", async () => {
    mockFetch("AAAAA0000000000000000000000000000AA:3\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824\r\n");
    expect(await pwnedCount("password")).toBe(9545824);
    expect(await isPasswordPwned("password")).toBe(true);
  });

  it("padding qatorlari (0) va topilmagan parol -> false", async () => {
    mockFetch("1E4C9B93F3F0682250B6CF8331B7EE68FD8:0\r\nBBBBB0000000000000000000000000000BB:12\r\n");
    expect(await isPasswordPwned("password")).toBe(false);
  });

  it("tarmoq xatosida ro'yxatdan o'tishni to'smaydi", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    expect(await isPasswordPwned("password")).toBe(false);
    mockFetch("", false);
    expect(await isPasswordPwned("password")).toBe(false);
  });
});