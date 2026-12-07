import { strings } from "./strings";

describe("strings", () => {
  it("ilova nomi to'g'ri (app.json va README bilan bir xil)", () => {
    expect(strings.app.name).toBe("NavbatTaksi");
  });
});