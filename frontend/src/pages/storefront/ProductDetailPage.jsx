import { ArrowLeft, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ProductGallery } from "../../components/products/ProductGallery.jsx";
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
  ["caseSize", "Case Size"],
  ["caseMaterial", "Case Material"],
  ["dialColor", "Dial Color"],
  ["strapMaterial", "Strap Material"],
  ["waterResistance", "Water Resistance"],
];

export const ProductDetailPage = () => {
  const { slug } = useParams();
  const { settings } = useSettings();
  const { addItem } = useCart();
  const { success } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setErrorMsg("");
      setQty(1);
      try {
        const res = await api.getPublicProductBySlug(slug);
        if (!active) return;
        setProduct(res.data);
        if (res.data?.seo?.title || res.data?.name) {
          document.title = `${res.data.seo?.title || res.data.name} — ${settings.storeName}`;
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(err.message || "Timepiece not found");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [slug, settings.storeName]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="skeleton-shimmer aspect-square rounded-3xl" />
          <div className="space-y-4">
            <div className="skeleton-shimmer h-5 w-1/3 rounded" />
            <div className="skeleton-shimmer h-10 w-3/4 rounded" />
            <div className="skeleton-shimmer h-8 w-1/2 rounded" />
            <div className="skeleton-shimmer h-36 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !product) {
    return (
      <PageTransition className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-ivory">Watch Not Found</h1>
        <p className="mt-2 text-sm text-mist">{errorMsg}</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Collection
        </Link>
      </PageTransition>
    );
  }

  const maxOrderable = Math.min(10, Math.max(0, product.stock || 0));
  const isOutOfStock = maxOrderable <= 0;
  const specEntries = SPEC_LABELS.filter(([key]) => Boolean(product.specifications?.[key]));

  const handleAdd = () => {
    if (isOutOfStock) return;
    addItem(product, qty);
    success(`${qty} × ${product.name} added to your bag`);
  };

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-2 text-xs text-mist">
        <Link to="/shop" className="hover:text-gold-light">
          Collection
        </Link>
        <span>/</span>
        {product.category?.slug && (
          <>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category.slug)}`}
              className="hover:text-gold-light"
            >
              {product.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="truncate text-ivory">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3">
            {product.brand && (
              <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-0.5 text-xs font-semibold tracking-widest text-gold-light uppercase">
                {product.brand}
              </span>
            )}
            <span className="font-mono text-xs text-mist">SKU: {product.sku}</span>
            <StockBadge stock={product.stock} />
          </div>

          <h1 className="mt-4 font-serif text-3xl font-semibold text-ivory sm:text-5xl">
            {product.name}
          </h1>

          <div className="mt-5">
            <PriceDisplay price={product.price} salePrice={product.salePrice} size="lg" />
          </div>

          <p className="mt-6 text-sm leading-relaxed text-mist sm:text-base">
            {product.description}
          </p>

          {/* Add to cart controls */}
          <div className="mt-8 flex flex-wrap items-center gap-4 border-y border-white/10 py-6">
            <div className="inline-flex items-center rounded-xl border border-white/15 bg-charcoal">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={isOutOfStock || qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 text-mist hover:text-ivory disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm font-semibold text-ivory">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={isOutOfStock || qty >= maxOrderable}
                onClick={() => setQty((q) => Math.min(maxOrderable, q + 1))}
                className="p-3 text-mist hover:text-ivory disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAdd}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold to-gold-light px-6 py-3.5 text-sm font-bold text-obsidian shadow-lg shadow-gold/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-white/10 disabled:from-white/10 disabled:to-white/10 disabled:text-mist/50 disabled:shadow-none"
            >
              <ShoppingBag className="h-4 w-4" />
              {isOutOfStock ? "Currently Out of Stock" : "Add to Bag"}
            </button>

            <WhatsAppButton
              label="Ask on WhatsApp"
              text={`Assalam-o-Alaikum, I'm interested in ${product.name} (${product.sku}).`}
            />
          </div>

          {/* Specifications */}
          {specEntries.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
                Technical Specifications
              </h2>
              <dl className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {specEntries.map(([key, label]) => (
                  <div
                    key={key}
                    className="rounded-xl border border-white/8 bg-slatecard/70 px-4 py-3"
                  >
                    <dt className="text-[11px] font-medium tracking-wider text-mist uppercase">
                      {label}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-ivory">
                      {product.specifications[key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Warranty & Policy summary */}
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-charcoal/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-ivory">
                <ShieldCheck className="h-4 w-4 text-emerald-glow" />
                Warranty
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-mist">
                {product.warranty || settings.warrantySummary}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-charcoal/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-ivory">
                <Truck className="h-4 w-4 text-gold" />
                Delivery &amp; Returns
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-mist">
                {settings.shippingPolicySummary} {settings.returnPolicySummary}
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
