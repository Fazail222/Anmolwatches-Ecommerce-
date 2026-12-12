export const StockBadge = ({ stock, threshold = 5 }) => {
  const count = Number(stock ?? 0);

  const label =
    count <= 0 ? "Out of Stock" : count <= threshold ? `Only ${count} left` : "In Stock";

  return (
    <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-ivory uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
      {label}
    </span>
  );
};
