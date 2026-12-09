import { Platform } from "react-native";
import Constants from "expo-constants";
import { apiRequest, ApiError } from "./api";
import { getOrCreateInstallationId, getUser, phoneLabel } from "./secure";

/**
 * Architecture B: ensure this phone is bound for the signed-in Student before
 * starting a learning session. Safe no-op for Parent/Admin (their Learn tab
 * uses POST /devices/register). Idempotent for the same installationId.
 */
export async function ensureStudentDeviceBound(): Promise<void> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return;
  const user = await getUser<{ role?: string }>();
  if (user?.role !== "STUDENT") return;

  const installationId = await getOrCreateInstallationId();
  await apiRequest("/student/auth/register-device", {
    method: "POST",
    body: {
      installationId,
      platform: Platform.OS,
      deviceLabel: phoneLabel(),
      appVersion: Constants.expoConfig?.version ?? "0.1.0",
    },
  });
}

export function isDeviceRegistrationError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  const code = String(err.code ?? "");
  const detailsCode =
    err.details && typeof err.details === "object" && "code" in err.details
      ? String((err.details as { code?: string }).code ?? "")
      : "";
  return (
    code === "DEVICE_NOT_REGISTERED" ||
    detailsCode === "DEVICE_NOT_REGISTERED" ||
    /no registered mobile device/i.test(err.message)
  );
}
