import { ArrowLeft, ExternalLink, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { api } from "../../services/api.js";
import { formatDateTime, formatPKR, PAYMENT_METHOD_LABELS } from "../../utils/format.js";

export const AccountOrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    api
      .getMyOrderById(id)
      .then((res) => {
        if (active) setOrder(res.data);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message || "Order not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="skeleton-shimmer h-64 rounded-2xl" />;
  }

  if (errorMsg || !order) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center">
        <p className="text-sm text-crimson">{errorMsg || "Order not found"}</p>
        <Link to="/account/orders" className="mt-4 inline-block text-sm text-gold-light underline">
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Order History
      </Link>

      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="font-mono text-lg font-bold text-gold-light">{order.orderNumber}</p>
            <p className="mt-1 text-xs text-mist">Placed on {formatDateTime(order.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={order.orderStatus} type="order" />
            <StatusBadge status={order.paymentStatus} type="payment" />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-gold uppercase">
              Shipping Address
            </h2>
            <p className="mt-2 text-sm font-semibold text-ivory">{order.customer?.fullName}</p>
            <p className="font-mono text-xs text-mist">{order.customer?.phone}</p>
            <p className="mt-1 text-sm text-mist">
              {order.customer?.address}, {order.customer?.city}
            </p>
            {order.customer?.landmark && (
              <p className="text-xs text-mist/80">Landmark: {order.customer.landmark}</p>
            )}
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-gold uppercase">
              Payment &amp; Tracking
            </h2>
            <p className="mt-2 text-sm text-ivory">
              Method: {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
            </p>
            {order.tracking?.trackingNumber ? (
              <div className="mt-2 rounded-xl border border-emerald-glow/30 bg-emerald-dial/20 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-glow">
                  <Truck className="h-3.5 w-3.5" />
                  {order.tracking.carrier || "Courier"}: {order.tracking.trackingNumber}
                </div>
                {order.tracking.url && (
                  <a
                    href={order.tracking.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-gold-light underline"
                  >
                    Track Shipment <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-mist">Tracking details will appear once dispatched.</p>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="mt-6 border-t border-white/10 pt-5">
          <h2 className="text-xs font-semibold tracking-wider text-gold uppercase">Items</h2>
          <div className="mt-3 divide-y divide-white/8">
            {order.items?.map((item) => (
              <div key={item.productId} className="flex items-center justify-between gap-4 py-3">
                <div className="flex items-center gap-3">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                  )}
                  <div>
                    <p className="text-sm font-medium text-ivory">{item.name}</p>
                    <p className="font-mono text-xs text-mist">
                      SKU {item.sku} • {item.quantity} × {formatPKR(item.unitPrice)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-ivory">
                  {formatPKR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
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

        {/* Status timeline */}
        {order.statusHistory?.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <h2 className="text-xs font-semibold tracking-wider text-gold uppercase">
              Status History
            </h2>
            <div className="mt-3 space-y-2.5">
              {order.statusHistory.map((entry, idx) => (
                <div key={idx} className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <StatusBadge status={entry.status} type="order" />
                    {entry.note && <span className="ml-2 text-mist">{entry.note}</span>}
                  </div>
                  <span className="font-mono text-mist/70">{formatDateTime(entry.at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};
