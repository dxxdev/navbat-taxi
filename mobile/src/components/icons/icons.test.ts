import { render } from "@testing-library/react-native";

import * as icons from "@/components/icons";
import { resolveIconSize } from "@/components/icons/types";
import { createElement } from "react";

describe("resolveIconSize", () => {
  const vb = { width: 14, height: 10 };
  it("hech narsa berilmasa viewBox o'lchami", () => {
    expect(resolveIconSize(vb, {})).toEqual({ width: 14, height: 10 });
  });
  it("size nisbat bo'yicha balandlikni hisoblaydi", () => {
    expect(resolveIconSize(vb, { size: 28 })).toEqual({ width: 28, height: 20 });
  });
  it("width va height aniq berilsa o'shalar olinadi", () => {
    expect(resolveIconSize({ width: 15, height: 12 }, { width: 28, height: 22 })).toEqual({
      width: 28,
      height: 22,
    });
  });
});

describe("ikonkalar", () => {
  // index.ts faqat komponentlarni eksport qiladi (turlar kompilyatsiyada o'chadi)
  it.each(Object.entries(icons))("%s xatosiz chiziladi", async (_name, Component) => {
    await render(createElement(Component, { size: 20, color: "#000000" }));
  });
});