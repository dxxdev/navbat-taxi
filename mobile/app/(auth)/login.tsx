import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Button, Text, TextInput } from "react-native-paper";

import { Screen } from "@/components/Screen";
import { useSnackbar } from "@/components/SnackbarProvider";
import { setPendingRedirect } from "@/core/redirect";
import { supabase } from "@/core/supabase";
import { normalizeUsername, usernameToEmail } from "@/core/username";
import { strings } from "@/l10n/strings";

export default function LoginScreen() {
  const router = useRouter();
  const { showError } = useSnackbar();
  const params = useLocalSearchParams<{ redirectTo?: string | string[] }>();
  const redirectTo = Array.isArray(params.redirectTo)
    ? params.redirectTo[0]
    : params.redirectTo;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Kirgandan keyin shu yo'lga qaytiladi (sanitizeRedirect ichida tekshiriladi)
  useEffect(() => {
    if (redirectTo) setPendingRedirect(redirectTo);
  }, [redirectTo]);

  const name = normalizeUsername(username);
  const canSubmit = name.length > 0 && password.length > 0 && !loading;

  async function submit() {
    if (!canSubmit) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: usernameToEmail(name),
        password,
      });
      // Muvaffaqiyatda sessiya onAuthStateChange orqali keladi, yo'naltirishni ildiz guard bajaradi
      if (error) showError(error);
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
        {strings.auth.loginTitle}
      </Text>

      <TextInput
        mode="outlined"
        label={strings.auth.usernameLabel}
        value={username}
        onChangeText={(t) => setUsername(t.replace(/\s/g, ""))}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        editable={!loading}
        autoFocus
      />
      <TextInput
        mode="outlined"
        label={strings.auth.passwordLabel}
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        editable={!loading}
        onSubmitEditing={submit}
        right={
          <TextInput.Icon
            icon={showPassword ? "eye-off" : "eye"}
            onPress={() => setShowPassword((v) => !v)}
          />
        }
      />

      <Button
        mode="contained"
        contentStyle={{ height: 52 }}
        onPress={submit}
        disabled={!canSubmit}
        loading={loading}
      >
        {strings.auth.login}
      </Button>

      <Button
        mode="text"
        contentStyle={{ height: 52 }}
        onPress={() => router.replace("/register")}
        disabled={loading}
      >
        {strings.auth.noAccount}
      </Button>
    </Screen>
  );
}
