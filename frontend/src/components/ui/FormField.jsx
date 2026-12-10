export const FormField = ({ label, error, hint, required = false, children, htmlFor }) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={htmlFor} className="block text-xs font-semibold tracking-wider text-mist uppercase">
        {label}
        {required && <span className="ml-1 text-gold">*</span>}
      </label>
    )}
    {children}
    {hint && !error && <p className="text-xs text-mist/70">{hint}</p>}
    {error && <p className="text-xs font-medium text-crimson">{error}</p>}
  </div>
);

export const inputClass =
  "w-full rounded-xl border border-white/12 bg-obsidian/80 px-3.5 py-2.5 text-sm text-ivory placeholder:text-mist/45 transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20";
