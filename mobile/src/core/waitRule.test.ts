import { isWaitAllowed, waitCap, waitHint } from "@/core/waitRules";

describe("waitRules", () => {
  it("chegara navbat o'rniga bog'liq", () => {
    expect(waitCap(1)).toBe(15);
    expect(waitCap(2)).toBe(60);
    expect(waitCap(3)).toBe(Infinity);
  });

  it("isWaitAllowed", () => {
    expect(isWaitAllowed(15, 1)).toBe(true);
    expect(isWaitAllowed(30, 1)).toBe(false);
    expect(isWaitAllowed(90, 2)).toBe(false);
    expect(isWaitAllowed(90, 3)).toBe(true);
  });

  it("izoh matnlari", () => {
    const opts = [15, 30, 60, 90];
    expect(waitHint(1, opts)).toBe("1-o‘rin: faqat 15 daqiqa. 90 daqiqa 3-o‘rindan boshlab mavjud.");
    expect(waitHint(2, opts)).toBe("2-o‘rin: ko‘pi bilan 60 daqiqa. 90 daqiqa 3-o‘rindan boshlab mavjud.");
    expect(waitHint(3, opts)).toBeNull();
  });
});