import { formatClock, formatUpdatedAt } from "@/core/dateTime";

// 2026-12-18 10:00 UTC = 15:00 Toshkent
const NOW = new Date("2026-12-18T10:00:00.000Z");

describe("formatUpdatedAt", () => {
  it("bugun", () => {
    expect(formatUpdatedAt("2026-12-18T04:40:00.000Z", NOW)).toBe("Bugun, 09:40");
  });
  it("kecha", () => {
    expect(formatUpdatedAt("2026-12-17T13:05:00.000Z", NOW)).toBe("Kecha, 18:05");
  });
  it("UTC kechasi Toshkentda ertasi kunga o'tadi", () => {
    // 2026-12-17 20:30 UTC = 18.12 01:30 Toshkent -> bugun
    expect(formatUpdatedAt("2026-12-17T20:30:00.000Z", NOW)).toBe("Bugun, 01:30");
  });
  it("eski sana", () => {
    expect(formatUpdatedAt("2026-12-03T02:30:00.000Z", NOW)).toBe("03.12, 07:30");
  });
  it("noto'g'ri qiymat", () => {
    expect(formatUpdatedAt("xato", NOW)).toBe("");
  });
});

describe("formatClock", () => {
  it("Toshkent vaqti", () => {
    expect(formatClock("2026-12-18T05:12:00.000Z")).toBe("10:12");
  });
  it("noto'g'ri qiymat", () => {
    expect(formatClock("xato")).toBe("");
  });
});