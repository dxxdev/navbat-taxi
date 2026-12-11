import { useState, type ComponentProps } from "react";
import { TextInput } from "react-native-paper";

type Props = Omit<ComponentProps<typeof TextInput>, "secureTextEntry" | "right" | "mode">;

// Parol maydoni: ko'rsatish/yashirish tugmasi bilan
export function PasswordField(props: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <TextInput
      mode="outlined"
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={!visible}
      right={<TextInput.Icon icon={visible ? "eye-off" : "eye"} onPress={() => setVisible((v) => !v)} />}
    />
  );
}