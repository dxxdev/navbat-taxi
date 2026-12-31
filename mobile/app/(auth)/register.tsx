import { randomUUID } from "expo-crypto";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, View } from "react-native";
import { Button, Text, TextInput } from "react-native-paper";

import { PhoneField } from "@/components/PhoneField";
import { Screen } from "@/components/Screen";
import { useSnackbar } from "@/components/SnackbarProvider";
import { Input } from "@/components/ui/Input";
import { config } from "@/core/config";
import { getErrorCode, getErrorMessage } from "@/core/errors";
import { MIN_PASSWORD_LENGTH } from "@/core/password";
import { isCompletePhone, toE164 } from "@/core/phone";
import { isPasswordPwned } from "@/core/pwned";
import { supabase } from "@/core/supabase";
import { useCountdown } from "@/core/useCountdown";
import { strings } from "@/l10n/strings";
import { spacing } from "@/core/tokens";

export default function RegisterScreen() {
  const router = useRouter();
  const { showError, showMessage } = useSnackbar();

  const [step, setStep] = useState<"form" | "verify" | "password">("form");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otpCode, setOtpCode] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const { label: timerLabel, expired } = useCountdown(expiresAt);
  const isRunning = !!expiresAt && !expired;

  async function openTelegramBot() {
    const url = `https://t.me/${config.telegramBotUsername}?start=register`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        showError(strings.auth.telegramOpenFailed);
      }
    } catch (e) {
      showError(e);
    }
  }

  async function submitPhone() {
    if (loading) return;

    const phErr = isCompletePhone(phone) ? null : strings.auth.phoneInvalid;
    setPhoneError(phErr);
    if (phErr) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        phone: toE164(phone),
        password: randomUUID(),
      });

      if (error) {
        const code = getErrorCode(error);
        if (code === "ALREADY_REGISTERED") {
          setPhoneError(strings.errors.ALREADY_REGISTERED);
        } else if (code === "TELEGRAM_NOT_LINKED") {
          setPhoneError(strings.errors.TELEGRAM_NOT_LINKED);
        } else if (code === "NETWORK" || error.message.toLowerCase().includes("network")) {
          setPhoneError(strings.errors.NETWORK);
        } else {
          setPhoneError(getErrorMessage(error));
        }
        return;
      }

      if (data.session) {
        setStep("password");
      } else {
        setStep("verify");
        // OTP expiry 120 seconds
        setExpiresAt(new Date(Date.now() + 120000).toISOString());
        showMessage(strings.auth.confirmationsOn);
      }
    } catch (e) {
      setPhoneError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    if (loading) return;
    if (otpCode.length !== 6) {
      setOtpError(strings.auth.codeInvalid);
      return;
    }
    setOtpError(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: toE164(phone),
        token: otpCode,
        type: "sms",
      });
      if (error) {
        const code = getErrorCode(error);
        if (code === "OTP_INVALID" || error.message.toLowerCase().includes("otp") || error.message.toLowerCase().includes("expired") || error.message.toLowerCase().includes("token")) {
          setOtpError(strings.errors.OTP_INVALID);
        } else if (code === "NETWORK" || error.message.toLowerCase().includes("network")) {
          setOtpError(strings.errors.NETWORK);
        } else {
          setOtpError(getErrorMessage(error));
        }
        return;
      }
      showMessage(strings.auth.verifySuccess);
      setStep("password");
    } catch (e) {
      setOtpError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (loading || isRunning) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "sms",
        phone: toE164(phone),
      });
      if (error) {
        const code = getErrorCode(error);
        if (code === "TELEGRAM_NOT_LINKED") {
          showError(strings.errors.TELEGRAM_NOT_LINKED);
        } else if (code === "NETWORK" || error.message.toLowerCase().includes("network")) {
          showError(strings.errors.NETWORK);
        } else {
          showError(error);
        }
        return;
      }
      showMessage(strings.auth.codeResent);
      setExpiresAt(new Date(Date.now() + 120000).toISOString());
    } catch (e) {
      showError(e);
    } finally {
      setLoading(false);
    }
  }

  async function submitPassword() {
    if (loading) return;

    const pErr = password.length >= MIN_PASSWORD_LENGTH ? null : strings.auth.passwordTooShort;
    const cErr = password === confirm ? null : strings.auth.passwordsMismatch;

    setPasswordError(pErr);
    setConfirmError(cErr);
    if (pErr || cErr) return;

    setLoading(true);
    try {
      if (await isPasswordPwned(password)) {
        setPasswordError(strings.auth.passwordLeaked);
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        showError(error);
        return;
      }

      showMessage(strings.auth.registerSuccess);
      router.replace("/passenger");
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

      {step === "form" ? (
        <>
          <Text variant="titleLarge" style={{ marginTop: 24 }}>
            {strings.auth.registerTitle}
          </Text>
          <Text variant="bodyMedium">{strings.auth.telegramStepHint}</Text>

          <View style={{ marginVertical: spacing.md }}>
            <Button
              mode="outlined"
              icon="telegram"
              contentStyle={{ height: 52 }}
              onPress={openTelegramBot}
              disabled={loading}
            >
              {strings.auth.openTelegramBot}
            </Button>
          </View>

          <PhoneField
            value={phone}
            onChange={(digits) => {
              setPhone(digits);
              setPhoneError(null);
            }}
            errorMessage={phoneError ?? undefined}
            editable={!loading}
          />

          <Button
            mode="contained"
            contentStyle={{ height: 52 }}
            onPress={submitPhone}
            disabled={loading}
            loading={loading}
            style={{ marginTop: spacing.md }}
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
        </>
      ) : step === "verify" ? (
        <>
          <Text variant="titleLarge" style={{ marginTop: 24 }}>
            {strings.auth.otpTitle}
          </Text>
          <Text variant="bodyMedium">{strings.auth.otpHint}</Text>

          <Input
            label={strings.auth.otpCodeLabel}
            value={otpCode}
            onChangeText={(v) => {
              setOtpCode(v.replace(/\D/g, "").slice(0, 6));
              setOtpError(null);
            }}
            errorMessage={otpError ?? undefined}
            keyboardType="number-pad"
            maxLength={6}
            editable={!loading}
            onSubmitEditing={verifyOtp}
            returnKeyType="done"
          />

          <Button
            mode="contained"
            contentStyle={{ height: 52 }}
            onPress={verifyOtp}
            disabled={loading || otpCode.length !== 6}
            loading={loading}
            style={{ marginTop: spacing.md }}
          >
            {strings.auth.verify}
          </Button>

          <Button
            mode="outlined"
            contentStyle={{ height: 52 }}
            onPress={resendOtp}
            disabled={loading || isRunning}
            style={{ marginTop: spacing.sm }}
          >
            {isRunning ? `${strings.auth.resendCode} (${timerLabel})` : strings.auth.resendCode}
          </Button>

          <Button
            mode="text"
            contentStyle={{ height: 52 }}
            onPress={() => setStep("form")}
            disabled={loading}
            style={{ marginTop: spacing.xs }}
          >
            {strings.auth.changePhone}
          </Button>
        </>
      ) : (
        <>
          <Text variant="titleLarge" style={{ marginTop: 24 }}>
            {strings.auth.passwordSetupTitle}
          </Text>
          <Text variant="bodyMedium">{strings.auth.passwordSetupHint}</Text>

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
            onSubmitEditing={submitPassword}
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
            onPress={submitPassword}
            disabled={loading}
            loading={loading}
            style={{ marginTop: spacing.md }}
          >
            {strings.auth.completeRegistration}
          </Button>
        </>
      )}
    </Screen>
  );
}
