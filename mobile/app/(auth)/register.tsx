import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, HelperText, Text, TextInput } from "react-native-paper";

import { Screen } from "@/components/Screen";
import { useSnackbar } from "@/components/SnackbarProvider";
import { getErrorCode } from "@/core/errors";
import { supabase } from "@/core/supabase";
import {
  isValidUsername,
  MIN_PASSWORD_LENGTH,
  normalizeUsername,
  usernameToEmail,
} from "@/core/username";
import { strings } from "@/l10n/strings";
import { isPasswordPwned } from "@/core/pwned";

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

    // Barcha tekshiruvlar FAQAT shu tugma bosilganda bajariladi
    const uErr = isValidUsername(name) ? null : strings.auth.usernameInvalid;
    const pErr =
      password.length >= MIN_PASSWORD_LENGTH
        ? null
        : strings.auth.passwordTooShort;
    // Parol va tasdiqlash bir xilmi? Mos kelmasa so'rov yuborilmaydi
    const cErr = password === confirm ? null : strings.auth.passwordsMismatch;

    setUsernameError(uErr);
    setPasswordError(pErr);
    setConfirmError(cErr);
        if (uErr || pErr || cErr) return;

    setLoading(true);
    try {
      // Sizib chiqqan parollarni rad etamiz (Have I Been Pwned, k-anonymity)
      if (await isPasswordPwned(password)) {
        setPasswordError(strings.auth.passwordLeaked);
        return;
      }

      const email = usernameToEmail(name);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username: name } },
      });

      if (error) {
        if (getErrorCode(error) === "USERNAME_TAKEN") {
          setUsernameError(strings.errors.USERNAME_TAKEN);
        } else {
          showError(error);
        }
        return;
      }

      // Email tasdiqlash yoqilgan bo'lsa sessiya qaytmaydi: kirib ko'ramiz.
      // Yo'naltirishni (rol tanlash) ildiz guard bajaradi.
      if (!data.session) {
        const res = await supabase.auth.signInWithPassword({ email, password });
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
      <Text variant="headlineLarge" style={{ fontWeight: "800" }}>
        {strings.app.name}
      </Text>
      <Text variant="bodyMedium" style={{ opacity: 0.7 }}>
        {strings.app.tagline}
      </Text>

      <Text variant="titleLarge" style={{ marginTop: 24 }}>
        {strings.auth.registerTitle}
      </Text>
      <Text variant="bodyMedium" style={{ opacity: 0.7 }}>
        {strings.auth.registerHint}
      </Text>

      <TextInput
        mode="outlined"
        label={strings.auth.usernameLabel}
        value={username}
        onChangeText={(t) => {
          setUsername(t.replace(/\s/g, ""));
          setUsernameError(null);
        }}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        error={!!usernameError}
        editable={!loading}
        autoFocus
      />
      <HelperText
        type={usernameError ? "error" : "info"}
        visible
        style={{ marginTop: -12 }}
      >
        {usernameError ?? strings.auth.usernameHelper}
      </HelperText>

      <TextInput
        mode="outlined"
        label={strings.auth.passwordLabel}
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          setPasswordError(null);
          setConfirmError(null);
        }}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        error={!!passwordError}
        editable={!loading}
        right={
          <TextInput.Icon
            icon={showPassword ? "eye-off" : "eye"}
            onPress={() => setShowPassword((v) => !v)}
          />
        }
      />
      <HelperText
        type={passwordError ? "error" : "info"}
        visible
        style={{ marginTop: -12 }}
      >
        {passwordError ?? strings.auth.passwordHelper}
      </HelperText>

      <TextInput
        mode="outlined"
        label={strings.auth.confirmPasswordLabel}
        value={confirm}
        onChangeText={(t) => {
          setConfirm(t);
          setConfirmError(null);
        }}
        secureTextEntry={!showConfirm}
        autoCapitalize="none"
        autoComplete="new-password"
        error={!!confirmError}
        editable={!loading}
        onSubmitEditing={submit}
        right={
          <TextInput.Icon
            icon={showConfirm ? "eye-off" : "eye"}
            onPress={() => setShowConfirm((v) => !v)}
          />
        }
      />
      {confirmError ? (
        <HelperText type="error" visible style={{ marginTop: -12 }}>
          {confirmError}
        </HelperText>
      ) : null}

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
