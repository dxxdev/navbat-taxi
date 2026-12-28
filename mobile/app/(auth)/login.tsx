import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "react-native-paper";

import { AppBar } from "@/components/AppBar";
import { ListIcon, UserIcon } from "@/components/icons";
import { PhoneField } from "@/components/PhoneField";
import { Screen } from "@/components/Screen";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { getErrorMessage } from "@/core/errors";
import { isCompletePhone, toE164 } from "@/core/phone";
import { setPendingRedirect } from "@/core/redirect";
import { supabase } from "@/core/supabase";
import { colors, fontFamily, radius, spacing, type } from "@/core/tokens";
import { strings } from "@/l10n/strings";

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ redirectTo?: string | string[] }>();
  const redirectTo = Array.isArray(params.redirectTo) ? params.redirectTo[0] : params.redirectTo;

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (redirectTo) setPendingRedirect(redirectTo);
  }, [redirectTo]);

  async function handleLogin() {
    if (loading) return;
    if (!isCompletePhone(phone)) {
      setErrorText(strings.auth.phoneInvalid);
      return;
    }
    if (!password) return;

    setErrorText(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        phone: toE164(phone),
        password,
      });
      if (error) setErrorText(getErrorMessage(error));
    } catch (error) {
      setErrorText(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function handleBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/passenger");
  }

  return (
    <Screen>
      <View style={styles.container}>
        <AppBar title={strings.app.name} onBack={handleBack} />

        <View style={styles.content}>
          <View style={styles.intro}>
            <View style={styles.iconContainer}>
              <UserIcon width={20} height={22} />
            </View>
            <Text style={styles.roleLabel}>{strings.auth.passengerAccount}</Text>
            <Text style={styles.heading}>{strings.auth.loginHeading}</Text>
            <Text style={styles.description}>{strings.auth.loginDescription}</Text>
          </View>

          <View style={styles.form}>
            <PhoneField
              value={phone}
              onChange={(digits) => {
                setPhone(digits);
                setErrorText(null);
              }}
              editable={!loading}
            />

            <Input
              label={strings.auth.passwordLabel}
              placeholder={strings.auth.passwordPlaceholder}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setErrorText(null);
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="current-password"
              editable={!loading}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              right={
                <TextInput.Icon
                  icon={showPassword ? "eye-off-outline" : "eye-outline"}
                  color={colors.muted}
                  onPress={() => setShowPassword((v) => !v)}
                />
              }
            />

            {errorText ? <Notice variant="error">{errorText}</Notice> : null}
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <ListIcon width={28} height={22} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>{strings.auth.queueOpenTitle}</Text>
              <Text style={styles.infoDescription}>{strings.auth.queueOpenDescription}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            variant="primary"
            size="large"
            fullWidth
            loading={loading}
            disabled={loading}
            onPress={handleLogin}
          >
            {strings.auth.login}
          </Button>

          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>{strings.auth.noAccountQuestion}</Text>
            <Pressable
              onPress={() => router.replace("/register")}
              disabled={loading}
              accessibilityRole="button"
            >
              <Text style={styles.registerLink}>{strings.auth.registerLink}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingTop: spacing.xl },
  intro: { marginBottom: spacing.xl },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  roleLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  heading: { ...type.title, color: colors.ink, marginBottom: spacing.sm },
  description: { ...type.body, color: colors.muted },
  form: { gap: spacing.lg },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.tint,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.md,
    marginTop: spacing.lg,
    minHeight: 80,
  },
  infoIcon: { width: 48, alignItems: "center", justifyContent: "center" },
  infoContent: { flex: 1, gap: spacing.xs },
  infoTitle: { fontFamily: fontFamily.semiBold, fontSize: 16, lineHeight: 24, color: colors.primary },
  infoDescription: { fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20, color: colors.primary },
  footer: { backgroundColor: colors.surface, paddingTop: spacing.md, gap: spacing.lg },
  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  registerText: { fontFamily: fontFamily.regular, fontSize: 14, color: colors.muted },
  registerLink: { fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.primary },
});