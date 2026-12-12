import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useState } from "react";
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

export const LoginPage = () => {
  const { loginCustomer, loginWithGoogle } = useAuth();
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectTo = searchParams.get("redirect") || "/account";
  const initialEmail = searchParams.get("email") || "";

  const [form, setForm] = useState({ email: initialEmail, password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      await loginCustomer(form);
      success("Signed in");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Email or password is incorrect");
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
      mode="login"
      redirectTo={redirectTo}
      heroTitle="Your Orders, In One Place."
      heroCopy="Track courier dispatches, manage delivery addresses, and reorder your favourite timepieces with zero friction."
    >
      <h1 className="font-display text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl">
        Welcome Back
      </h1>
      <p className="mt-2 text-sm text-mist">
        Sign in with the email you use for orders.
      </p>

      {errorMsg && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-crimson/40 bg-crimson/10 px-4 py-2.5 text-xs font-medium text-crimson"
        >
          {errorMsg}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div>
          <label
            htmlFor="login-email"
            className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
          >
            Email Address
          </label>
          <div className={inputWrap}>
            <Mail className="h-4 w-4 shrink-0 text-mist" aria-hidden />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.com"
              className={inputEl}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase"
            >
              Password
            </label>
            <Link
              to={`/forgot-password${
                redirectTo && redirectTo !== "/account"
                  ? `?redirect=${encodeURIComponent(redirectTo)}`
                  : ""
              }`}
              className={`font-mono text-[10px] tracking-wider text-emerald-300 uppercase underline-offset-4 hover:underline ${focusRing}`}
            >
              Forgot password?
            </Link>
          </div>
          <div className={inputWrap}>
            <Lock className="h-4 w-4 shrink-0 text-mist" aria-hidden />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Enter your password"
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
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={`mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200 disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
        >
          {submitting ? "Signing In..." : "Sign In"}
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

      <p className="mt-7 border-t border-white/10 pt-5 text-center text-xs text-mist">
        New to Anmol Watches?{" "}
        <Link
          to={`/register?redirect=${encodeURIComponent(redirectTo)}`}
          className={`font-semibold text-white underline underline-offset-4 hover:text-emerald-300 ${focusRing}`}
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
};
