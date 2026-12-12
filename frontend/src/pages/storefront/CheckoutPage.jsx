import { CheckCircle2, Lock, MapPin, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useSettings } from "../../hooks/useSettings.js";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";
import { formatPKR, PAYMENT_METHOD_LABELS } from "../../utils/format.js";

const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? `aw-${crypto.randomUUID()}`
    : `aw-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const CheckoutPage = () => {
  const { customer } = useAuth();
  const { items, subtotal, clearCart, refreshCartFromServer } = useCart();
  const { settings } = useSettings();
  const { error: toastError, success: toastSuccess } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");

  const [form, setForm] = useState({
    fullName: customer?.name || "",
    phone: customer?.phone || "",
    email: customer?.email || "",
    city: "",
    address: "",
    landmark: "",
    notes: "",
    paymentMethod: settings.paymentMethodsEnabled?.[0] || "cod",
  });

  useEffect(() => {
    refreshCartFromServer();
    // Sync inventory on checkout mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    const loadAddresses = async () => {
      try {
        const res = await api.getAddresses();
        if (!active) return;
        const list = res.data || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setForm((prev) => ({
            ...prev,
            fullName: prev.fullName || def.fullName,
            phone: prev.phone || def.phone,
            city: prev.city || def.city,
            address: prev.address || def.address,
            landmark: prev.landmark || def.landmark || "",
          }));
        }
      } catch {
        // Optional saved addresses
      }
    };
    loadAddresses();
    return () => {
      active = false;
    };
  }, []);

  const enabledMethods = settings.paymentMethodsEnabled || ["cod"];
  const activePaymentMethod = enabledMethods.includes(form.paymentMethod)
    ? form.paymentMethod
    : enabledMethods[0] || "cod";

  const applyAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      fullName: addr.fullName,
      phone: addr.phone,
      city: addr.city,
      address: addr.address,
      landmark: addr.landmark || "",
    }));
  };

  const qualifiesFree =
    settings.freeShippingThreshold !== null &&
    settings.freeShippingThreshold !== undefined &&
    subtotal >= settings.freeShippingThreshold;
  const shippingFee = items.length === 0 ? 0 : qualifiesFree ? 0 : settings.shippingFee;
  const total = subtotal + shippingFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    setServerError("");
    setFieldErrors({});

    try {
      const payload = {
        idempotencyKey,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        customer: {
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          city: form.city,
          address: form.address,
          landmark: form.landmark,
          notes: form.notes,
        },
        paymentMethod: activePaymentMethod,
      };

      const res = await api.createOrder(payload);
      const created = res.data;
      clearCart();
      window.dispatchEvent(new CustomEvent("anmol:notifications-refresh"));
      setIdempotencyKey(createIdempotencyKey());
      toastSuccess(`Order ${created.orderNumber} placed successfully!`);
      navigate(
        `/order-confirmation/${encodeURIComponent(created.orderNumber)}?token=${encodeURIComponent(
          created.confirmationToken || ""
        )}`,
        { replace: true }
      );
    } catch (err) {
      setServerError(err.message || "Unable to complete checkout");
      if (Array.isArray(err.details) && err.details.length > 0) {
        const mapped = {};
        for (const d of err.details) {
          const key = (d.field || "").replace(/^customer\./, "");
          if (key) mapped[key] = d.message;
        }
        setFieldErrors(mapped);
      }
      toastError(err.message || "Checkout failed");
      if (err.code === "OUT_OF_STOCK" || err.code === "PRODUCT_UNAVAILABLE") {
        refreshCartFromServer();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <PageTransition className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-ivory">Your bag is empty</h1>
        <p className="mt-2 text-sm text-mist">Add a timepiece to your bag before checking out.</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex rounded-xl bg-gold px-6 py-3 text-sm font-bold text-obsidian"
        >
          Browse Watches
        </Link>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">
          Secure Checkout
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
          Delivery &amp; Payment
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {addresses.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-charcoal/80 p-5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-gold uppercase">
                <MapPin className="h-4 w-4" />
                Saved Addresses
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => applyAddress(addr)}
                    className="rounded-xl border border-white/10 bg-slatecard p-3 text-left transition hover:border-gold/50"
                  >
                    <p className="text-xs font-semibold text-gold-light">
                      {addr.label || "Saved"} {addr.isDefault ? "• Default" : ""}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-ivory">{addr.fullName}</p>
                    <p className="line-clamp-1 text-xs text-mist">
                      {addr.address}, {addr.city}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border gold-hairline bg-charcoal/80 p-6">
            <h2 className="font-serif text-2xl font-semibold text-ivory">Shipping Details</h2>

            {serverError && (
              <div className="mt-4 rounded-xl border border-crimson/40 bg-crimson/10 p-3.5 text-sm text-crimson">
                {serverError}
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Full Name" required error={fieldErrors.fullName}>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Ayesha Khan"
                  className={inputClass}
                />
              </FormField>

              <FormField
                label="Phone Number"
                required
                hint="e.g. 03001234567 or +923001234567"
                error={fieldErrors.phone}
              >
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="03001234567"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Email" error={fieldErrors.email}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </FormField>

              <FormField label="City" required error={fieldErrors.city}>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Lahore, Karachi, Islamabad..."
                  className={inputClass}
                />
              </FormField>

              <div className="sm:col-span-2">
                <FormField label="Complete Street Address" required error={fieldErrors.address}>
                  <textarea
                    rows={2}
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="House #, Street, Sector / Block, Area"
                    className={inputClass}
                  />
                </FormField>
              </div>

              <FormField label="Landmark (Optional)" error={fieldErrors.landmark}>
                <input
                  type="text"
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                  placeholder="Near landmark..."
                  className={inputClass}
                />
              </FormField>

              <FormField label="Delivery Notes (Optional)" error={fieldErrors.notes}>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Call before arrival..."
                  className={inputClass}
                />
              </FormField>
            </div>
          </div>

          <div className="rounded-2xl border gold-hairline bg-charcoal/80 p-6">
            <h2 className="font-serif text-2xl font-semibold text-ivory">Payment Method</h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {enabledMethods.map((method) => {
                const selected = activePaymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setForm({ ...form, paymentMethod: method })}
                    className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-gold bg-gold/15 text-ivory"
                        : "border-white/10 bg-slatecard text-mist hover:border-white/25"
                    }`}
                  >
                    <span className="text-sm font-semibold">
                      {PAYMENT_METHOD_LABELS[method] || method}
                    </span>
                    {selected && <CheckCircle2 className="h-4 w-4 text-gold" />}
                  </button>
                );
              })}
            </div>

            {activePaymentMethod !== "cod" && settings.manualPaymentInstructions && (
              <div className="mt-4 rounded-xl border border-gold/30 bg-gold/10 p-4 text-xs leading-relaxed text-ivory">
                <p className="font-semibold text-gold-light">Payment Instructions</p>
                <p className="mt-1 whitespace-pre-line text-mist">
                  {settings.manualPaymentInstructions}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="glass-panel sticky top-24 rounded-2xl p-6">
            <h2 className="font-serif text-2xl font-semibold text-ivory">Order Summary</h2>

            <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 border-b border-white/8 pb-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ivory">{item.name}</p>
                    <p className="font-mono text-xs text-mist">
                      {item.quantity} × {formatPKR(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-ivory">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2.5 border-b border-white/10 pb-4 text-sm">
              <div className="flex justify-between text-mist">
                <span>Subtotal</span>
                <span className="font-mono text-ivory">{formatPKR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-mist">
                <span>Shipping</span>
                <span className="font-mono text-ivory">
                  {shippingFee === 0 ? "FREE" : formatPKR(shippingFee)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-base font-semibold text-ivory">Total (PKR)</span>
              <span className="font-mono text-2xl font-bold text-gold-light">
                {formatPKR(total)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold to-gold-light px-6 py-4 text-sm font-bold text-obsidian shadow-lg shadow-gold/20 transition hover:brightness-105 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {submitting ? "Confirming Order..." : "Place Order"}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-mist">
              <ShieldCheck className="h-4 w-4 text-emerald-glow" />
              Server-verified pricing &amp; atomic stock reservation
            </div>
          </div>
        </aside>
      </form>
    </PageTransition>
  );
};
