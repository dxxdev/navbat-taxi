import { fireEvent, render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

import { SeatStepper } from "./SeatStepper";

const onChange = jest.fn();

async function setup(value: number, min = 1, max = 4) {
  await render(
    <PaperProvider>
      <SeatStepper value={value} min={min} max={max} onChange={onChange} />
    </PaperProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe("SeatStepper", () => {
  it("qiymatni ko'rsatadi va +/- bosilganda yangi qiymat uzatadi", async () => {
    await setup(2);
    expect(screen.getByText("2")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("+"));
    expect(onChange).toHaveBeenLastCalledWith(3);
    await fireEvent.press(screen.getByLabelText("-"));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it("minimumda '-' o'chiq", async () => {
    await setup(1);
    await fireEvent.press(screen.getByLabelText("-"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("maksimumda '+' o'chiq", async () => {
    await setup(4);
    await fireEvent.press(screen.getByLabelText("+"));
    expect(onChange).not.toHaveBeenCalled();
  });
});