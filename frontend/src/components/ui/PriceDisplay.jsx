import { formatPKR } from "../../utils/format.js";

export const PriceDisplay = ({ price, salePrice, size = "md", className = "" }) => {
  const hasDiscount =
    salePrice !== null && salePrice !== undefined && Number(salePrice) < Number(price);

  const discountPercent = hasDiscount
    ? Math.round(((price - salePrice) / price) * 100)
    : 0;

  const sizes = {
    sm: "text-sm",
    md: "text-base sm:text-lg",
    lg: "text-2xl sm:text-3xl",
  };

  return (
    <div className={`flex flex-wrap items-baseline gap-2 font-mono tabular-nums ${className}`}>
      <span className={`font-semibold text-gold-light ${sizes[size] || sizes.md}`}>
        {formatPKR(hasDiscount ? salePrice : price)}
      </span>
      {hasDiscount && (
        <>
          <span className="text-xs text-mist/70 line-through sm:text-sm">
            {formatPKR(price)}
          </span>
          {discountPercent > 0 && (
            <span className="rounded-full bg-emerald-dial/40 px-2 py-0.5 text-[11px] font-medium text-emerald-glow border border-emerald-glow/30">
              -{discountPercent}%
            </span>
          )}
        </>
      )}
    </div>
  );
};
