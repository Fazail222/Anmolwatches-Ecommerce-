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

export const RegisterPage = () => {
  const { registerCustomer } = useAuth();
  const { success } = useToast();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectTo = searchParams.get("redirect") || "/account";

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setFieldErrors({});
    try {
      await registerCustomer(form);
      success("Account created");
      navigate(redirectTo, { replace: true });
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

  return (
    <PageTransition className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-2">
      {/* Brand side: matching the login page */}
      <div className="relative hidden overflow-hidden border-r border-white/10 lg:block">
        <LiquidDial />
        <div className="pointer-events-none relative z-10 p-14">
          <p className="max-w-[14ch] font-serif text-5xl leading-[1.05] font-medium text-ivory">
            Built to last, kept in one place.
          </p>
          <p className="mt-5 max-w-xs text-base leading-relaxed text-mist">
            Create an account to track shipments, save delivery addresses and manage your timepieces.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-14 sm:px-8">
        <div className="w-full max-w-sm">
          <h1 className="font-serif text-4xl font-medium text-ivory">Create account</h1>
          <p className="mt-2 text-base text-mist">Save your details for faster checkout.</p>

          {errorMsg && (
            <p role="alert" className="mt-6 border-l-2 border-crimson py-1 pl-4 text-sm text-crimson">
              {errorMsg}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div>
              <label htmlFor="register-name" className="text-sm text-mist">
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                required
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Bilal Ahmed"
                className={field}
              />
              {fieldErrors.name && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="register-email" className="text-sm text-mist">
                Email
              </label>
              <input
                id="register-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className={field}
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="register-phone" className="text-sm text-mist">
                Phone <span className="text-mist/60">(optional)</span>
              </label>
              <input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="03001234567"
                className={field}
              />
              {fieldErrors.phone && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="register-password" className="text-sm text-mist">
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters"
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
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-crimson">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
            >
              {submitting ? "Creating account" : "Create account"}
            </button>
          </form>

          <p className="mt-8 text-sm text-mist">
            Already have an account?{" "}
            <Link
              to={`/login?redirect=${encodeURIComponent(redirectTo)}`}
              className={`text-gold-light underline underline-offset-4 ${focusRing}`}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
};