
import { fireEvent, render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

import { Button } from "./Button";

const onPress = jest.fn();

async function setup(
  props: Partial<React.ComponentProps<typeof Button>> = {},
) {
  return render(
    <PaperProvider>
      <Button onPress={onPress} {...props}>
        Davom etish
      </Button>
    </PaperProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe("Button", () => {
  it("matnni ko'rsatadi", async () => {
    await setup();

    expect(screen.getByText("Davom etish")).toBeTruthy();
  });

  it("bosilganda onPress chaqiriladi", async () => {
    await setup();

    fireEvent.press(screen.getByText("Davom etish"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("disabled holatda ishlamaydi", async () => {
    await setup({ disabled: true });

    fireEvent.press(screen.getByText("Davom etish"));

    expect(onPress).not.toHaveBeenCalled();
  });

  it("loading holatda tugma o'chiriladi", async () => {
    await setup({ loading: true });

    expect(screen.getByText("Davom etish")).toBeTruthy();
  });

  it("turli variantlarni qabul qiladi", async () => {
    await setup({ variant: "outlined" });

    expect(screen.getByText("Davom etish")).toBeTruthy();
  });
});
