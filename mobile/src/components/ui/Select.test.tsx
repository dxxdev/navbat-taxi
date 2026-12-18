import { fireEvent, render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

import { Select } from "./Select";

const options = [
  { value: "a", label: "Toshkent" },
  { value: "b", label: "Samarqand" },
];
const onChange = jest.fn();

async function setup(props: Partial<React.ComponentProps<typeof Select>> = {}) {
  await render(
    <PaperProvider>
      <Select
        label="Shahar"
        placeholder="Shaharni tanlang"
        options={options}
        value={null}
        onChange={onChange}
        {...props}
      />
    </PaperProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe("Select", () => {
  it("yorliq va placeholder ko'rinadi, variantlar yopiq", async () => {
    await setup();
    expect(screen.getByText("Shahar")).toBeTruthy();
    expect(screen.getByText("Shaharni tanlang")).toBeTruthy();
    expect(screen.queryByText("Toshkent")).toBeNull();
  });

  it("bosilganda variantlar ochiladi, tanlangach onChange chaqiriladi va yopiladi", async () => {
    await setup();
    await fireEvent.press(screen.getByText("Shaharni tanlang"));
    expect(screen.getByText("Samarqand")).toBeTruthy();

    await fireEvent.press(screen.getByText("Toshkent"));
    expect(onChange).toHaveBeenCalledWith("a");
    expect(screen.queryByText("Samarqand")).toBeNull();
  });

  it("tanlangan qiymat matni ko'rsatiladi", async () => {
    await setup({ value: "b" });
    expect(screen.getByText("Samarqand")).toBeTruthy();
  });

  it("nofaol holatda ochilmaydi", async () => {
    await setup({ disabled: true });
    await fireEvent.press(screen.getByText("Shaharni tanlang"));
    expect(screen.queryByText("Toshkent")).toBeNull();
  });

  it("yuklanmoqda matni va xato xabari ko'rinadi", async () => {
    await setup({ loading: true, loadingText: "Shaharlar olinmoqda…" });
    expect(screen.getByText("Shaharlar olinmoqda…")).toBeTruthy();
  });

  it("xato xabari maydon ostida chiqadi", async () => {
    await setup({ errorMessage: "Shaharni tanlash majburiy." });
    expect(screen.getByText("Shaharni tanlash majburiy.")).toBeTruthy();
  });
});