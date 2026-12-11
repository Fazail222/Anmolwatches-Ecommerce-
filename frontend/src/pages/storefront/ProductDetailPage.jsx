import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { PriceDisplay } from "../../components/ui/PriceDisplay.jsx";
import { StockBadge } from "../../components/ui/StockBadge.jsx";
import { WhatsAppButton } from "../../components/ui/WhatsAppButton.jsx";
import { useCart } from "../../hooks/useCart.js";
import { useSettings } from "../../hooks/useSettings.js";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";

const SPEC_LABELS = [
  ["movement", "Movement"],
  ["caseSize", "Case size"],
  ["caseMaterial", "Case material"],
  ["dialColor", "Dial color"],
  ["strapMaterial", "Strap material"],
  ["waterResistance", "Water resistance"],
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

/* Accepts images as strings or as { url, alt } objects. */
const normalizeImages = (images = [], name) =>
  images
    .map((img, i) =>
      typeof img === "string"
        ? { url: img, alt: `${name}, view ${i + 1}` }
        : { url: img?.url || img?.src, alt: img?.alt || `${name}, view ${i + 1}` }
    )
    .filter((img) => img.url);

/* ------------------------------------------------------------------ */
/* Gallery with arrows, keyboard, swipe and thumbnails                */
/* ------------------------------------------------------------------ */

const ArrowButton = ({ direction, onClick, label }) => {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-obsidian/70 text-ivory backdrop-blur-md transition hover:border-gold/60 hover:text-gold active:scale-95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 ${
        direction === "prev" ? "left-3" : "right-3"
      } ${focusRing}`}
    >
      <Icon className="h-5 w-5" aria-hidden />
    </button>
  );
};

const Gallery = ({ images, productName }) => {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStart = useRef(null);
  const thumbsRef = useRef(null);
  const count = images.length;

  useEffect(() => setIndex(0), [images]);

  const go = useCallback(
    (step) => {
      if (count < 2) return;
      setDirection(step);
      setIndex((i) => (i + step + count) % count);
    },
    [count]
  );

  const jump = (i) => {
    setDirection(i > index ? 1 : -1);
    setIndex(i);
  };

  // Keep the active thumbnail visible in the strip.
  useEffect(() => {
    thumbsRef.current
      ?.querySelector(`[data-thumb="${index}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [index]);

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  };

  const onTouchStart = (e) => (touchStart.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchStart.current == null) return;
    const delta = e.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
    touchStart.current = null;
  };

  if (!count) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-3xl border border-white/10 bg-charcoal text-sm text-mist">
        Photos coming soon
      </div>
    );
  }

  const current = images[index];

  return (
    <div>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={`${productName} photos`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={`group relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-charcoal ${focusRing}`}
      >
        <img
          key={current.url}
          src={current.url}
          alt={current.alt}
          className="pdp-slide h-full w-full object-cover"
          style={{ "--pdp-from": `${direction * 24}px` }}
          draggable={false}
        />

        {count > 1 && (
          <>
            <ArrowButton direction="prev" onClick={() => go(-1)} label="Previous photo" />
            <ArrowButton direction="next" onClick={() => go(1)} label="Next photo" />
            <p
              aria-live="polite"
              className="absolute bottom-3 right-3 rounded-full bg-obsidian/70 px-3 py-1 text-xs text-ivory backdrop-blur-md"
            >
              {index + 1} / {count}
            </p>
            {/* Progress dots on mobile */}
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 sm:hidden" aria-hidden>
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === index ? "w-5 bg-gold" : "w-1.5 bg-white/40"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {count > 1 && (
        <div ref={thumbsRef} className="mt-4 hidden gap-3 overflow-x-auto pb-1 sm:flex">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              data-thumb={i}
              onClick={() => jump(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                i === index ? "border-gold" : "border-transparent opacity-60 hover:opacity-100"
              } ${focusRing}`}
            >
              <img src={img.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const STYLES = `
  @keyframes pdp-slide-in {
    from { opacity: 0; transform: translateX(var(--pdp-from, 0)); }
    to   { opacity: 1; transform: none; }
  }
  .pdp-slide { animation: pdp-slide-in 380ms cubic-bezier(.2,.7,.2,1) both; }
  @media (prefers-reduced-motion: reduce) { .pdp-slide { animation: none; } }
`;

export const ProductDetailPage = () => {
  const { slug } = useParams();
  const { settings } = useSettings();
  const { addItem } = useCart();
  const { success } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const buyRowRef = useRef(null);

  useEffect(() => {
    let active = true;
    const previousTitle = document.title;
    const loadProduct = async () => {
      setLoading(true);
      setErrorMsg("");
      setQty(1);
      try {
        const res = await api.getPublicProductBySlug(slug);
        if (!active) return;
        setProduct(res.data);
        const name = res.data?.seo?.title || res.data?.name;
        if (name) document.title = `${name} — ${settings.storeName}`;
      } catch (err) {
        if (!active) return;
        setProduct(null);
        setErrorMsg(err.message || "We couldn’t find this watch.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
      document.title = previousTitle;
    };
  }, [slug, settings.storeName]);

  // Show the mobile buy bar once the main Add to bag row scrolls out of view.
  useEffect(() => {
    const el = buyRowRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product]);

  useEffect(() => {
    if (!justAdded) return;
    const t = setTimeout(() => setJustAdded(false), 2000);
    return () => clearTimeout(t);
  }, [justAdded]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading watch">
        <div className="skeleton-shimmer mb-8 h-4 w-56 rounded" />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div>
            <div className="skeleton-shimmer aspect-square rounded-3xl" />
            <div className="mt-4 hidden gap-3 sm:flex">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-20 w-20 rounded-xl" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="skeleton-shimmer h-5 w-1/3 rounded" />
            <div className="skeleton-shimmer h-12 w-3/4 rounded" />
            <div className="skeleton-shimmer h-8 w-1/3 rounded" />
            <div className="skeleton-shimmer h-24 w-full rounded-2xl" />
            <div className="skeleton-shimmer h-14 w-full rounded-xl" />
            <div className="skeleton-shimmer h-40 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !product) {
    return (
      <PageTransition className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-ivory">Watch not found</h1>
        <p className="mt-3 text-sm text-mist">
          {errorMsg || "This watch may have sold out or been moved."} Browse the collection to find something similar.
        </p>
        <Link
          to="/shop"
          className={`group mt-8 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-obsidian transition hover:brightness-105 ${focusRing}`}
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
          Back to collection
        </Link>
      </PageTransition>
    );
  }

  const images = normalizeImages(product.images, product.name);
  const maxOrderable = Math.min(10, Math.max(0, product.stock || 0));
  const isOutOfStock = maxOrderable <= 0;
  const specEntries = SPEC_LABELS.filter(([key]) => Boolean(product.specifications?.[key]));
  const deliveryText = [settings.shippingPolicySummary, settings.returnPolicySummary].filter(Boolean).join(" ");
  const warrantyText = product.warranty || settings.warrantySummary;

  const handleAdd = () => {
    if (isOutOfStock) return;
    const safeQty = Math.min(qty, maxOrderable);
    addItem(product, safeQty);
    setJustAdded(true);
    success(`${safeQty} × ${product.name} added to your bag`);
  };

  const AddButton = ({ compact = false }) => (
    <button
      type="button"
      disabled={isOutOfStock}
      onClick={handleAdd}
      className={`flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold to-gold-light font-bold text-obsidian shadow-lg shadow-gold/20 transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-white/10 disabled:to-white/10 disabled:text-mist/60 disabled:shadow-none ${
        compact ? "px-4 py-3 text-sm" : "px-6 py-3.5 text-sm"
      } ${focusRing}`}
    >
      {justAdded ? <Check className="h-4 w-4" aria-hidden /> : <ShoppingBag className="h-4 w-4" aria-hidden />}
      {isOutOfStock ? "Out of stock" : justAdded ? "Added to bag" : "Add to bag"}
    </button>
  );

  return (
    <>
      <style>{STYLES}</style>

      <PageTransition className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-16">
        {/* Back + breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link
            to="/shop"
            className={`group inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-mist transition hover:border-gold/40 hover:text-gold-light ${focusRing}`}
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden />
            Back
          </Link>
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex items-center gap-1.5 text-xs text-mist">
              <li>
                <Link to="/shop" className="hover:text-gold-light">
                  Collection
                </Link>
              </li>
              {product.category?.slug && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/30" aria-hidden />
                  <li>
                    <Link
                      to={`/shop?category=${encodeURIComponent(product.category.slug)}`}
                      className="hover:text-gold-light"
                    >
                      {product.category.name}
                    </Link>
                  </li>
                </>
              )}
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/30" aria-hidden />
              <li aria-current="page" className="truncate text-ivory">
                {product.name}
              </li>
            </ol>
          </nav>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Gallery (sticky on desktop while details scroll) */}
          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-24">
              <Gallery images={images} productName={product.name} />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              {product.brand && <span className="text-sm font-semibold text-gold-light">{product.brand}</span>}
              <StockBadge stock={product.stock} />
            </div>

            <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ivory sm:text-5xl">
              {product.name}
            </h1>
            {product.sku && <p className="mt-2 text-xs text-mist">Ref. {product.sku}</p>}

            <div className="mt-6">
              <PriceDisplay price={product.price} salePrice={product.salePrice} size="lg" />
            </div>

            {product.description && (
              <p className="mt-6 max-w-prose text-sm leading-relaxed text-mist sm:text-base">
                {product.description}
              </p>
            )}

            {/* Buy row */}
            <div ref={buyRowRef} className="mt-8 border-y border-white/10 py-6">
              <div className="flex flex-wrap items-stretch gap-3">
                <div
                  className="inline-flex items-center rounded-xl border border-white/15 bg-charcoal"
                  role="group"
                  aria-label="Quantity"
                >
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={isOutOfStock || qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className={`rounded-l-xl p-3.5 text-mist transition hover:text-ivory disabled:opacity-40 ${focusRing}`}
                  >
                    <Minus className="h-4 w-4" aria-hidden />
                  </button>
                  <span aria-live="polite" className="w-10 text-center text-sm font-semibold tabular-nums text-ivory">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={isOutOfStock || qty >= maxOrderable}
                    onClick={() => setQty((q) => Math.min(maxOrderable, q + 1))}
                    className={`rounded-r-xl p-3.5 text-mist transition hover:text-ivory disabled:opacity-40 ${focusRing}`}
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <AddButton />
              </div>

              {!isOutOfStock && maxOrderable < 10 && (
                <p className="mt-3 text-xs text-gold-light">
                  Only {maxOrderable} left in stock.
                </p>
              )}

              <div className="mt-4">
                <WhatsAppButton
                  label={isOutOfStock ? "Ask when it’s back on WhatsApp" : "Ask about this watch on WhatsApp"}
                  className="w-full"
                  text={`Assalam-o-Alaikum, I'm interested in ${product.name}${product.sku ? ` (${product.sku})` : ""}.`}
                />
              </div>
            </div>

            {/* Specifications */}
            {specEntries.length > 0 && (
              <section className="mt-10" aria-labelledby="specs-heading">
                <h2 id="specs-heading" className="font-serif text-2xl font-semibold text-ivory">
                  Specifications
                </h2>
                <dl className="mt-4 divide-y divide-white/8 border-y border-white/8">
                  {specEntries.map(([key, label]) => (
                    <div key={key} className="flex items-baseline justify-between gap-6 py-3.5">
                      <dt className="text-sm text-mist">{label}</dt>
                      <dd className="text-right text-sm font-semibold text-ivory">
                        {product.specifications[key]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Warranty & delivery */}
            {(warrantyText || deliveryText) && (
              <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {warrantyText && (
                  <div className="rounded-2xl border border-white/10 bg-charcoal/80 p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-ivory">
                      <ShieldCheck className="h-4 w-4 text-emerald-glow" aria-hidden />
                      Warranty
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-mist">{warrantyText}</p>
                  </div>
                )}
                {deliveryText && (
                  <div className="rounded-2xl border border-white/10 bg-charcoal/80 p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-ivory">
                      <Truck className="h-4 w-4 text-gold" aria-hidden />
                      Delivery and returns
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-mist">{deliveryText}</p>
                  </div>
                )}
              </div>
            )}

            <Link
              to="/shop"
              className={`group mt-10 inline-flex items-center gap-2 text-sm text-mist transition hover:text-gold-light ${focusRing}`}
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
              Continue browsing the collection
            </Link>
          </div>
        </div>
      </PageTransition>

      {/* Sticky buy bar on mobile, shown after the main button scrolls away */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-obsidian/90 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur-lg transition-transform duration-300 lg:hidden ${
          showStickyBar ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!showStickyBar}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-mist">{product.name}</p>
            <PriceDisplay price={product.price} salePrice={product.salePrice} size="sm" />
          </div>
          <AddButton compact />
        </div>
      </div>
    </>
  );
};