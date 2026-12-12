import { ArrowLeft, Ban, Save, Trash2, Truck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";
import {
  ALLOWED_TRANSITIONS,
  formatDateTime,
  formatPKR,
  PAYMENT_METHOD_LABELS,
} from "../../utils/format.js";

export const AdminOrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const [nextStatus, setNextStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [tracking, setTracking] = useState({ carrier: "", trackingNumber: "", url: "" });
  const [adminNote, setAdminNote] = useState("");

  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminOrderById(id);
      const o = res.data;
      setOrder(o);
      const validNext = ALLOWED_TRANSITIONS[o.orderStatus] || [];
      setNextStatus(validNext[0] || "");
      setPaymentStatus(o.paymentStatus);
      setTracking({
        carrier: o.tracking?.carrier || "",
        trackingNumber: o.tracking?.trackingNumber || "",
        url: o.tracking?.url || "",
      });
      setAdminNote(o.adminNote || "");
    } catch (err) {
      toastError(err.message || "Failed to load order");
    } finally {
      setLoading(false);
    }
  }, [id, toastError]);

  useEffect(() => {
    let active = true;
    api
      .getAdminOrderById(id)
      .then((res) => {
        if (!active) return;
        const o = res.data;
        setOrder(o);
        const validNext = ALLOWED_TRANSITIONS[o.orderStatus] || [];
        setNextStatus(validNext[0] || "");
        setPaymentStatus(o.paymentStatus);
        setTracking({
          carrier: o.tracking?.carrier || "",
          trackingNumber: o.tracking?.trackingNumber || "",
          url: o.tracking?.url || "",
        });
        setAdminNote(o.adminNote || "");
      })
      .catch((err) => {
        if (active) toastError(err.message || "Failed to load order");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, toastError]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    setBusy(true);
    try {
      await api.updateAdminOrderStatus(id, { orderStatus: nextStatus, note: statusNote });
      setStatusNote("");
      success(`Order moved to ${nextStatus}`);
      loadOrder();
    } catch (err) {
      toastError(err.message || "Failed to update status");
    } finally {
      setBusy(false);
    }
  };

  const handlePaymentUpdate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.updateAdminOrderPayment(id, { paymentStatus, note: paymentNote });
      setPaymentNote("");
      success("Payment status updated");
      loadOrder();
    } catch (err) {
      toastError(err.message || "Failed to update payment");
    } finally {
      setBusy(false);
    }
  };

  const handleTrackingSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.updateAdminOrderTracking(id, tracking);
      success("Tracking saved");
      loadOrder();
    } catch (err) {
      toastError(err.message || "Failed to save tracking");
    } finally {
      setBusy(false);
    }
  };

  const handleNotesSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.updateAdminOrderNotes(id, { adminNote });
      success("Internal note saved");
      loadOrder();
    } catch (err) {
      toastError(err.message || "Failed to save note");
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOrder = async () => {
    setBusy(true);
    try {
      await api.cancelAdminOrder(id, { note: "Cancelled by admin" });
      setCancelOpen(false);
      success("Order cancelled and reserved stock restored");
      loadOrder();
    } catch (err) {
      toastError(err.message || "Failed to cancel order");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrder = async () => {
    setBusy(true);
    try {
      const res = await api.deleteAdminOrder(id);
      setDeleteOpen(false);
      success(
        res.data?.restocked
          ? `Order ${order.orderNumber} deleted and stock restored`
          : `Order ${order.orderNumber} deleted`
      );
      navigate("/admin/orders", { replace: true });
    } catch (err) {
      toastError(err.message || "Failed to delete order");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="skeleton-shimmer h-96 rounded-2xl" />;
  }

  if (!order) {
    return <p className="text-sm text-crimson">Order not found.</p>;
  }

  const validTransitions = ALLOWED_TRANSITIONS[order.orderStatus] || [];
  const canCancel = ["pending", "confirmed", "processing"].includes(order.orderStatus);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-ivory sm:text-3xl">
              {order.orderNumber}
            </h1>
            <StatusBadge status={order.orderStatus} type="order" />
            <StatusBadge status={order.paymentStatus} type="payment" />
          </div>
          <p className="mt-1 text-xs text-mist">Placed {formatDateTime(order.createdAt)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-brass/40 bg-amber-brass/10 px-4 py-2.5 text-xs font-bold text-amber-brass hover:bg-amber-brass hover:text-obsidian"
            >
              <Ban className="h-4 w-4" /> Cancel &amp; Restock
            </button>
          )}
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-crimson/50 bg-crimson/15 px-4 py-2.5 text-xs font-bold text-crimson hover:bg-crimson hover:text-white"
          >
            <Trash2 className="h-4 w-4" /> Delete Order
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Items + Customer */}
        <div className="space-y-6 lg:col-span-7">
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-ivory">Customer &amp; Shipping</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-mist uppercase">Recipient</p>
                <p className="mt-0.5 font-semibold text-ivory">{order.customer?.fullName}</p>
                <p className="font-mono text-xs text-gold-light">{order.customer?.phone}</p>
                {order.customer?.email && <p className="text-xs text-mist">{order.customer.email}</p>}
              </div>
              <div>
                <p className="text-xs text-mist uppercase">Address</p>
                <p className="mt-0.5 text-ivory">
                  {order.customer?.address}, {order.customer?.city}
                </p>
                {order.customer?.landmark && (
                  <p className="text-xs text-mist">Landmark: {order.customer.landmark}</p>
                )}
                {order.customer?.notes && (
                  <p className="mt-1 text-xs text-amber-brass">Note: {order.customer.notes}</p>
                )}
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-ivory">Items Snapshot</h2>
            <div className="mt-4 divide-y divide-white/8">
              {order.items?.map((item) => (
                <div key={item.productId} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-ivory">{item.name}</p>
                    <p className="font-mono text-xs text-mist">
                      {item.sku} • {item.quantity} × {formatPKR(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-ivory">
                    {formatPKR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-mist">
                <span>Payment Method</span>
                <span className="text-ivory">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between text-mist">
                <span>Subtotal</span>
                <span className="font-mono text-ivory">{formatPKR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-mist">
                <span>Shipping</span>
                <span className="font-mono text-ivory">{formatPKR(order.shippingFee)}</span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold text-gold-light">
                <span>Total</span>
                <span className="font-mono">{formatPKR(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-ivory">Audit Timeline</h2>
            <div className="mt-4 space-y-3">
              {(order.statusHistory || []).map((entry, idx) => (
                <div key={idx} className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <StatusBadge status={entry.status} type="order" />
                    <span className="ml-2 text-mist/70">({entry.changedByRole})</span>
                    {entry.note && <p className="mt-1 text-mist">{entry.note}</p>}
                  </div>
                  <span className="font-mono text-mist/70">{formatDateTime(entry.at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Actions */}
        <div className="space-y-6 lg:col-span-5">
          {validTransitions.length > 0 && (
            <form onSubmit={handleStatusUpdate} className="glass-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-serif text-lg font-semibold text-ivory">Order Status Transition</h2>
              <FormField label="Next Status">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className={inputClass}
                >
                  {validTransitions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Note (Optional)">
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Phone confirmed, packed..."
                  className={inputClass}
                />
              </FormField>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gold px-4 py-2.5 text-xs font-bold text-obsidian hover:bg-gold-light"
              >
                Update Status
              </button>
            </form>
          )}

          <form onSubmit={handlePaymentUpdate} className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-ivory">Payment Verification</h2>
            <FormField label="Payment Status">
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className={inputClass}
              >
                {["unpaid", "pending_verification", "paid", "refunded"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Verification Note">
              <input
                type="text"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                placeholder="Receipt # / COD collected..."
                className={inputClass}
              />
            </FormField>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl border border-emerald-glow/40 bg-emerald-dial/40 px-4 py-2.5 text-xs font-bold text-ivory hover:bg-emerald-dial"
            >
              Update Payment
            </button>
          </form>

          <form onSubmit={handleTrackingSave} className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-gold" />
              <h2 className="font-serif text-lg font-semibold text-ivory">Courier Tracking</h2>
            </div>
            <FormField label="Carrier">
              <input
                type="text"
                value={tracking.carrier}
                onChange={(e) => setTracking({ ...tracking, carrier: e.target.value })}
                placeholder="TCS, Leopards, Trax..."
                className={inputClass}
              />
            </FormField>
            <FormField label="Tracking Number">
              <input
                type="text"
                value={tracking.trackingNumber}
                onChange={(e) => setTracking({ ...tracking, trackingNumber: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <FormField label="Tracking URL">
              <input
                type="url"
                value={tracking.url}
                onChange={(e) => setTracking({ ...tracking, url: e.target.value })}
                placeholder="https://..."
                className={inputClass}
              />
            </FormField>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slatecard px-4 py-2.5 text-xs font-semibold text-ivory hover:border-gold/50"
            >
              <Save className="h-3.5 w-3.5 text-gold" /> Save Tracking
            </button>
          </form>

          <form onSubmit={handleNotesSave} className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-ivory">Internal Admin Note</h2>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Private notes visible only to admins..."
              className={inputClass}
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl border border-white/15 bg-slatecard px-4 py-2.5 text-xs font-semibold text-ivory hover:border-gold/50"
            >
              Save Note
            </button>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel Order & Restore Stock?"
        description="This will mark the order cancelled and restore reserved stock back to inventory once. You can also edit the cancellation note below."
        confirmLabel="Cancel Order"
        loading={busy}
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelOpen(false)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Permanently Delete Order ${order.orderNumber}?`}
        description="This permanently deletes the order from the database. If the order is still unshipped (pending, confirmed, or processing), reserved stock will be returned to inventory."
        confirmLabel="Delete Permanently"
        loading={busy}
        onConfirm={handleDeleteOrder}
        onCancel={() => setDeleteOpen(false)}
      />
    </PageTransition>
  );
};
