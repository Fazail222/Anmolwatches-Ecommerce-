import { ORDER_STATUS_META, PAYMENT_STATUS_META } from "../../utils/format.js";

const TONES = {
  amber: "border-amber-brass/40 bg-amber-brass/15 text-amber-brass",
  gold: "border-gold/40 bg-gold/15 text-gold-light",
  emerald: "border-emerald-glow/40 bg-emerald-dial/35 text-emerald-glow",
  crimson: "border-crimson/40 bg-crimson/15 text-crimson",
  neutral: "border-white/15 bg-white/5 text-mist",
};

export const StatusBadge = ({ status, type = "order" }) => {
  const map = type === "payment" ? PAYMENT_STATUS_META : ORDER_STATUS_META;
  const meta = map[status] || { label: status || "Unknown", tone: "neutral" };
  const toneClass = TONES[meta.tone] || TONES.neutral;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${toneClass}`}
    >
      {meta.label}
    </span>
  );
};
