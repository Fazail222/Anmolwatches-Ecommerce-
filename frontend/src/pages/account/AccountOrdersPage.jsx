import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { api } from "../../services/api.js";
import { formatDate, formatPKR, PAYMENT_METHOD_LABELS } from "../../utils/format.js";

export const AccountOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getMyOrders({ page, limit: 10 });
        if (active) {
          setOrders(res.data || []);
          setMeta(res.meta || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <PageTransition className="glass-panel rounded-2xl p-6">
      <h1 className="font-serif text-2xl font-semibold text-ivory">My Orders</h1>

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="skeleton-shimmer h-20 rounded-xl" />
          <div className="skeleton-shimmer h-20 rounded-xl" />
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-6 rounded-xl border border-white/8 bg-obsidian/50 p-10 text-center text-sm text-mist">
          No orders found.{" "}
          <Link to="/shop" className="text-gold-light underline">
            Start shopping
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-3">
            {orders.map((order) => (
              <Link
                key={order._id}
                to={`/account/orders/${order._id}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-slatecard/80 p-4 transition hover:border-gold/45 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-gold-light">
                    {order.orderNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-mist">
                    {formatDate(order.createdAt)} •{" "}
                    {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod} •{" "}
                    {order.items?.length} item(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={order.orderStatus} type="order" />
                  <StatusBadge status={order.paymentStatus} type="payment" />
                  <span className="font-mono text-sm font-bold text-ivory">
                    {formatPKR(order.total)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </PageTransition>
  );
};
