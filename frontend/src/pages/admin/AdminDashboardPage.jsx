import { AlertTriangle, ArrowRight, BadgeDollarSign, Clock, Package, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { api } from "../../services/api.js";
import { formatDate, formatPKR } from "../../utils/format.js";

export const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getAdminDashboard()
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-28 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton-shimmer h-72 rounded-2xl" />
      </div>
    );
  }

  const kpis = [
    {
      label: "Total Orders",
      value: data?.orders?.total ?? 0,
      sub: `${data?.orders?.byStatus?.pending ?? 0} pending review`,
      icon: ShoppingCart,
      accent: "text-gold",
    },
    {
      label: "Verified Sales",
      value: formatPKR(data?.sales?.verifiedSalesTotal ?? 0),
      sub: `${data?.sales?.paidOrderCount ?? 0} paid orders`,
      icon: BadgeDollarSign,
      accent: "text-emerald-glow",
    },
    {
      label: "Pending Verification",
      value: data?.orders?.pendingVerificationCount ?? 0,
      sub: "Manual payments awaiting check",
      icon: Clock,
      accent: "text-amber-brass",
    },
    {
      label: "Low Stock Watches",
      value: data?.catalogue?.lowStockCount ?? 0,
      sub: `${data?.catalogue?.publishedProducts ?? 0} published products`,
      icon: AlertTriangle,
      accent: "text-crimson",
    },
  ];

  return (
    <PageTransition className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">
            Store Overview
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory">Admin Dashboard</h1>
        </div>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-bold text-obsidian hover:bg-gold-light"
        >
          <Package className="h-4 w-4" /> Add New Watch
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-mist uppercase">
                  {kpi.label}
                </span>
                <Icon className={`h-5 w-5 ${kpi.accent}`} />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-ivory">{kpi.value}</p>
              <p className="mt-1 text-xs text-mist">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Order status distribution */}
      <div className="glass-panel rounded-2xl p-5">
        <h2 className="text-xs font-semibold tracking-widest text-gold uppercase">
          Orders by Status
        </h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {Object.entries(data?.orders?.byStatus || {}).map(([status, count]) => (
            <div
              key={status}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-slatecard px-3.5 py-2"
            >
              <StatusBadge status={status} type="order" />
              <span className="font-mono text-sm font-bold text-ivory">{count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Orders */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-ivory">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-light hover:underline"
            >
              Manage Orders <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-2.5">
            {(data?.recentOrders || []).length === 0 ? (
              <p className="text-sm text-mist">No orders recorded yet.</p>
            ) : (
              data.recentOrders.map((order) => (
                <Link
                  key={order._id}
                  to={`/admin/orders/${order._id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-slatecard/80 p-3.5 transition hover:border-gold/40"
                >
                  <div>
                    <p className="font-mono text-sm font-bold text-gold-light">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-mist">
                      {order.customer?.fullName} • {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={order.orderStatus} type="order" />
                    <span className="font-mono text-sm font-semibold text-ivory">
                      {formatPKR(order.total)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Low Stock */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-ivory">Low Stock Alerts</h2>
            <Link
              to="/admin/inventory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold-light hover:underline"
            >
              Inventory <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-2.5">
            {(data?.lowStockProducts || []).length === 0 ? (
              <p className="text-sm text-mist">All products are comfortably stocked.</p>
            ) : (
              data.lowStockProducts.map((p) => (
                <Link
                  key={p._id}
                  to={`/admin/products/${p._id}/edit`}
                  className="flex items-center justify-between rounded-xl border border-white/8 bg-slatecard/80 p-3.5 transition hover:border-gold/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ivory">{p.name}</p>
                    <p className="font-mono text-xs text-mist">{p.sku}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                      p.stock === 0
                        ? "bg-crimson/20 text-crimson"
                        : "bg-amber-brass/20 text-amber-brass"
                    }`}
                  >
                    {p.stock} left
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
