export type AdminLoginMethod = "email-phone" | "google-direct";

export type PendingAdminLogin = {
  method: AdminLoginMethod;
  email: string;
  phone: string;
};

const pendingEmailKey = "arudhra-admin-login-email";
const pendingPhoneKey = "arudhra-admin-login-phone";
const pendingMethodKey = "arudhra-admin-login-method";

export function normalizeAdminPhone(phone: string) {
  return phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
}

export function savePendingAdminLogin(login: PendingAdminLogin) {
  window.sessionStorage.setItem(pendingMethodKey, login.method);
  if (login.method === "email-phone") {
    window.sessionStorage.setItem(pendingEmailKey, login.email);
    window.sessionStorage.setItem(pendingPhoneKey, normalizeAdminPhone(login.phone));
  } else {
    window.sessionStorage.removeItem(pendingEmailKey);
    window.sessionStorage.removeItem(pendingPhoneKey);
  }
}

export function consumePendingAdminLogin(): PendingAdminLogin | null {
  const method = window.sessionStorage.getItem(pendingMethodKey);
  const email = window.sessionStorage.getItem(pendingEmailKey) ?? "";
  const phone = window.sessionStorage.getItem(pendingPhoneKey) ?? "";
  window.sessionStorage.removeItem(pendingMethodKey);
  window.sessionStorage.removeItem(pendingEmailKey);
  window.sessionStorage.removeItem(pendingPhoneKey);

  if (method !== "email-phone" && method !== "google-direct") return null;
  return { method, email, phone };
}

export function clearPendingAdminLogin() {
  window.sessionStorage.removeItem(pendingMethodKey);
  window.sessionStorage.removeItem(pendingEmailKey);
  window.sessionStorage.removeItem(pendingPhoneKey);
}
