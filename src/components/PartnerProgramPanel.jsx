import React, { useEffect, useState } from "react";
import { apiFetch } from "../context/AuthContext";

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

// 25% partner program: tracked link, stats, and Stripe Connect payouts.
// Shown on /referrals for signed-in users.
export default function PartnerProgramPanel() {
  const [dash, setDash] = useState(null);
  const [payouts, setPayouts] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const d = await apiFetch("/api/referrals/partner/dashboard");
      setDash(d?.data || null);
      const p = await apiFetch("/api/referrals/partner/payouts/status");
      setPayouts(p?.data || null);
    } catch (e) {
      setNotice(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function openStripe(path) {
    setBusy(true);
    setNotice("");
    try {
      const r = await apiFetch(path, {
        method: "POST",
        body: JSON.stringify({ origin: window.location.origin }),
      });
      if (r?.data?.url) window.location.href = r.data.url;
      else setBusy(false);
    } catch (e) {
      setNotice(e.message);
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!dash?.referral_link) return;
    try {
      await navigator.clipboard.writeText(dash.referral_link);
      setNotice("Partner link copied.");
    } catch {
      setNotice(dash.referral_link);
    }
  }

  const m = dash?.metrics || {};
  const ready = payouts?.payouts_enabled;

  return (
    <div className="mb-6 rounded-2xl border border-emerald-400/30 bg-emerald-500/5 p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Partner program</p>
      <h2 className="mt-1 text-xl font-bold text-white">Your 25% partner link</h2>

      {dash?.referral_link ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="flex-1 break-all rounded-lg bg-black/30 px-3 py-2 text-sm text-emerald-200">
            {dash.referral_link}
          </code>
          <button onClick={copyLink} className="rounded-lg border border-emerald-400/50 px-4 py-2 text-sm text-emerald-200">
            Copy
          </button>
        </div>
      ) : (
        <p className="mt-2 text-sm text-white/60">{notice || "Loading your partner link…"}</p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Clicks", m.clicks || 0],
          ["Signups", m.signups || 0],
          ["Paid customers", m.paid_customers || 0],
          ["Earned", money(m.commissions_earned)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-white/5 p-3 text-center">
            <p className="text-xs text-white/50">{label}</p>
            <p className="text-lg font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {payouts && (
        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Payouts</p>
          <div className="mt-2 grid grid-cols-3 gap-3">
            {[
              ["On hold", payouts.balances?.on_hold],
              ["Ready", payouts.balances?.ready],
              ["Paid", payouts.balances?.paid],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white/5 p-3 text-center">
                <p className="text-xs text-white/50">{label}</p>
                <p className="text-lg font-bold text-white">{money(value)}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-white/60">
            {ready
              ? `Payouts go to your Stripe account once your cleared balance reaches ${money(payouts.min_payout)}.`
              : `Set up payouts with Stripe to get paid. Commissions clear ${payouts.hold_days} days after each payment, and payouts start at ${money(payouts.min_payout)}.`}
          </p>
          <button
            disabled={busy}
            onClick={() =>
              openStripe(ready ? "/api/referrals/partner/payouts/dashboard" : "/api/referrals/partner/payouts/onboard")
            }
            className="mt-3 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy
              ? "Opening Stripe…"
              : ready
              ? "Open my Stripe payouts"
              : payouts.connected
              ? "Finish payout setup"
              : "Set up payouts with Stripe"}
          </button>
        </div>
      )}
      {notice && dash?.referral_link && <p className="mt-3 text-sm text-emerald-200">{notice}</p>}
    </div>
  );
}
