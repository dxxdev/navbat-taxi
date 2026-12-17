import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { HelperText, TextInput } from "react-native-paper";

type TextInputProps = ComponentProps<typeof TextInput>;

interface InputProps extends Omit<TextInputProps, "mode" | "error" | "label"> {
  label: string;
  helperText?: string;
  errorMessage?: string;
  required?: boolean;
}

export function Input({
  label,
  helperText,
  errorMessage,
  required = false,
  style,
  contentStyle,
  outlineStyle,
  ...props
}: InputProps) {
  const hasError = Boolean(errorMessage);
  const message = errorMessage ?? helperText;

  return (
    <View style={styles.container}>
      <TextInput
        {...props}
        mode="outlined"
        label={required ? `${label} *` : label}
        error={hasError}
        style={[styles.input, style]}
        contentStyle={[styles.content, contentStyle]}
        outlineStyle={[styles.outline, outlineStyle]}
      />

      {message ? (
        <HelperText
          type={hasError ? "error" : "info"}
          visible
          style={styles.helper}
        >
          {message}
        </HelperText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },

  input: {
    minHeight: 56,
    backgroundColor: "#FFFFFF",
    fontSize: 16,
  },

  content: {
    minHeight: 56,
    paddingHorizontal: 16,
  },

  outline: {
    borderRadius: 12,
  },

  helper: {
    marginTop: 2,
    marginBottom: 0,
  },
});
