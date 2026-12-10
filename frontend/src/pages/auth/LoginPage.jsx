import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LiquidDial } from "../../components/ui/LiquidDial.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useToast } from "../../hooks/useToast.js";

const field =
  "w-full border-b border-white/20 bg-transparent py-3 text-base text-ivory placeholder:text-mist/60 transition focus:border-gold focus:outline-none";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light";

export const LoginPage = () => {
  const { loginCustomer } = useAuth();
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectTo = searchParams.get("redirect") || "/account";

  const [form, setForm] = useState({ email: "", password: "" });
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

  return (
    <PageTransition className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-2">
      {/* Brand side: the same liquid dial as the home page */}
      <div className="relative hidden overflow-hidden border-r border-white/10 lg:block">
        <LiquidDial />
        <div className="pointer-events-none relative z-10 p-14">
          <p className="max-w-[14ch] font-serif text-5xl leading-[1.05] font-medium text-ivory">
            Your orders, in one place.
          </p>
          <p className="mt-5 max-w-xs text-base leading-relaxed text-mist">
            Track deliveries, reorder straps and keep your address saved for faster checkout.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-14 sm:px-8">
        <div className="w-full max-w-sm">
          <h1 className="font-serif text-4xl font-medium text-ivory">Sign in</h1>
          <p className="mt-2 text-base text-mist">Use the email you ordered with.</p>

          {errorMsg && (
            <p role="alert" className="mt-6 border-l-2 border-crimson py-1 pl-4 text-sm text-crimson">
              {errorMsg}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-7">
            <div>
              <label htmlFor="login-email" className="text-sm text-mist">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className={field}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="text-sm text-mist">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`${field} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={`absolute top-1/2 right-0 -translate-y-1/2 p-2 text-mist transition hover:text-ivory ${focusRing}`}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
            >
              {submitting ? "Signing in" : "Sign in"}
            </button>
          </form>

          <p className="mt-8 text-sm text-mist">
            No account yet?{" "}
            <Link
              to={`/register?redirect=${encodeURIComponent(redirectTo)}`}
              className={`text-gold-light underline underline-offset-4 ${focusRing}`}
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
};