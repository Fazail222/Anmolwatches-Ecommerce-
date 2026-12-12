import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, Phone, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthShell } from "../../components/ui/AuthShell.jsx";
import { GoogleSignInButton } from "../../components/ui/GoogleSignInButton.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useToast } from "../../hooks/useToast.js";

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

export const RegisterPage = () => {
  const { registerCustomer, verifyRegistrationOtp, loginWithGoogle } = useAuth();
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectTo = searchParams.get("redirect") || "/account";

  const [step, setStep] = useState(1); // 1: account details, 2: verify email OTP
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setFieldErrors({});
    try {
      const res = await registerCustomer(form);
      success(res?.message || "Verification code sent to your email");
      setStep(2);
      setOtp("");
      setCooldown(30);
    } catch (err) {
      setErrorMsg(err.message || "Registration failed");
      if (Array.isArray(err.details)) {
        const mapped = {};
        for (const d of err.details) {
          if (d.field) mapped[d.field] = d.message;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      await verifyRegistrationOtp({ email: form.email.trim(), otp: otp.trim() });
      success("Email verified! Account created.");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Invalid or expired verification code");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      await loginWithGoogle(credential);
      success("Signed in with Google");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Google Sign-In failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      mode="register"
      redirectTo={redirectTo}
      heroTitle="Built To Last, Kept Together."
      heroCopy="Create your collector profile to save delivery addresses, monitor courier tracking, and check out faster."
    >
      {/* 2-step progress strip */}
      <div className="mb-5 grid grid-cols-2 gap-2" aria-label="Registration progress">
        {[
          { num: 1, label: "Details" },
          { num: 2, label: "Verify Email" },
        ].map((item) => {
          const active = step >= item.num;
          return (
            <div key={item.num} className="space-y-1.5">
              <div
                className={`h-1 rounded-full transition-colors ${
                  active ? "bg-emerald-400" : "bg-white/10"
                }`}
              />
              <p
                className={`font-mono text-[10px] tracking-[0.18em] uppercase ${
                  active ? "text-emerald-300" : "text-mist/60"
                }`}
              >
                {item.num}. {item.label}
              </p>
            </div>
          );
        })}
      </div>

      <h1 className="font-display text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
        {step === 1 ? "Create Account" : "Verify Email"}
      </h1>
      <p className="mt-2 text-sm text-mist">
        {step === 1
          ? "We'll send a 6-digit verification code to confirm your email address."
          : `Enter the 6-digit code sent to ${form.email.trim()} to activate your account.`}
      </p>

      {errorMsg && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-crimson/40 bg-crimson/10 px-4 py-2.5 text-xs font-medium text-crimson"
        >
          {errorMsg}
        </p>
      )}

      {step === 1 ? (
        <>
          <form onSubmit={handleRequestOtp} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
              >
                Full Name
              </label>
              <div className={inputWrap}>
                <User className="h-4 w-4 shrink-0 text-mist" aria-hidden />
                <input
                  id="register-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Bilal Ahmed"
                  className={inputEl}
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
              >
                Email Address
              </label>
              <div className={inputWrap}>
                <Mail className="h-4 w-4 shrink-0 text-mist" aria-hidden />
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                  className={inputEl}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-phone"
                className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
              >
                Phone <span className="text-mist/60">(Optional)</span>
              </label>
              <div className={inputWrap}>
                <Phone className="h-4 w-4 shrink-0 text-mist" aria-hidden />
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="03001234567"
                  className={inputEl}
                />
              </div>
              {fieldErrors.phone && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="register-password"
                  className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
                >
                  Password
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
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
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
              {form.password && (
                <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((stepIdx) => (
                    <span
                      key={stepIdx}
                      className={`h-1 rounded-full transition-colors ${
                        strength.score >= stepIdx
                          ? strength.score >= 3
                            ? "bg-emerald-400"
                            : "bg-white/75"
                          : "bg-white/10"
                      }`}
                    />
                  ))}
                </div>
              )}
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200 disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
            >
              {submitting ? "Sending Code..." : "Send Verification Code"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-white/30">
            <span className="h-px flex-1 bg-white/12" />
            <span className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase">Or</span>
            <span className="h-px flex-1 bg-white/12" />
          </div>

          <GoogleSignInButton
            disabled={submitting}
            onCredential={handleGoogleCredential}
            onError={(msg) => setErrorMsg(msg)}
          />
        </>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-7 space-y-5">
          <div>
            <label
              htmlFor="register-otp"
              className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
            >
              6-Digit Verification Code
            </label>
            <div className={inputWrap}>
              <KeyRound className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <input
                id="register-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={6}
                pattern="\d{6}"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className={`${inputEl} font-mono text-base tracking-[0.4em]`}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs text-mist">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setErrorMsg("");
                }}
                className={`inline-flex items-center gap-1 text-mist transition hover:text-white ${focusRing}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Edit details
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || submitting}
                onClick={() => handleRequestOtp()}
                className={`font-semibold text-emerald-300 transition hover:text-emerald-200 disabled:cursor-not-allowed disabled:text-mist/50 ${focusRing}`}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className={`flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
          >
            {submitting ? "Verifying..." : "Verify & Create Account"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      )}

      <p className="mt-7 border-t border-white/10 pt-5 text-center text-xs text-mist">
        Already have an account?{" "}
        <Link
          to={`/login?redirect=${encodeURIComponent(redirectTo)}`}
          className={`font-semibold text-white underline underline-offset-4 hover:text-emerald-300 ${focusRing}`}
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};
