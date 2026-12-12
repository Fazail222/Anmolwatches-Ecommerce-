import { motion } from "framer-motion";
import { Check, Eye, ShoppingBag } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../../hooks/useCart.js";
import { useToast } from "../../hooks/useToast.js";
import { PriceDisplay } from "../ui/PriceDisplay.jsx";
import { StockBadge } from "../ui/StockBadge.jsx";

export const ProductCard = ({ product, index = 0 }) => {
  const { addItem } = useCart();
  const { success } = useToast();

  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const [added, setAdded] = useState(false);

  const primaryImage = product.images?.[0];
  const secondaryImage = product.images?.[1];
  const isOutOfStock = Number(product.stock ?? 0) <= 0;
  const hasSale =
    product.salePrice != null &&
    Number(product.salePrice) > 0 &&
    Number(product.salePrice) < Number(product.price);

  const specItems = [
    product.caseDiameter ? `${product.caseDiameter}mm` : null,
    product.movement,
    product.strapMaterial,
  ].filter(Boolean);

  const handlePointerMove = useCallback((e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotateX = (0.5 - py) * 9;
    const rotateY = (px - 0.5) * 10;

    el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;

    if (glareRef.current) {
      glareRef.current.style.opacity = "1";
      glareRef.current.style.background = `radial-gradient(280px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(245, 224, 150, 0.16), rgba(212, 175, 55, 0.04) 45%, transparent 75%)`;
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = cardRef.current;
    if (el) {
      el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  }, []);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addItem(product, 1);
    success(`${product.name} added to your bag`);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.48, delay: Math.min(index * 0.06, 0.28), ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      <article
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ transformStyle: "preserve-3d" }}
        className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#131313] to-[#070707] shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform hover:border-emerald-400/45 hover:shadow-[0_24px_48px_rgba(0,0,0,0.78),0_0_26px_rgba(52,211,153,0.1)]"
      >
        {/* Sapphire crystal specular glare overlay */}
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-200"
        />

        {/* Top hairline gold accent on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 z-20 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        <Link
          to={`/product/${product.slug}`}
          className="relative block aspect-[4/5] overflow-hidden bg-obsidian"
        >
          {primaryImage?.url ? (
            <>
              <img
                src={primaryImage.url}
                alt={primaryImage.alt || product.name}
                loading="lazy"
                className={`h-full w-full object-cover transition duration-700 ease-out ${
                  secondaryImage?.url
                    ? "group-hover:scale-105 group-hover:opacity-0"
                    : "group-hover:scale-108"
                }`}
              />
              {secondaryImage?.url && (
                <img
                  src={secondaryImage.url}
                  alt={secondaryImage.alt || `${product.name} alternate view`}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full scale-105 object-cover opacity-0 transition duration-700 ease-out group-hover:scale-100 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-mist">
              <span className="h-10 w-10 rounded-full border border-amber-300/25 bg-amber-300/5" />
              <span>Image Coming Soon</span>
            </div>
          )}

          {/* Vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/15 to-transparent opacity-85" />

          {/* Top badges */}
          <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
            {product.isFeatured && (
              <span className="rounded-full border border-white/25 bg-obsidian/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-ivory uppercase backdrop-blur-md">
                Featured
              </span>
            )}
            {hasSale && (
              <span className="rounded-full border border-white/25 bg-obsidian/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-ivory uppercase backdrop-blur-md">
                Offer
              </span>
            )}
          </div>

          {/* Bottom stock & quick inspect */}
          <div className="absolute right-3 bottom-3 left-3 z-10 flex items-center justify-between gap-2">
            <StockBadge stock={product.stock} />
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 translate-y-1 items-center justify-center rounded-full border border-amber-200/25 bg-obsidian/85 text-ivory opacity-0 backdrop-blur-md transition duration-200 group-hover:translate-y-0 group-hover:border-gold/50 group-hover:text-gold-light group-hover:opacity-100"
            >
              <Eye className="h-4 w-4" />
            </span>
          </div>
        </Link>

        <div className="relative z-10 flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.14em] text-mist uppercase">
            <span className="truncate">{product.brand || product.category?.name || "Timepiece"}</span>
            {product.sku && <span className="shrink-0 font-mono text-mist/55">{product.sku}</span>}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="mt-1.5 line-clamp-2 font-serif text-lg leading-snug font-semibold text-ivory transition group-hover:text-gold-light"
          >
            {product.name}
          </Link>

          {specItems.length > 0 && (
            <p className="mt-1.5 truncate text-xs text-mist/75">
              {specItems.join(" · ")}
            </p>
          )}

          <div className="mt-auto pt-3.5">
            <div className="flex items-baseline justify-between gap-2 border-t border-white/10 pt-3">
              <PriceDisplay price={product.price} salePrice={product.salePrice} size="md" />
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleQuickAdd}
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full border px-3 py-2.5 font-mono text-[11px] font-semibold tracking-[0.14em] uppercase transition duration-200 ${
                added
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                  : "border-white/20 bg-white/[0.04] text-ivory hover:border-white hover:bg-white hover:text-neutral-950"
              } disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/5 disabled:text-mist/50`}
            >
              {isOutOfStock ? (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Sold Out
                </>
              ) : added ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Added to Bag
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Add to Bag
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    </motion.div>
  );
};