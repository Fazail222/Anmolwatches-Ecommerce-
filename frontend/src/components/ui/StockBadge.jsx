export const StockBadge = ({ stock, threshold = 5 }) => {
  const count = Number(stock ?? 0);

  if (count <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-crimson/40 bg-crimson/15 px-2.5 py-0.5 text-xs font-medium text-crimson">
        <span className="h-1.5 w-1.5 rounded-full bg-crimson" />
        Out of Stock
      </span>
    );
  }

  if (count <= threshold) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-brass/40 bg-amber-brass/15 px-2.5 py-0.5 text-xs font-medium text-amber-brass">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-brass" />
        Only {count} left
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/35 bg-emerald-dial/30 px-2.5 py-0.5 text-xs font-medium text-emerald-glow">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-glow" />
      In Stock
    </span>
  );
};
