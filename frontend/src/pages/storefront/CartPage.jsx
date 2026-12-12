import { AlertTriangle, ArrowRight, Minus, Plus, RefreshCw, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useCart } from "../../hooks/useCart.js";
import { useSettings } from "../../hooks/useSettings.js";
import { formatPKR } from "../../utils/format.js";

export const CartPage = () => {
  const { items, subtotal, updateQuantity, removeItem, refreshCartFromServer } = useCart();
  const { settings } = useSettings();
  const [notices, setNotices] = useState([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let active = true;
    const sync = async () => {
      if (items.length === 0) return;
      setSyncing(true);
      const res = await refreshCartFromServer();
      if (active && res?.notices?.length) {
        setNotices(res.notices);
      }
      if (active) setSyncing(false);
    };
    sync();
    // Refresh once on page entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasUnavailable = items.some((i) => i.unavailable || (i.stock ?? 0) <= 0);
  const qualifiesFree =
    settings.freeShippingThreshold !== null &&
    settings.freeShippingThreshold !== undefined &&
    subtotal >= settings.freeShippingThreshold;
  const shippingEstimate = items.length === 0 ? 0 : qualifiesFree ? 0 : settings.shippingFee;
  const totalEstimate = subtotal + shippingEstimate;

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">
            Review Selection
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
            Shopping Bag
          </h1>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              const res = await refreshCartFromServer();
              setNotices(res?.notices || []);
              setSyncing(false);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-charcoal px-4 py-2 text-xs font-semibold text-mist hover:border-gold/40 hover:text-ivory"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin text-gold" : ""}`} />
            Verify Stock &amp; Prices
          </button>
        )}
      </div>

      {notices.length > 0 && (
        <div className="mt-6 rounded-2xl border border-amber-brass/40 bg-amber-brass/10 p-4 text-sm text-amber-brass">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            Bag Updated from Live Inventory
          </div>
          <ul className="mt-1.5 list-disc pl-6 text-xs text-ivory/90">
            {notices.map((n, idx) => (
              <li key={idx}>{n}</li>
            ))}
          </ul>
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-white/10 bg-charcoal/70 p-14 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 font-serif text-2xl text-ivory">Your watch bag is empty</h2>
          <p className="mt-2 text-sm text-mist">
            Discover timeless pieces crafted for everyday elegance and milestone moments.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gold px-6 py-3 text-sm font-bold text-obsidian hover:bg-gold-light"
          >
            Explore Watches
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const outOfStock = item.unavailable || (item.stock ?? 0) <= 0;
              return (
                <div
                  key={item.productId}
                  className={`flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                    outOfStock
                      ? "border-crimson/40 bg-crimson/5"
                      : "border-white/10 bg-slatecard/80"
                  }`}
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-obsidian"
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-mist">
                        No Image
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-serif text-xl font-semibold text-ivory hover:text-gold-light"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 font-mono text-xs text-mist">SKU: {item.sku}</p>
                    <p className="mt-2 font-mono text-sm font-semibold text-gold-light">
                      {formatPKR(item.unitPrice)}
                    </p>
                    {outOfStock && (
                      <p className="mt-1 text-xs font-medium text-crimson">
                        Unavailable or out of stock — please remove before checkout.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-4">
                    <div className="inline-flex items-center rounded-xl border border-white/15 bg-obsidian">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="p-2 text-mist hover:text-ivory"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-semibold text-ivory sm:w-9">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={outOfStock || item.quantity >= Math.min(10, item.stock || 10)}
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="p-2 text-mist hover:text-ivory disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="min-w-0 flex-1 text-right font-mono text-sm font-bold text-ivory sm:w-28 sm:flex-none">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-xl p-2 text-mist hover:bg-crimson/15 hover:text-crimson"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4">
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="font-serif text-2xl font-semibold text-ivory">Order Summary</h2>

              <div className="mt-5 space-y-3 border-b border-white/10 pb-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-mist">Subtotal</span>
                  <span className="font-mono text-ivory">{formatPKR(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mist">Delivery Fee</span>
                  <span className="font-mono text-ivory">
                    {shippingEstimate === 0 ? "FREE" : formatPKR(shippingEstimate)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-ivory">Estimated Total</span>
                <span className="font-mono text-xl font-bold text-gold-light">
                  {formatPKR(totalEstimate)}
                </span>
              </div>

              <Link
                to={hasUnavailable ? "#" : "/checkout"}
                onClick={(e) => {
                  if (hasUnavailable) e.preventDefault();
                }}
                className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${
                  hasUnavailable
                    ? "cursor-not-allowed bg-white/10 text-mist/50"
                    : "bg-gradient-to-r from-gold to-gold-light text-obsidian shadow-lg shadow-gold/20 hover:brightness-105"
                }`}
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </PageTransition>
  );
};
