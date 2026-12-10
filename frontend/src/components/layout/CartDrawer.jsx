import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../../hooks/useCart.js";
import { useSettings } from "../../hooks/useSettings.js";
import { formatPKR } from "../../utils/format.js";

export const CartDrawer = () => {
  const { items, subtotal, isDrawerOpen, closeDrawer, updateQuantity, removeItem } = useCart();
  const { settings } = useSettings();

  const freeThreshold = settings.freeShippingThreshold;
  const remainingForFree =
    freeThreshold !== null && freeThreshold !== undefined
      ? Math.max(0, freeThreshold - subtotal)
      : null;

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[75]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            aria-label="Shopping bag"
            className="fixed inset-y-0 right-0 flex w-full max-w-md flex-col border-l gold-hairline bg-charcoal shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-gold" />
                <h2 className="font-serif text-xl font-semibold text-ivory">Your Watch Bag</h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close bag"
                className="rounded-lg p-1.5 text-mist hover:bg-white/5 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {remainingForFree !== null && items.length > 0 && (
              <div className="border-b border-white/5 bg-emerald-dial/20 px-6 py-2.5 text-xs text-ivory">
                {remainingForFree === 0 ? (
                  <span className="text-emerald-glow font-medium">
                    Complimentary nationwide shipping unlocked!
                  </span>
                ) : (
                  <span>
                    Add <strong className="text-gold-light">{formatPKR(remainingForFree)}</strong> more
                    for complimentary shipping.
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="rounded-2xl border border-gold/20 bg-slatecard p-5 text-gold">
                    <ShoppingBag className="h-8 w-8" />
                  </div>
                  <p className="mt-4 font-serif text-xl text-ivory">Your bag is empty</p>
                  <p className="mt-1 text-sm text-mist">
                    Explore our curated collection of signature timepieces.
                  </p>
                  <Link
                    to="/shop"
                    onClick={closeDrawer}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian hover:bg-gold-light"
                  >
                    Browse Watches
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex gap-3.5 rounded-2xl border border-white/8 bg-slatecard/80 p-3"
                    >
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-obsidian"
                      >
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-mist">
                            No img
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={closeDrawer}
                          className="line-clamp-1 text-sm font-semibold text-ivory hover:text-gold-light"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 font-mono text-xs text-gold-light">
                          {formatPKR(item.unitPrice)}
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-white/10 bg-obsidian">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="p-1.5 text-mist hover:text-ivory"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-2.5 font-mono text-xs font-semibold text-ivory">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              disabled={item.quantity >= Math.min(10, item.stock || 10)}
                              className="p-1.5 text-mist hover:text-ivory disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            aria-label={`Remove ${item.name}`}
                            className="rounded-lg p-1.5 text-mist/70 transition hover:bg-crimson/15 hover:text-crimson"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-white/10 bg-obsidian/80 p-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-mist">Subtotal</span>
                  <span className="font-mono text-lg font-semibold text-gold-light">
                    {formatPKR(subtotal)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-mist/75">
                  Delivery fee calculated at checkout ({formatPKR(settings.shippingFee)} standard).
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="flex items-center justify-center rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-ivory transition hover:border-gold/40"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={closeDrawer}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light"
                  >
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
