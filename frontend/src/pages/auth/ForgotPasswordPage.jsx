import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthShell } from "../../components/ui/AuthShell.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";

const inputWrap =
  "mt-1.5 flex items-center gap-3 rounded-xl border border-white/15 bg-black/60 px-3.5 transition focus-within:border-emerald-400";
const inputEl =
  "h-11 w-full bg-transparent text-sm text-ivory placeholder:text-mist/50 focus:outline-none";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

const getPasswordStrength = (pw = "") => {
  if (!pw) return { score: 0, label: "" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] || "Weak" };
};

export const ForgotPasswordPage = () => {
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectTo = searchParams.get("redirect") || "/account";

  const [step, setStep] = useState(1); // 1: email, 2: otp, 3: new password
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await api.requestPasswordReset(email.trim());
      success(res.data?.message || "Verification code sent to your email");
      setStep(2);
      setOtp("");
      setCooldown(30);
    } catch (err) {
      setErrorMsg(err.message || "Unable to send verification code");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await api.verifyPasswordResetOtp(email.trim(), otp.trim());
      setResetToken(res.data?.resetToken || "");
      success("Code verified. Set your new password.");
      setStep(3);
    } catch (err) {
      setErrorMsg(err.message || "Invalid or expired verification code");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match");
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      await api.resetPassword({
        email: email.trim(),
        resetToken,
        newPassword,
      });
      success("Password updated! Sign in with your new password.");
      const params = new URLSearchParams();
      params.set("email", email.trim());
      if (redirectTo && redirectTo !== "/account") params.set("redirect", redirectTo);
      navigate(`/login?${params.toString()}`, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Unable to update password");
    } finally {
      setSubmitting(false);
    }
  };

  const loginLink =
    redirectTo && redirectTo !== "/account"
      ? `/login?redirect=${encodeURIComponent(redirectTo)}`
      : "/login";

  return (
    <AuthShell
      mode="login"
      redirectTo={redirectTo}
      heroTitle="Recover Access In Minutes."
      heroCopy="We verify your email with a one-time 6-digit code before letting you update your account password."
    >
      <Link
        to={loginLink}
        className={`inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-mist uppercase transition hover:text-white ${focusRing}`}
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
      </Link>

      {/* 3-step progress strip */}
      <div className="mt-5 grid grid-cols-3 gap-2" aria-label="Reset progress">
        {[
          { num: 1, label: "Email" },
          { num: 2, label: "Verify OTP" },
          { num: 3, label: "Password" },
        ].map((item) => {
          const active = step >= item.num;
          return (
            <div key={item.num} className="space-y-1.5">
              <div
                className={`h-1 rounded-full transition-colors ${
                  active ? "bg-emerald-400" : "bg-white/12"
                }`}
              />
              <p
                className={`font-mono text-[10px] tracking-wider uppercase ${
                  step === item.num ? "text-emerald-300" : active ? "text-white" : "text-mist/60"
                }`}
              >
                0{item.num} {item.label}
              </p>
            </div>
          );
        })}
      </div>

      <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
        {step === 1 && "Reset Password"}
        {step === 2 && "Verify OTP"}
        {step === 3 && "New Password"}
      </h1>
      <p className="mt-2 text-sm text-mist">
        {step === 1 && "Enter your registered email to receive a 6-digit verification code."}
        {step === 2 && (
          <>
            Enter the 6-digit code sent to{" "}
            <span className="font-mono text-ivory">{email}</span>.
          </>
        )}
        {step === 3 && "Choose a strong password of at least 8 characters."}
      </p>

      {errorMsg && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-crimson/40 bg-crimson/10 px-4 py-2.5 text-xs font-medium text-crimson"
        >
          {errorMsg}
        </p>
      )}

      {step === 1 && (
        <form onSubmit={handleRequestOtp} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="reset-email"
              className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
            >
              Email Address
            </label>
            <div className={inputWrap}>
              <Mail className="h-4 w-4 shrink-0 text-mist" aria-hidden />
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={inputEl}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200 disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
          >
            {submitting ? "Sending Code..." : "Send OTP Code"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="reset-otp"
                className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
              >
                6-Digit OTP Code
              </label>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setErrorMsg("");
                }}
                className="font-mono text-[10px] text-mist underline underline-offset-4 hover:text-white"
              >
                Change email
              </button>
            </div>
            <div className={inputWrap}>
              <KeyRound className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                autoComplete="one-time-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className={`${inputEl} font-mono text-lg tracking-[0.3em]`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className={`flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
          >
            {submitting ? "Verifying..." : "Verify Code"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>

          <div className="text-center">
            <button
              type="button"
              disabled={submitting || cooldown > 0}
              onClick={handleRequestOtp}
              className="font-mono text-[11px] text-emerald-300 underline underline-offset-4 hover:text-white disabled:text-mist/50 disabled:no-underline"
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend verification code"}
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="reset-new-password"
                className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
              >
                New Password
              </label>
              {strength.label && (
                <span
                  className={`font-mono text-[10px] font-semibold uppercase ${
                    strength.score >= 3 ? "text-emerald-300" : "text-mist"
                  }`}
                >
                  {strength.label}
                </span>
              )}
            </div>
            <div className={inputWrap}>
              <Lock className="h-4 w-4 shrink-0 text-mist" aria-hidden />
              <input
                id="reset-new-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={inputEl}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className={`rounded-lg p-1.5 text-mist transition hover:text-ivory ${focusRing}`}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {newPassword && (
              <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={`h-1 rounded-full transition-colors ${
                      strength.score >= bar
                        ? strength.score >= 3
                          ? "bg-emerald-400"
                          : "bg-white/75"
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
            >
              Confirm Password
            </label>
            <div className={inputWrap}>
              <Lock className="h-4 w-4 shrink-0 text-mist" aria-hidden />
              <input
                id="reset-confirm-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className={inputEl}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200 disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
          >
            {submitting ? "Updating Password..." : "Update Password"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      )}
    </AuthShell>
  );
};
