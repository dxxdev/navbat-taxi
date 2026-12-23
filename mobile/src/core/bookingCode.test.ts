import { bookingCode } from "@/core/bookingCode";

describe("bookingCode", () => {
  it("uuid'dan qisqa kod yasaydi", () => {
    expect(bookingCode("0a1b2c3d-1111-4222-8333-444455556666")).toBe("NT-0A1B2C");
  });
});