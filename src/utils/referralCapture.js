// Partner referral capture with a 30-day attribution window.
// Keeps the existing "pending_referral_code" key so other code keeps working,
// and adds "pending_referral_code_at" (ms timestamp) to enforce the window.
export const REFERRAL_WINDOW_DAYS = 30;
const CODE_KEY = "pending_referral_code";
const AT_KEY = "pending_referral_code_at";
const WINDOW_MS = REFERRAL_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export function saveReferralCode(code) {
  const clean = String(code || "").trim().slice(0, 100);
  if (!clean) return;
  try {
    localStorage.setItem(CODE_KEY, clean);
    localStorage.setItem(AT_KEY, String(Date.now()));
  } catch {}
}

export function captureReferralFromUrl(search = window.location.search) {
  const params = new URLSearchParams(search);
  const code = params.get("ref") || params.get("referral");
  if (code) saveReferralCode(code);
}

export function getPendingReferralCode() {
  try {
    const code = localStorage.getItem(CODE_KEY);
    if (!code) return null;
    const at = Number(localStorage.getItem(AT_KEY));
    if (!at) {
      // Saved before the window existed: start the 30 days now.
      localStorage.setItem(AT_KEY, String(Date.now()));
      return code;
    }
    if (Date.now() - at > WINDOW_MS) {
      localStorage.removeItem(CODE_KEY);
      localStorage.removeItem(AT_KEY);
      return null;
    }
    return code;
  } catch {
    return null;
  }
}
