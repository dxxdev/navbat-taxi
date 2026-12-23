import { useCallback } from "react";
import { Linking } from "react-native";

import { useSnackbar } from "@/components/SnackbarProvider";
import { toTelUrl } from "@/core/phone";
import { strings } from "@/l10n/strings";

// Qo'ng'iroq: web'da canOpenURL ishonchsiz, shuning uchun to'g'ridan-to'g'ri ochamiz
export function useDial() {
  const { showMessage } = useSnackbar();
  return useCallback(
    async (phone: string) => {
      try {
        await Linking.openURL(toTelUrl(phone));
      } catch {
        showMessage(`${strings.passenger.callFailed} ${phone}`);
      }
    },
    [showMessage],
  );
}