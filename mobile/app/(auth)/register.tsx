
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Text, TextInput } from "react-native-paper";

import { Screen } from "@/components/Screen";
import { Input } from "@/components/ui/Input";
import { useSnackbar } from "@/components/SnackbarProvider";
import { getErrorCode } from "@/core/errors";
import { isPasswordPwned } from "@/core/pwned";
import { supabase } from "@/core/supabase";
import {
  isValidUsername,
  MIN_PASSWORD_LENGTH,
  normalizeUsername,
  usernameToEmail,
} from "@/core/username";
import { strings } from "@/l10n/strings";

export default function RegisterScreen() {
  const router = useRouter();
  const { showError } = useSnackbar();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  async function submit() {
    if (loading) return;

    const name = normalizeUsername(username);

    const uErr = isValidUsername(name)
      ? null
      : strings.auth.usernameInvalid;

    const pErr =
      password.length >= MIN_PASSWORD_LENGTH
        ? null
        : strings.auth.passwordTooShort;

    const cErr =
      password === confirm
        ? null
        : strings.auth.passwordsMismatch;

    setUsernameError(uErr);
    setPasswordError(pErr);
    setConfirmError(cErr);

    if (uErr || pErr || cErr) return;

    setLoading(true);

    try {
      if (await isPasswordPwned(password)) {
        setPasswordError(strings.auth.passwordLeaked);
        return;
      }

      const email = usernameToEmail(name);

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username: name },
        },
      });

      if (error) {
        if (getErrorCode(error) === "USERNAME_TAKEN") {
          setUsernameError(strings.errors.USERNAME_TAKEN);
        } else {
          showError(error);
        }
        return;
      }

      if (!data.session) {
        const res = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (res.error) showError(res.error);
      }
    } catch (e) {
      showError(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Text variant="headlineLarge">
        {strings.app.name}
      </Text>

      <Text variant="bodyMedium">
        {strings.app.tagline}
      </Text>

      <Text variant="titleLarge" style={{ marginTop: 24 }}>
        {strings.auth.registerTitle}
      </Text>

      <Text variant="bodyMedium">
        {strings.auth.registerHint}
      </Text>

      <Input
        label={strings.auth.usernameLabel}
        value={username}
        onChangeText={(value) => {
          setUsername(value.replace(/\s/g, ""));
          setUsernameError(null);
        }}
        helperText={strings.auth.usernameHelper}
        errorMessage={usernameError ?? undefined}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        editable={!loading}
        autoFocus
        returnKeyType="next"
      />

      <Input
        label={strings.auth.passwordLabel}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setPasswordError(null);
          setConfirmError(null);
        }}
        helperText={strings.auth.passwordHelper}
        errorMessage={passwordError ?? undefined}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        editable={!loading}
        returnKeyType="next"
        right={
          <TextInput.Icon
            icon={showPassword ? "eye-off" : "eye"}
            onPress={() => setShowPassword((value) => !value)}
          />
        }
      />

      <Input
        label={strings.auth.confirmPasswordLabel}
        value={confirm}
        onChangeText={(value) => {
          setConfirm(value);
          setConfirmError(null);
        }}
        errorMessage={confirmError ?? undefined}
        secureTextEntry={!showConfirm}
        autoCapitalize="none"
        autoComplete="new-password"
        editable={!loading}
        onSubmitEditing={submit}
        returnKeyType="done"
        right={
          <TextInput.Icon
            icon={showConfirm ? "eye-off" : "eye"}
            onPress={() => setShowConfirm((value) => !value)}
          />
        }
      />

      <Button
        mode="contained"
        contentStyle={{ height: 52 }}
        onPress={submit}
        disabled={loading}
        loading={loading}
      >
        {strings.auth.register}
      </Button>

      <Button
        mode="text"
        contentStyle={{ height: 52 }}
        onPress={() => router.replace("/login")}
        disabled={loading}
      >
        {strings.auth.haveAccount}
      </Button>
    </Screen>
  );
}
