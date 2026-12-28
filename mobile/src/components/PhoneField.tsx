import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { TextInput } from "react-native-paper";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { digitsFromInput, formatUzPhone } from "@/core/phone";
import { strings } from "@/l10n/strings";

import { getPhoneNumberHint, isPhoneHintAvailable } from "../../modules/phone-hint";

type Props = {
  /** 9 ta raqam, +998 siz */
  value: string;
  onChange: (digits: string) => void;
  errorMessage?: string;
  editable?: boolean;
};

export function PhoneField({ value, onChange, errorMessage, editable = true }: Props) {
  const [hintError, setHintError] = useState<string | null>(null);
  const asked = useRef(false);

  const detect = useCallback(async () => {
    const raw = await getPhoneNumberHint();
    if (!raw) return;

    const d = raw.replace(/\D/g, "");
    const local = d.length === 12 && d.startsWith("998") ? d.slice(3) : d.length === 9 ? d : null;
    if (!local) {
      setHintError(strings.auth.phoneNotUz);
      return;
    }
    setHintError(null);
    onChange(local);
  }, [onChange]);

  // Ekran ochilganda bir marta o'zi so'raydi
  useEffect(() => {
    if (asked.current || !isPhoneHintAvailable || value) return;
    asked.current = true;
    void detect();
  }, [detect, value]);

  return (
    <View>
      <Input
        label={strings.auth.phoneLabel}
        placeholder={strings.auth.phonePlaceholder}
        value={formatUzPhone(value)}
        onChangeText={(text) => {
          setHintError(null);
          onChange(digitsFromInput(text));
        }}
        errorMessage={errorMessage ?? hintError ?? undefined}
        keyboardType="phone-pad"
        autoComplete="tel"
        editable={editable}
        left={<TextInput.Affix text={strings.auth.phonePrefix} />}
      />
      {isPhoneHintAvailable ? (
        <Button variant="text" disabled={!editable} onPress={() => void detect()}>
          {strings.auth.phonePick}
        </Button>
      ) : null}
    </View>
  );
}