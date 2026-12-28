import { requireOptionalNativeModule } from "expo";

type PhoneHintNative = { getPhoneNumber(): Promise<string | null> };

// Web va Expo Go'da modul yo'q: null qaytadi, raqam qo'lda kiritiladi
const native = requireOptionalNativeModule<PhoneHintNative>("PhoneHint");

export const isPhoneHintAvailable = native !== null;

export async function getPhoneNumberHint(): Promise<string | null> {
  if (!native) return null;
  try {
    return await native.getPhoneNumber();
  } catch {
    return null;
  }
}