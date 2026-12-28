import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Text, TextInput } from "react-native-paper";

import { PhoneField } from "@/components/PhoneField";
import { Screen } from "@/components/Screen";
import { useSnackbar } from "@/components/SnackbarProvider";
import { Input } from "@/components/ui/Input";
import { getErrorCode } from "@/core/errors";
import { MIN_PASSWORD_LENGTH } from "@/core/password";
import { isCompletePhone, toE164 } from "@/core/phone";
import { isPasswordPwned } from "@/core/pwned";
import { supabase } from "@/core/supabase";
import { strings } from "@/l10n/strings";

export default function RegisterScreen() {
  const router = useRouter();
  const { showError, showMessage } = useSnackbar();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  async function submit() {
    if (loading) return;

    const phErr = isCompletePhone(phone) ? null : strings.auth.phoneInvalid;
    const pErr = password.length >= MIN_PASSWORD_LENGTH ? null : strings.auth.passwordTooShort;
    const cErr = password === confirm ? null : strings.auth.passwordsMismatch;

    setPhoneError(phErr);
    setPasswordError(pErr);
    setConfirmError(cErr);
    if (phErr || pErr || cErr) return;

    setLoading(true);
    try {
      if (await isPasswordPwned(password)) {
        setPasswordError(strings.auth.passwordLeaked);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        phone: toE164(phone),
        password,
      });

      if (error) {
        if (getErrorCode(error) === "ALREADY_REGISTERED") {
          setPhoneError(strings.errors.ALREADY_REGISTERED);
        } else {
          showError(error);
        }
        return;
      }

      // Sessiya kelmasa, serverda telefon tasdiqlash yoqilgan
      if (!data.session) showMessage(strings.auth.confirmationsOn);
    } catch (e) {
      showError(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Text variant="headlineLarge">{strings.app.name}</Text>
      <Text variant="bodyMedium">{strings.app.tagline}</Text>
      <Text variant="titleLarge" style={{ marginTop: 24 }}>
        {strings.auth.registerTitle}
      </Text>
      <Text variant="bodyMedium">{strings.auth.registerHint}</Text>

      <PhoneField
        value={phone}
        onChange={(digits) => {
          setPhone(digits);
          setPhoneError(null);
        }}
        errorMessage={phoneError ?? undefined}
        editable={!loading}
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
            onPress={() => setShowPassword((v) => !v)}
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
            onPress={() => setShowConfirm((v) => !v)}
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