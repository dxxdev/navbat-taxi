import { formatPhoneDisplay, toTelUrl } from "@/core/phone";

describe("phone: tel va ko'rsatish", () => {
  it("toTelUrl '+' belgisini qo'shadi va ikkilantirmaydi", () => {
    expect(toTelUrl("998911000003")).toBe("tel:+998911000003");
    expect(toTelUrl("+998911000003")).toBe("tel:+998911000003");
  });

  it("formatPhoneDisplay", () => {
    expect(formatPhoneDisplay("998911000003")).toBe("+998 91 100 00 03");
    expect(formatPhoneDisplay("+998911000003")).toBe("+998 91 100 00 03");
    expect(formatPhoneDisplay(null)).toBe("—");
    expect(formatPhoneDisplay("12345")).toBe("12345");
  });
});