import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "react-native-paper";

import { Screen } from "@/components/Screen";
import { AppBar } from "@/components/AppBar";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { UserIcon, ListIcon } from "@/components/icons";

import { getErrorMessage } from "@/core/errors";
import { setPendingRedirect } from "@/core/redirect";
import { supabase } from "@/core/supabase";
import { normalizeUsername, usernameToEmail } from "@/core/username";

import { colors, fontFamily, radius, spacing, type } from "@/core/tokens";

import { strings } from "@/l10n/strings";

export default function LoginScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    redirectTo?: string | string[];
  }>();

  const redirectTo = Array.isArray(params.redirectTo)
    ? params.redirectTo[0]
    : params.redirectTo;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  // Kirish xatosi matni (Snackbar o'rniga maydon ostida ko'rsatiladi)
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (redirectTo) {
      setPendingRedirect(redirectTo);
    }
  }, [redirectTo]);

  const normalizedUsername = normalizeUsername(username);

  const canSubmit =
    normalizedUsername.length > 0 && password.length > 0 && !loading;

  async function handleLogin() {
    if (!canSubmit) return;

    setErrorText(null);
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: usernameToEmail(normalizedUsername),
        password,
      });

      // Noto'g'ri login/parol va boshqa xatolar o'zbekcha matnga o'giriladi
      if (error) setErrorText(getErrorMessage(error));
    } catch (error) {
      setErrorText(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/passenger");
    }
  }

  function handleRegister() {
    router.replace("/register");
  }

  return (
    <Screen>
      <View style={styles.container}>
        {/* AppBar */}
        <AppBar title={strings.app.name} onBack={handleBack} />

        {/* Main content */}
        <View style={styles.content}>
          {/* Intro */}
          <View style={styles.intro}>
            <View style={styles.iconContainer}>
              <UserIcon width={20} height={22} />
            </View>

            <Text style={styles.roleLabel}>{strings.auth.passengerAccount}</Text>

            <Text style={styles.heading}>{strings.auth.loginHeading}</Text>

            <Text style={styles.description}>{strings.auth.loginDescription}</Text>
          </View>

          {/* Login form */}
          <View style={styles.form}>
            <Input
              label={strings.auth.usernameLabel}
              placeholder={strings.auth.usernamePlaceholder}
              value={username}
              onChangeText={(value) => {
                setUsername(value.replace(/\s/g, ""));
                setErrorText(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              editable={!loading}
              returnKeyType="next"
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
                  onPress={() => setShowPassword((value) => !value)}
                />
              }
            />

            {errorText ? <Notice variant="error">{errorText}</Notice> : null}
          </View>

          {/* Queue information */}
          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <ListIcon width={28} height={22} />
            </View>

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>{strings.auth.queueOpenTitle}</Text>

              <Text style={styles.infoDescription}>
                {strings.auth.queueOpenDescription}
              </Text>
            </View>
          </View>
        </View>

        {/* Footer */}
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
              onPress={handleRegister}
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
  container: {
    flex: 1,
  },

  content: {
    flex: 1,
    paddingTop: spacing.xl,
  },

  // Intro
  intro: {
    marginBottom: spacing.xl,
  },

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

  heading: {
    ...type.title,
    color: colors.ink,
    marginBottom: spacing.sm,
  },

  description: {
    ...type.body,
    color: colors.muted,
  },

  // Form
  form: {
    gap: spacing.lg,
  },

  // Queue information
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

  infoIcon: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  infoContent: {
    flex: 1,
    gap: spacing.xs,
  },

  infoTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.primary,
  },

  infoDescription: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.primary,
  },

  // Footer
  footer: {
    backgroundColor: colors.surface,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },

  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },

  registerText: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.muted,
  },

  registerLink: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.primary,
  },
});