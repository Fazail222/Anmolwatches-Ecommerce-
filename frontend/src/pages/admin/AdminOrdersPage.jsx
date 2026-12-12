import { Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";
import { formatDateTime, formatPKR, PAYMENT_METHOD_LABELS } from "../../utils/format.js";

export const AdminOrdersPage = () => {
  const { success, error: toastError } = useToast();
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadOrders = useCallback(() => {
    let active = true;
    api
      .getAdminOrders({
        search,
        orderStatus,
        paymentStatus,
        page,
        limit: 15,
      })
      .then((res) => {
        if (!active) return;
        setOrders(res.data || []);
        setMeta(res.meta || null);
      })
      .catch((err) => {
        if (active) toastError(err.message || "Failed to load orders");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, orderStatus, paymentStatus, page, toastError]);

  useEffect(() => loadOrders(), [loadOrders]);

  const handleDeleteOrder = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteAdminOrder(deleteTarget._id);
      success(
        res.data?.restocked
          ? `Order ${deleteTarget.orderNumber} deleted and stock restored`
          : `Order ${deleteTarget.orderNumber} deleted`
      );
      setDeleteTarget(null);
      loadOrders();
    } catch (err) {
      toastError(err.message || "Failed to delete order");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Fulfillment</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory">Orders</h1>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mist" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search order #, phone, name..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <select
          value={orderStatus}
          onChange={(e) => {
            setPage(1);
            setOrderStatus(e.target.value);
          }}
          className="rounded-xl border border-white/12 bg-charcoal px-3.5 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        >
          <option value="">All Order Statuses</option>
          {["pending", "confirmed", "processing", "dispatched", "delivered", "cancelled", "returned"].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => {
            setPage(1);
            setPaymentStatus(e.target.value);
          }}
          className="rounded-xl border border-white/12 bg-charcoal px-3.5 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        >
          <option value="">All Payment Statuses</option>
          {["unpaid", "pending_verification", "paid", "refunded"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-obsidian/60 text-xs tracking-wider text-mist uppercase">
              <tr>
                <th className="px-4 py-3.5">Order #</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Method</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-mist">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-mist">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o._id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/admin/orders/${o._id}`}
                        className="font-mono font-bold text-gold-light hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ivory">{o.customer?.fullName}</p>
                      <p className="font-mono text-xs text-mist">{o.customer?.phone}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-mist">
                      {PAYMENT_METHOD_LABELS[o.paymentMethod] || o.paymentMethod}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={o.orderStatus} type="order" />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={o.paymentStatus} type="payment" />
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-ivory">
                      {formatPKR(o.total)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-mist">
                      {formatDateTime(o.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(o)}
                        aria-label={`Delete order ${o.orderNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-crimson/35 bg-crimson/10 px-2.5 py-1.5 text-xs font-semibold text-crimson transition hover:bg-crimson hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination meta={meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete Order ${deleteTarget?.orderNumber || ""}?`}
        description="This permanently removes the order record. If the order is still unshipped (pending, confirmed, or processing), reserved watch stock will be returned to inventory."
        confirmLabel="Delete Order"
        loading={deleting}
        onConfirm={handleDeleteOrder}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageTransition>
  );
};