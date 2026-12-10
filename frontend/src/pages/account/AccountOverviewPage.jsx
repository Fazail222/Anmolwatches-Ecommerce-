import { ArrowRight, Package, User } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { api } from "../../services/api.js";
import { formatDate, formatPKR } from "../../utils/format.js";

export const AccountOverviewPage = () => {
  const { customer } = useAuth();
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getMyOrders({ limit: 5 })
      .then((res) => {
        if (active) setRecentOrders(res.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageTransition className="space-y-6">
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-ivory">
              Welcome, {customer?.name}
            </h1>
            <p className="mt-1 text-sm text-mist">
              {customer?.email} {customer?.phone ? `• ${customer.phone}` : ""}
            </p>
          </div>
          <Link
            to="/account/profile"
            className="inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-2 text-xs font-semibold text-gold-light hover:bg-gold hover:text-obsidian"
          >
            <User className="h-3.5 w-3.5" />
            Edit Profile &amp; Addresses
          </Link>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-gold" />
            <h2 className="font-serif text-2xl font-semibold text-ivory">Recent Orders</h2>
          </div>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-gold-light hover:underline"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 space-y-3">
            <div className="skeleton-shimmer h-16 rounded-xl" />
            <div className="skeleton-shimmer h-16 rounded-xl" />
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="mt-6 rounded-xl border border-white/8 bg-obsidian/50 p-8 text-center text-sm text-mist">
            You haven&apos;t placed any orders yet.{" "}
            <Link to="/shop" className="text-gold-light underline">
              Explore watches
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {recentOrders.map((order) => (
              <Link
                key={order._id}
                to={`/account/orders/${order._id}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/8 bg-slatecard/80 p-4 transition hover:border-gold/40"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-gold-light">
                    {order.orderNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-mist">
                    {formatDate(order.createdAt)} • {order.items?.length} item(s)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={order.orderStatus} type="order" />
                  <span className="font-mono text-sm font-semibold text-ivory">
                    {formatPKR(order.total)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  );
};
