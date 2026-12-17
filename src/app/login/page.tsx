"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "otp" | "forgot" | "reset" | "code-login" | "code-verify" | "totp">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("twofactor") === "1" && mode === "signin") {
    setTimeout(() => setMode("totp"), 0);
  }

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await authClient.signUp.email({ name, email, password });
    setBusy(false);
    if (error) {
      setError(error.message || "হিসাব খোলা যায়নি, আবার চেষ্টা করো।");
      return;
    }
    setNotice("তোমার ইমেইলে ৬ সংখ্যার কোড পাঠানো হয়েছে। কোডটা বসালেই হিসাব চালু হবে।");
    setMode("otp");
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await authClient.emailOtp.verifyEmail({ email, otp });
    setBusy(false);
    if (error) {
      setError(error.message || "কোডটা ঠিক হয়নি, আবার দেখে বসাও।");
      return;
    }
    router.push("/");
  }

  async function resendOtp() {
    setBusy(true); setError("");
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
    setBusy(false);
    if (error) setError(error.message || "কোড পাঠানো যায়নি, একটু পরে চেষ্টা করো।");
    else setNotice("নতুন কোড পাঠানো হয়েছে, ইমেইল দেখো।");
  }

  async function forgot(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await authClient.emailOtp.requestPasswordReset({ email });
    setBusy(false);
    if (error) {
      setError(error.message || "কোড পাঠানো যায়নি, ইমেইলটা মিলিয়ে দেখো।");
      return;
    }
    setNotice("তোমার ইমেইলে ৬ সংখ্যার কোড পাঠানো হয়েছে। কোড আর নতুন গোপন শব্দ বসাও।");
    setMode("reset");
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await authClient.emailOtp.resetPassword({ email, otp, password });
    setBusy(false);
    if (error) {
      setError(error.message || "কোডটা ঠিক হয়নি, আবার দেখে বসাও।");
      return;
    }
    setNotice("গোপন শব্দ বদলে গেছে। এখন নতুন গোপন শব্দ দিয়ে ঢোকো।");
    setPassword("");
    setOtp("");
    setMode("signin");
  }

  async function codeLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
    setBusy(false);
    if (error) {
      setError(error.message || "কোড পাঠানো যায়নি, ইমেইলটা মিলিয়ে দেখো।");
      return;
    }
    setNotice("তোমার ইমেইলে ৬ সংখ্যার কোড পাঠানো হয়েছে। কোডটা বসালেই ঢুকতে পারবে।");
    setMode("code-verify");
  }

  async function codeVerify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await (authClient.signIn as any).emailOtp({ email, otp });
    setBusy(false);
    if (error) {
      setError(error.message || "কোডটা ঠিক হয়নি, আবার দেখে বসাও।");
      return;
    }
    router.push("/");
  }

  async function totpVerify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await (authClient.twoFactor as any).verifyTotp({ code: otp });
    setBusy(false);
    if (error) { setError(error.message || "কোডটা ঠিক হয়নি, Authenticator অ্যাপ দেখে বসাও।"); return; }
    router.push("/");
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const { data, error } = await authClient.signIn.email({ email, password });
    setBusy(false);
    if (!error && (data as any)?.twoFactorRedirect) { setMode("totp"); return; }
    if (!error && typeof window !== "undefined" && localStorage.getItem("tiger-2step-email") === "on") {
      await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
      setNotice("দুই ধাপ চালু আছে — ইমেইলে কোড পাঠানো হয়েছে, কোডটা বসাও।");
      setMode("code-verify");
      return;
    }
    if (error) {
      if (/verif/i.test(error.message || "")) {
        setNotice("আগে ইমেইলের কোড দিয়ে হিসাব চালু করো।");
        setMode("otp");
        return;
      }
      setError(error.message || "ঢোকা যায়নি, ইমেইল আর গোপন শব্দ মিলিয়ে দেখো।");
      return;
    }
    router.push("/");
  }

  async function google() {
    setBusy(true); setError("");
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
    if (error) {
      setBusy(false);
      setError("Google দিয়ে ঢোকা এখনো চালু হয়নি। ইমেইল দিয়ে ঢোকো।");
    }
  }

  const inputCls =
    "w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-orange-400 dark:border-orange-900 dark:bg-[#1a1206]";

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-orange-100 bg-white p-7 shadow-xl dark:border-orange-900/40 dark:bg-[#1c1207]">
        <div className="text-center">
          <p className="text-5xl">🐯</p>
          <h1 className="mt-2 text-3xl font-black">Tiger <span className="neon-text">AI</span></h1>
          <p className="mt-1 text-sm font-semibold text-slate-500">Made in Bangladesh 🇧🇩</p>
          <p className="text-xs font-bold text-neon-700 dark:text-neon-400">Developer: Md Ifti Araf Prince</p>
        </div>

        <button onClick={google} disabled={busy} className="btn-ghost-neon mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-orange-200 px-4 py-3 font-semibold dark:border-orange-800 disabled:opacity-50">
          <span className="font-black">G</span> Google দিয়ে ঢোকো
        </button>
        <p className="my-4 text-center text-xs text-slate-400">— অথবা ইমেইল দিয়ে —</p>

        {mode !== "otp" && mode !== "forgot" && mode !== "reset" && mode !== "code-login" && mode !== "code-verify" && mode !== "totp" && (
          <div className="mb-4 flex rounded-full bg-orange-50 p-1 dark:bg-orange-950/40">
            <button onClick={() => setMode("signin")} className={`flex-1 rounded-full py-2 text-sm font-semibold ${mode === "signin" ? "btn-neon text-white" : ""}`}>ঢোকো</button>
            <button onClick={() => setMode("signup")} className={`flex-1 rounded-full py-2 text-sm font-semibold ${mode === "signup" ? "btn-neon text-white" : ""}`}>হিসাব খোলো</button>
          </div>
        )}

        {notice && <p className="mb-3 rounded-2xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700 dark:bg-green-950/40 dark:text-green-300">{notice}</p>}
        {error && <p className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600 dark:bg-red-950/40">{error}</p>}

        {mode === "totp" ? (
          <form onSubmit={totpVerify} className="space-y-3">
            <p className="text-center text-sm text-slate-500">🔐 Google Authenticator অ্যাপের ৬ সংখ্যার কোডটা বসাও</p>
            <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="৬ সংখ্যার কোড" className={`${inputCls} text-center text-2xl font-black tracking-[0.4em]`} required />
            <button disabled={busy || otp.length !== 6} className="btn-neon w-full rounded-full px-4 py-3 font-bold text-white disabled:opacity-50">
              {busy ? "দেখছি…" : "কোড বসিয়ে ঢোকো"}
            </button>
          </form>
        ) : mode === "code-login" ? (
          <form onSubmit={codeLogin} className="space-y-3">
            <p className="text-center text-sm text-slate-500">🔐 দুই ধাপে ঢোকো — ইমেইল দাও, কোড পাঠাচ্ছি।</p>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ইমেইল" className={inputCls} required />
            <button disabled={busy} className="btn-neon w-full rounded-full px-4 py-3 font-bold text-white disabled:opacity-50">
              {busy ? "পাঠাচ্ছি…" : "ইমেইলে কোড পাঠাও"}
            </button>
            <button type="button" onClick={() => setMode("signin")} className="w-full text-sm font-semibold text-neon-700 dark:text-neon-400">ফিরে যাও</button>
          </form>
        ) : mode === "code-verify" ? (
          <form onSubmit={codeVerify} className="space-y-3">
            <p className="text-center text-sm text-slate-500">{email} — এই ইমেইলে যাওয়া কোডটা বসাও</p>
            <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="৬ সংখ্যার কোড" className={`${inputCls} text-center text-2xl font-black tracking-[0.4em]`} required />
            <button disabled={busy || otp.length !== 6} className="btn-neon w-full rounded-full px-4 py-3 font-bold text-white disabled:opacity-50">
              {busy ? "দেখছি…" : "কোড বসিয়ে ঢোকো"}
            </button>
          </form>
        ) : mode === "forgot" ? (
          <form onSubmit={forgot} className="space-y-3">
            <p className="text-center text-sm text-slate-500">গোপন শব্দ ভুলে গেছ? ইমেইল দাও, কোড পাঠাচ্ছি।</p>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ইমেইল" className={inputCls} required />
            <button disabled={busy} className="btn-neon w-full rounded-full px-4 py-3 font-bold text-white disabled:opacity-50">
              {busy ? "পাঠাচ্ছি…" : "কোড পাঠাও"}
            </button>
            <button type="button" onClick={() => setMode("signin")} className="w-full text-sm font-semibold text-neon-700 dark:text-neon-400">ফিরে যাও</button>
          </form>
        ) : mode === "reset" ? (
          <form onSubmit={reset} className="space-y-3">
            <p className="text-center text-sm text-slate-500">{email} — এই ইমেইলে যাওয়া কোডটা বসাও</p>
            <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="৬ সংখ্যার কোড" className={`${inputCls} text-center text-2xl font-black tracking-[0.4em]`} required />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="নতুন গোপন শব্দ (কমপক্ষে ৬ অক্ষর)" className={inputCls} required minLength={6} />
            <button disabled={busy || otp.length !== 6} className="btn-neon w-full rounded-full px-4 py-3 font-bold text-white disabled:opacity-50">
              {busy ? "বদলাচ্ছি…" : "নতুন গোপন শব্দ বসাও"}
            </button>
          </form>
        ) : mode === "otp" ? (
          <form onSubmit={verifyOtp} className="space-y-3">
            <p className="text-center text-sm text-slate-500">{email} — এই ইমেইলে যাওয়া কোডটা বসাও</p>
            <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="৬ সংখ্যার কোড" className={`${inputCls} text-center text-2xl font-black tracking-[0.4em]`} required />
            <button disabled={busy || otp.length !== 6} className="btn-neon w-full rounded-full px-4 py-3 font-bold text-white disabled:opacity-50">
              {busy ? "দেখছি…" : "কোড বসিয়ে হিসাব চালু করো"}
            </button>
            <button type="button" onClick={resendOtp} disabled={busy} className="w-full text-sm font-semibold text-neon-700 dark:text-neon-400">
              কোড আসেনি? আবার পাঠাও
            </button>
          </form>
        ) : (
          <form onSubmit={mode === "signup" ? signUp : signIn} className="space-y-3">
            {mode === "signup" && (
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="তোমার নাম" className={inputCls} required />
            )}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ইমেইল" className={inputCls} required />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="গোপন শব্দ (কমপক্ষে ৬ অক্ষর)" className={inputCls} required minLength={6} />
            <button disabled={busy} className="btn-neon w-full rounded-full px-4 py-3 font-bold text-white disabled:opacity-50">
              {busy ? "একটু দাঁড়াও…" : mode === "signup" ? "হিসাব খোলো, কোড পাঠাও" : "ঢোকো"}
            </button>
            {mode === "signin" && typeof window !== "undefined" && localStorage.getItem("tiger-passkey-on") === "on" && (
              <button type="button" onClick={async () => { setBusy(true); setError(""); const { error } = await (authClient.signIn as any).passkey(); setBusy(false); if (error) setError("মুখ/আঙুল মেলেনি। আগে ঢুকে নিরাপত্তা থেকে চালু করতে হবে।"); else router.push("/"); }} className="w-full rounded-full border border-orange-200 px-4 py-2.5 font-bold dark:border-orange-800">
                👁️ মুখ / আঙুল দিয়ে ঢোকো
              </button>
            )}
            {mode === "signin" && typeof window !== "undefined" && localStorage.getItem("tiger-2step-email") === "on" && (
              <button type="button" onClick={() => setMode("code-login")} className="w-full rounded-full border border-orange-200 px-4 py-2.5 font-bold dark:border-orange-800">
                🔐 ইমেইল কোডে ঢোকো (দুই ধাপ)
              </button>
            )}
            {mode === "signin" && (
              <button type="button" onClick={() => setMode("forgot")} className="w-full text-sm font-semibold text-neon-700 dark:text-neon-400">
                গোপন শব্দ ভুলে গেছ?
              </button>
            )}
          </form>
        )}

        <a href="/" className="mt-5 block text-center text-sm font-semibold text-slate-500">← ফিরে যাও</a>
      </div>
    </main>
  );
}
