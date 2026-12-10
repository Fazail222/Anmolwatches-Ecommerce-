import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LiquidDial } from "../../components/ui/LiquidDial.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useToast } from "../../hooks/useToast.js";

const field =
  "w-full border-b border-white/20 bg-transparent py-3 text-base text-ivory placeholder:text-mist/60 transition focus:border-gold focus:outline-none";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light";

export const AdminLoginPage = () => {
  const { loginAdmin } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const pageRef = useRef(null);
  const [cursorPos, setCursorPos] = useState({ x: -999, y: -999 });
  const [cursorActive, setCursorActive] = useState(false);

  const handlePointerMove = useCallback((e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const rect = pageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setCursorActive(true);
  }, []);

  const handlePointerLeave = useCallback(() => {
    setCursorActive(false);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      await loginAdmin(form);
      success("Signed in to admin console");
      navigate("/admin", { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Invalid admin credentials");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={pageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative overflow-x-clip"
    >
      {/* Subtle gold spotlight reveal across the page */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300 motion-reduce:hidden"
        style={{
          opacity: cursorActive ? 1 : 0,
          background: `radial-gradient(520px circle at ${
            pageRef.current
              ? pageRef.current.getBoundingClientRect().left + cursorPos.x
              : cursorPos.x
          }px ${
            pageRef.current
              ? pageRef.current.getBoundingClientRect().top + cursorPos.y
              : cursorPos.y
          }px, rgba(212, 175, 55, 0.09), rgba(245, 224, 150, 0.03) 38%, transparent 70%)`,
        }}
      />

      <PageTransition className="relative z-10 grid min-h-[calc(100svh-4rem)] lg:grid-cols-2">
        {/* Brand side: matching the customer auth pages */}
        <div className="relative hidden overflow-hidden border-r border-white/10 lg:block">
          <LiquidDial />
          <div className="pointer-events-none relative z-10 p-14">
            <p className="max-w-[14ch] font-serif text-5xl leading-[1.05] font-medium text-ivory">
              Operations, in one place.
            </p>
            <p className="mt-5 max-w-xs text-base leading-relaxed text-mist">
              Manage catalog inventory, review incoming orders and oversee store settings.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center px-4 py-14 sm:px-8">
          <div className="w-full max-w-sm">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-gold uppercase">
              <ShieldCheck className="h-4 w-4" />
              Admin console
            </div>
            <h1 className="mt-2 font-serif text-4xl font-medium text-ivory">Sign in</h1>
            <p className="mt-2 text-base text-mist">Restricted to authorized store staff.</p>

            {errorMsg && (
              <p role="alert" className="mt-6 border-l-2 border-crimson py-1 pl-4 text-sm text-crimson">
                {errorMsg}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-7">
              <div>
                <label htmlFor="admin-login-email" className="text-sm text-mist">
                  Email
                </label>
                <input
                  id="admin-login-email"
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
                <label htmlFor="admin-login-password" className="text-sm text-mist">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-login-password"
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
              <Link
                to="/"
                className={`text-gold-light underline underline-offset-4 ${focusRing}`}
              >
                Return to storefront
              </Link>
            </p>
          </div>
        </div>
      </PageTransition>
    </div>
  );
};