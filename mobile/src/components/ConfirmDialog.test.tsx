import { fireEvent, render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

import { ConfirmDialog } from "./ConfirmDialog";

const onConfirm = jest.fn();
const onCancel = jest.fn();

async function setup(props: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) {
  await render(
    <PaperProvider>
      <ConfirmDialog
        visible
        title="Sarlavha"
        message="Xabar matni"
        confirmLabel="Ha"
        cancelLabel="Yo'q"
        onConfirm={onConfirm}
        onCancel={onCancel}
        {...props}
      />
    </PaperProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe("ConfirmDialog", () => {
  it("visible=false bo'lsa hech narsa ko'rsatmaydi", async () => {
    await setup({ visible: false });
    expect(screen.queryByText("Sarlavha")).toBeNull();
  });

  it("matn va tugmalar ko'rinadi, tugmalar callback chaqiradi", async () => {
    await setup();
    expect(await screen.findByText("Sarlavha")).toBeTruthy();
    expect(screen.getByText("Xabar matni")).toBeTruthy();

    await fireEvent.press(screen.getByText("Ha"));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText("Yo'q"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("loading=true bo'lganda tugmalar o'chadi", async () => {
    await setup({ loading: true });
    await screen.findByText("Sarlavha");
    await fireEvent.press(screen.getByText("Yo'q"));
    expect(onCancel).not.toHaveBeenCalled();
  });
});