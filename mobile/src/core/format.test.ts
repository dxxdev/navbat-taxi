import { formatNumber, formatSom, parseSom } from "@/core/format";

// Bo'shliq turi (oddiy yoki NBSP) testga ta'sir qilmasligi uchun normallashtiramiz
const norm = (s: string) => s.replace(/\s/g, " ");

describe("format", () => {
  it("formatNumber: ming bo'luvchi", () => {
    expect(norm(formatNumber(0))).toBe("0");
    expect(norm(formatNumber(999))).toBe("999");
    expect(norm(formatNumber(1000))).toBe("1 000");
    expect(norm(formatNumber(120000))).toBe("120 000");
    expect(norm(formatNumber(1234567))).toBe("1 234 567");
  });

  it("formatNumber: yaxlitlaydi", () => {
    expect(norm(formatNumber(1234.6))).toBe("1 235");
  });

  it("formatSom", () => {
    expect(norm(formatSom(120000))).toBe("120 000 so'm");
    expect(norm(formatSom(0))).toBe("0 so'm");
  });

  it("parseSom: faqat raqamlarni oladi", () => {
    expect(parseSom("120 000")).toBe(120000);
    expect(parseSom("12 500 so'm")).toBe(12500);
    expect(parseSom("")).toBeNaN();
    expect(parseSom("abc")).toBeNaN();
  });
});