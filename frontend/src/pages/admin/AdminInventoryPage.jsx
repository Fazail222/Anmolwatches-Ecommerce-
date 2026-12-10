import { Sliders, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";
import { formatDateTime } from "../../utils/format.js";

export const AdminInventoryPage = () => {
  const { success, error: toastError } = useToast();
  const [tab, setTab] = useState("stock");

  const [items, setItems] = useState([]);
  const [stockMeta, setStockMeta] = useState(null);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [stockPage, setStockPage] = useState(1);

  const [logs, setLogs] = useState([]);
  const [logsMeta, setLogsMeta] = useState(null);
  const [logsPage, setLogsPage] = useState(1);

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [delta, setDelta] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadStock = useCallback(async () => {
    try {
      const res = await api.getAdminInventory({
        search,
        lowStockOnly: lowStockOnly ? "true" : undefined,
        page: stockPage,
        limit: 20,
      });
      setItems(res.data || []);
      setStockMeta(res.meta || null);
    } catch (err) {
      toastError(err.message || "Failed to load inventory");
    }
  }, [search, lowStockOnly, stockPage, toastError]);

  useEffect(() => {
    let active = true;
    if (tab === "stock") {
      api
        .getAdminInventory({
          search,
          lowStockOnly: lowStockOnly ? "true" : undefined,
          page: stockPage,
          limit: 20,
        })
        .then((res) => {
          if (!active) return;
          setItems(res.data || []);
          setStockMeta(res.meta || null);
        })
        .catch((err) => {
          if (active) toastError(err.message || "Failed to load inventory");
        });
    } else {
      api
        .getAdminInventoryLogs({ page: logsPage, limit: 20 })
        .then((res) => {
          if (!active) return;
          setLogs(res.data || []);
          setLogsMeta(res.meta || null);
        })
        .catch((err) => {
          if (active) toastError(err.message || "Failed to load inventory logs");
        });
    }
    return () => {
      active = false;
    };
  }, [tab, search, lowStockOnly, stockPage, logsPage, toastError]);

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSubmitting(true);
    try {
      await api.adjustAdminInventory(adjustTarget._id, {
        delta: Number(delta),
        reason: "admin_adjustment",
        note,
      });
      success(`Stock updated for ${adjustTarget.name}`);
      setAdjustTarget(null);
      setDelta("");
      setNote("");
      loadStock();
    } catch (err) {
      toastError(err.message || "Adjustment failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Warehouse</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory">
            Inventory &amp; Ledger
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-charcoal p-1">
          <button
            type="button"
            onClick={() => setTab("stock")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === "stock" ? "bg-gold text-obsidian" : "text-mist hover:text-ivory"
            }`}
          >
            Stock Levels
          </button>
          <button
            type="button"
            onClick={() => setTab("logs")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === "logs" ? "bg-gold text-obsidian" : "text-mist hover:text-ivory"
            }`}
          >
            Audit Ledger
          </button>
        </div>
      </div>

      {tab === "stock" ? (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setStockPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name or SKU..."
              className={`${inputClass} sm:max-w-xs`}
            />
            <label className="flex items-center gap-2 text-sm text-ivory">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => {
                  setStockPage(1);
                  setLowStockOnly(e.target.checked);
                }}
                className="accent-gold"
              />
              Low Stock Only
            </label>
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-obsidian/60 text-xs tracking-wider text-mist uppercase">
                  <tr>
                    <th className="px-4 py-3.5">Product</th>
                    <th className="px-4 py-3.5">SKU</th>
                    <th className="px-4 py-3.5">Stock</th>
                    <th className="px-4 py-3.5">Threshold</th>
                    <th className="px-4 py-3.5 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {items.map((item) => (
                    <tr key={item._id}>
                      <td className="px-4 py-3.5 font-medium text-ivory">{item.name}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-mist">{item.sku}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                            item.stock === 0
                              ? "bg-crimson/20 text-crimson"
                              : item.isLowStock
                                ? "bg-amber-brass/20 text-amber-brass"
                                : "bg-emerald-dial/35 text-emerald-glow"
                          }`}
                        >
                          {item.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-mist">
                        {item.effectiveLowStockThreshold}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setAdjustTarget(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold-light hover:bg-gold hover:text-obsidian"
                        >
                          <Sliders className="h-3.5 w-3.5" /> Adjust
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination meta={stockMeta} onPageChange={setStockPage} />
        </>
      ) : (
        <>
          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-obsidian/60 text-xs tracking-wider text-mist uppercase">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Watch</th>
                    <th className="px-4 py-3.5">Reason</th>
                    <th className="px-4 py-3.5">Delta</th>
                    <th className="px-4 py-3.5">After</th>
                    <th className="px-4 py-3.5">Note / Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td className="px-4 py-3 text-xs text-mist">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ivory">{log.productId?.name || "—"}</p>
                        <p className="font-mono text-[11px] text-mist">{log.productId?.sku}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-mist">{log.reason}</td>
                      <td
                        className={`px-4 py-3 font-mono text-xs font-bold ${
                          log.delta >= 0 ? "text-emerald-glow" : "text-crimson"
                        }`}
                      >
                        {log.delta > 0 ? `+${log.delta}` : log.delta}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ivory">{log.stockAfter}</td>
                      <td className="px-4 py-3 text-xs text-mist">
                        {log.orderId?.orderNumber && (
                          <span className="mr-2 font-mono text-gold-light">
                            {log.orderId.orderNumber}
                          </span>
                        )}
                        {log.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination meta={logsMeta} onPageChange={setLogsPage} />
        </>
      )}

      {/* Adjustment Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setAdjustTarget(null)}
          />
          <form
            onSubmit={handleAdjustSubmit}
            className="relative z-10 w-full max-w-md rounded-2xl border border-gold/25 bg-charcoal p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-ivory">
                Adjust Stock: {adjustTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-lg p-1 text-mist hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-mist">
              Current Stock: <strong className="font-mono text-ivory">{adjustTarget.stock}</strong>
            </p>
            <FormField
              label="Delta (positive to add, negative to deduct)"
              required
              hint="e.g. 5 or -2 (cannot result in negative stock)"
            >
              <input
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Audit Reason / Note" required>
              <input
                type="text"
                required
                minLength={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Restock shipment / damaged inspection..."
                className={inputClass}
              />
            </FormField>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-mist"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gold px-5 py-2 text-xs font-bold text-obsidian hover:bg-gold-light"
              >
                {submitting ? "Updating..." : "Apply Adjustment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </PageTransition>
  );
};
