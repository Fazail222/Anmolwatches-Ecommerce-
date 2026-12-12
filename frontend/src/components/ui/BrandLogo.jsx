export const BrandMark = ({ className = "h-10 w-10" }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Outer emerald bezel & fine inner chapter ring */}
    <circle cx="60" cy="60" r="55" stroke="#10b981" strokeWidth="2.4" />
    <circle cx="60" cy="60" r="49" stroke="#10b981" strokeOpacity="0.45" strokeWidth="1" />

    {/* Cardinal dial ticks (12, 3, 6, 9) */}
    <line x1="60" y1="7" x2="60" y2="15" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="113" y1="60" x2="105" y2="60" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="60" y1="113" x2="60" y2="105" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="7" y1="60" x2="15" y2="60" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />

    {/* Centered high-contrast serif 'A' */}
    <text
      x="60"
      y="84"
      textAnchor="middle"
      fill="#ffffff"
      fontFamily="'Cormorant Garamond', Georgia, serif"
      fontSize="74"
      fontWeight="600"
    >
      A
    </text>

    {/* Emerald watch hands & center pinion over the crossbar */}
    <line x1="60" y1="72" x2="46" y2="62" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="60" y1="72" x2="81" y2="57" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="60" cy="72" r="3.4" fill="#10b981" />
  </svg>
);

export const BrandLogo = ({
  variant = "horizontal",
  markClassName = "h-10 w-10",
  className = "",
}) => {
  if (variant === "stacked") {
    return (
      <div className={`inline-flex flex-col items-center text-center ${className}`}>
        <BrandMark className={markClassName} />
        <span className="mt-3 font-serif text-xl font-semibold tracking-[0.38em] text-white uppercase sm:text-2xl">
          ANMOL
        </span>
        <span className="mt-1.5 flex items-center gap-3 font-sans text-[10px] font-medium tracking-[0.42em] text-emerald-400 uppercase">
          <span className="h-px w-6 bg-emerald-400/70" aria-hidden="true" />
          WATCHES
          <span className="h-px w-6 bg-emerald-400/70" aria-hidden="true" />
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-3 ${className}`}>
      <BrandMark className={markClassName} />
      <div className="min-w-0 leading-none">
        <span className="block truncate font-serif text-sm font-semibold tracking-[0.2em] text-white uppercase sm:text-lg sm:tracking-[0.26em]">
          ANMOL
        </span>
        <span className="mt-1 flex items-center gap-1.5 font-sans text-[8px] font-semibold tracking-[0.28em] text-emerald-400 uppercase sm:text-[9px] sm:tracking-[0.36em]">
          <span className="hidden h-px w-2.5 bg-emerald-400/70 sm:block" aria-hidden="true" />
          WATCHES
          <span className="hidden h-px w-2.5 bg-emerald-400/70 sm:block" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
};
