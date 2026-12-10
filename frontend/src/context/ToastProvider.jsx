import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { ToastContext } from "./contexts.js";

const TONE_STYLES = {
  success: {
    border: "border-emerald-glow/40",
    bg: "bg-charcoal/95",
    icon: CheckCircle2,
    iconColor: "text-emerald-glow",
  },
  error: {
    border: "border-crimson/50",
    bg: "bg-charcoal/95",
    icon: AlertCircle,
    iconColor: "text-crimson",
  },
  info: {
    border: "border-gold/40",
    bg: "bg-charcoal/95",
    icon: Info,
    iconColor: "text-gold",
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message, { title, tone = "info", duration = 4000 } = {}) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, title, tone }]);
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const value = useMemo(
    () => ({
      toast: pushToast,
      success: (msg, opts) => pushToast(msg, { ...opts, tone: "success" }),
      error: (msg, opts) => pushToast(msg, { ...opts, tone: "error" }),
      info: (msg, opts) => pushToast(msg, { ...opts, tone: "info" }),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const style = TONE_STYLES[t.tone] || TONE_STYLES.info;
            const Icon = style.icon;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.95 }}
                transition={{ duration: 0.22 }}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${style.border} ${style.bg} p-4 shadow-2xl shadow-black/60 backdrop-blur-xl`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
                <div className="min-w-0 flex-1">
                  {t.title && <p className="text-sm font-semibold text-ivory">{t.title}</p>}
                  <p className="text-sm text-mist">{t.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(t.id)}
                  aria-label="Close notification"
                  className="rounded-lg p-1 text-mist transition hover:bg-white/5 hover:text-ivory"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
