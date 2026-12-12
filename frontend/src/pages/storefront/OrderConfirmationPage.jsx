import { ArrowRight, CheckCircle2, PackageCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { api } from "../../services/api.js";
import { formatDateTime, formatPKR, PAYMENT_METHOD_LABELS } from "../../utils/format.js";

export const OrderConfirmationPage = () => {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getOrderConfirmation(orderNumber, token);
        if (active) setOrder(res.data);
      } catch (err) {
        if (active) setErrorMsg(err.message || "Unable to load confirmation");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [orderNumber, token]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="skeleton-shimmer h-64 rounded-3xl" />
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <PageTransition className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-ivory">Confirmation Unavailable</h1>
        <p className="mt-2 text-sm text-mist">{errorMsg}</p>
        <Link
          to="/account/orders"
          className="mt-6 inline-flex rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian"
        >
          View My Orders
        </Link>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-glow/40 bg-emerald-dial/30 text-emerald-glow">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-xs font-semibold tracking-[0.22em] text-gold uppercase">
            Order Confirmed
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory sm:text-4xl">
            Thank You, {order.customer?.fullName}
          </h1>
          <p className="mt-2 text-sm text-mist">
            Your order reference is{" "}
            <span className="font-mono font-bold text-gold-light">{order.orderNumber}</span>
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <StatusBadge status={order.orderStatus} type="order" />
            <StatusBadge status={order.paymentStatus} type="payment" />
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-white/10 bg-obsidian/70 p-5">
          <div className="flex items-center justify-between text-xs text-mist">
            <span>Placed: {formatDateTime(order.createdAt)}</span>
            <span>{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}</span>
          </div>

          <div className="mt-4 divide-y divide-white/8">
            {order.items?.map((item) => (
              <div key={item.productId} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ivory">{item.name}</p>
                  <p className="font-mono text-xs text-mist">
                    {item.quantity} × {formatPKR(item.unitPrice)}
                  </p>
                </div>
                <span className="shrink-0 font-mono font-semibold text-ivory">
                  {formatPKR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between text-mist">
              <span>Subtotal</span>
              <span className="font-mono text-ivory">{formatPKR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-mist">
              <span>Shipping</span>
              <span className="font-mono text-ivory">
                {order.shippingFee === 0 ? "FREE" : formatPKR(order.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between pt-2 text-base font-bold text-gold-light">
              <span>Total</span>
              <span className="font-mono">{formatPKR(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-5 py-3 text-sm font-semibold text-gold-light hover:bg-gold hover:text-obsidian"
          >
            <PackageCheck className="h-4 w-4" />
            Track in My Orders
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-bold text-obsidian hover:bg-gold-light"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </PageTransition>
  );
};
