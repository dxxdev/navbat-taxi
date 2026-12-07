import { fireEvent, render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

import { formatNumber, formatSom } from "@/core/format";
import { strings } from "@/l10n/strings";

import { FareField } from "./FareField";

const onChangeText = jest.fn();

async function setup(props: Partial<React.ComponentProps<typeof FareField>> = {}) {
  await render(
    <PaperProvider>
      <FareField text="" onChangeText={onChangeText} min={50000} max={150000} {...props} />
    </PaperProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe("FareField", () => {
  it("oraliq izohi va tez tanlov chiplari ko'rinadi (min / o'rtacha / max)", async () => {
    await setup();
    expect(screen.getByText(`${formatSom(50000)} – ${formatSom(150000)}`)).toBeTruthy();
    expect(screen.getByText(formatNumber(50000))).toBeTruthy();
    expect(screen.getByText(`${strings.driver.fareMid}: ${formatNumber(100000)}`)).toBeTruthy();
    expect(screen.getByText(formatNumber(150000))).toBeTruthy();
  });

  it("chip bosilganda raqamli qiymat uzatiladi", async () => {
    await setup();
    await fireEvent.press(screen.getByText(`${strings.driver.fareMid}: ${formatNumber(100000)}`));
    expect(onChangeText).toHaveBeenCalledWith("100000");
  });

  it("maydon qiymati ming bo'luvchi bilan ko'rsatiladi", async () => {
    await setup({ text: "70000" });
    expect(screen.getByDisplayValue(formatNumber(70000))).toBeTruthy();
  });

  it("xato matni izoh o'rniga chiqadi", async () => {
    await setup({ text: "10", error: "Narx noto'g'ri" });
    expect(screen.getByText("Narx noto'g'ri")).toBeTruthy();
    expect(screen.queryByText(`${formatSom(50000)} – ${formatSom(150000)}`)).toBeNull();
  });
});