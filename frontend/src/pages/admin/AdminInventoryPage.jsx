import { ArrowDown, ArrowUp, Download, RefreshCw, Sliders, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";
import { formatDateTime } from "../../utils/format.js";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

// Shown in the ledger note so every change explains itself.
const REASONS = {
  restock: "Restock",
  damaged: "Damaged / defective",
  returned: "Customer return",
  count: "Stock count correction",
  other: "Other",
};

const statusOf = (item) =>
  item.stock <= 0 ? "out" : item.isLowStock ? "low" : "ok";

const STATUS = {
  out: { label: "Out", pill: "bg-crimson/20 text-crimson" },
  low: { label: "Low", pill: "bg-amber-brass/20 text-amber-brass" },
  ok: { label: "In stock", pill: "bg-white/10 text-ivory" },
};

const downloadCsv = (filename, rows) => {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
};

const tabBtn = (on) =>
  `rounded-lg px-4 py-2 text-xs font-semibold transition ${on ? "bg-gold text-obsidian" : "text-mist hover:text-ivory"}`;

/* ------------------------------------------------------------------ */
/* Adjust dialog: one product or many                                  */
/* ------------------------------------------------------------------ */

const AdjustDialog = ({ targets, onClose, onDone }) => {
  const { error: toastError } = useToast();
  const single = targets.length === 1 ? targets[0] : null;
  const [mode, setMode] = useState("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("restock");
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && !progress && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, progress]);

  const n = Number(amount);
  const valid = amount !== "" && Number.isInteger(n) && n >= 0;
  const plan = targets.map((t) => {
    const delta = !valid ? 0 : mode === "add" ? n : mode === "remove" ? -n : n - t.stock;
    return { item: t, delta, after: t.stock + delta };
  });
  const negative = plan.filter((p) => p.after < 0);
  const changing = plan.filter((p) => p.delta !== 0);
  const needsNote = reason === "other" && note.trim().length < 3;
  const canSubmit = valid && changing.length > 0 && negative.length === 0 && !needsNote && !progress;

  const submit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    const fullNote = note.trim() ? `${REASONS[reason]}: ${note.trim()}` : REASONS[reason];
    const results = [];
    setProgress({ done: 0, total: changing.length });
    // Sequential so stock checks on the server see each change in order.
    for (const p of changing) {
      try {
        const res = await api.adjustAdminInventory(p.item._id, {
          delta: p.delta,
          reason: "admin_adjustment",
          note: fullNote,
        });
        results.push({ ...p, ok: true, stock: res?.data?.stock ?? p.after });
      } catch (err) {
        results.push({ ...p, ok: false, message: err.message });
      }
      setProgress({ done: results.length, total: changing.length });
    }
    const failed = results.filter((r) => !r.ok);
    if (failed.length) toastError(`${failed.length} of ${results.length} updates failed: ${failed[0].message || "unknown error"}`);
    onDone(results, fullNote);
  };

  const quick = [1, 5, 10, 25];

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => !progress && onClose()} />
      <form
        onSubmit={submit}
        className="relative z-10 max-h-[92vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-t-2xl border border-white/15 bg-charcoal p-6 shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ivory">
              {single ? single.name : `Adjust ${targets.length} products`}
            </h2>
            {single && (
              <p className="mt-1 text-xs text-mist">
                {single.sku} · current stock <strong className="font-mono text-ivory">{single.stock}</strong>
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} disabled={!!progress} aria-label="Close" className="rounded-lg p-1 text-mist hover:text-ivory">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="inline-flex w-full rounded-xl border border-white/10 bg-obsidian p-1">
          {[
            ["add", "Add"],
            ["remove", "Remove"],
            ["set", "Set to"],
          ].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setMode(k)} className={`flex-1 ${tabBtn(mode === k)}`}>
              {l}
            </button>
          ))}
        </div>

        <FormField label={mode === "set" ? "Exact stock count" : "Quantity"} required>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputClass}
            />
            {mode !== "set" &&
              quick.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAmount(String(q))}
                  className="hidden shrink-0 rounded-lg border border-white/10 px-3 text-xs text-mist hover:text-ivory sm:block"
                >
                  {q}
                </button>
              ))}
          </div>
        </FormField>

        <FormField label="Reason" required>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass}>
            {Object.entries(REASONS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={reason === "other" ? "Note" : "Note (optional)"} required={reason === "other"}>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Supplier invoice, inspection ref…"
            className={inputClass}
          />
        </FormField>

        {/* Preview of exactly what will change */}
        {valid && (
          <div className="rounded-xl border border-white/10 bg-obsidian/60 p-3 text-xs">
            <ul className="max-h-40 space-y-1.5 overflow-y-auto">
              {plan.map((p) => (
                <li key={p.item._id} className="flex items-center justify-between gap-3">
                  <span className="truncate text-mist">{p.item.name}</span>
                  <span className={`shrink-0 font-mono ${p.after < 0 ? "text-crimson" : "text-ivory"}`}>
                    {p.item.stock} → {p.after}
                    {p.delta !== 0 && <span className="ml-1.5 text-mist">({p.delta > 0 ? `+${p.delta}` : p.delta})</span>}
                  </span>
                </li>
              ))}
            </ul>
            {negative.length > 0 && (
              <p className="mt-2 text-crimson">
                {negative.length === 1 ? "This would" : `${negative.length} products would`} go below zero. Lower the quantity.
              </p>
            )}
            {negative.length === 0 && changing.length === 0 && <p className="mt-2 text-mist">Nothing would change.</p>}
          </div>
        )}

        {progress && (
          <div>
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-white transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-mist">
              Updating {progress.done} of {progress.total}…
            </p>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={!!progress} className="rounded-xl border border-white/15 px-4 py-2 text-xs text-mist">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-xl bg-gold px-5 py-2 text-xs font-bold text-obsidian hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-40"
          >
            {progress ? "Updating…" : changing.length > 1 ? `Update ${changing.length} products` : "Apply adjustment"}
          </button>
        </div>
      </form>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export const AdminInventoryPage = () => {
  const { success, error: toastError } = useToast();
  const [params, setParams] = useSearchParams();

  // Tab, page, search and filter live in the URL, so refresh and shared links keep your place.
  const tab = params.get("tab") === "logs" ? "logs" : "stock";
  const stockPage = Number(params.get("page")) || 1;
  const logsPage = Number(params.get("lpage")) || 1;
  const search = params.get("q") || "";
  const lowStockOnly = params.get("low") === "1";

  const setParam = useCallback(
    (patch) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([k, v]) =>
            v === undefined || v === null || v === "" || v === false || v === 1 && k.endsWith("page")
              ? next.delete(k)
              : next.set(k, String(v)),
          );
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const [searchInput, setSearchInput] = useState(search);
  const [items, setItems] = useState([]);
  const [stockMeta, setStockMeta] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logsMeta, setLogsMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedAt, setLoadedAt] = useState(null);

  const [sort, setSort] = useState({ key: "stock", dir: "asc" });
  const [selected, setSelected] = useState(() => new Set());
  const [dialogTargets, setDialogTargets] = useState(null);
  const [lastChange, setLastChange] = useState(null);
  const [logFilter, setLogFilter] = useState("all");

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== search) setParam({ q: searchInput.trim(), page: 1 });
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput, search, setParam]);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  // Load the current tab
  useEffect(() => {
    let active = true;
    setLoading(true);
    const req =
      tab === "stock"
        ? api.getAdminInventory({ search, lowStockOnly: lowStockOnly ? "true" : undefined, page: stockPage, limit: 20 })
        : api.getAdminInventoryLogs({ page: logsPage, limit: 20 });
    req
      .then((res) => {
        if (!active) return;
        if (tab === "stock") {
          setItems(res.data || []);
          setStockMeta(res.meta || null);
        } else {
          setLogs(res.data || []);
          setLogsMeta(res.meta || null);
        }
        setLoadedAt(new Date());
      })
      .catch((err) => active && toastError(err.message || "Failed to load inventory"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [tab, search, lowStockOnly, stockPage, logsPage, reloadKey, toastError]);

  // Selection is per page
  useEffect(() => setSelected(new Set()), [tab, search, lowStockOnly, stockPage]);

  // Coming back to the tab after a while pulls fresh numbers
  useEffect(() => {
    const onFocus = () => loadedAt && Date.now() - loadedAt.getTime() > 30000 && refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadedAt, refresh]);

  // Undo banner disappears after 12 seconds
  useEffect(() => {
    if (!lastChange) return undefined;
    const t = setTimeout(() => setLastChange(null), 12000);
    return () => clearTimeout(t);
  }, [lastChange]);

  const sortedItems = useMemo(() => {
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...items].sort((a, b) => {
      const va = a[sort.key] ?? "";
      const vb = b[sort.key] ?? "";
      return (typeof va === "number" ? va - vb : String(va).localeCompare(String(vb))) * dir;
    });
  }, [items, sort]);

  const counts = useMemo(
    () => items.reduce((acc, it) => ({ ...acc, [statusOf(it)]: acc[statusOf(it)] + 1 }), { out: 0, low: 0, ok: 0 }),
    [items],
  );

  const visibleLogs = useMemo(
    () => logs.filter((l) => logFilter === "all" || (logFilter === "in" ? l.delta > 0 : l.delta < 0)),
    [logs, logFilter],
  );

  const applyResults = (results, label, isUndo = false) => {
    const ok = results.filter((r) => r.ok);
    if (!ok.length) return;
    const byId = new Map(ok.map((r) => [r.item._id, r]));
    setItems((prev) =>
      prev.map((it) => {
        const r = byId.get(it._id);
        if (!r) return it;
        const stock = r.stock;
        return { ...it, stock, isLowStock: stock > 0 && stock <= (it.effectiveLowStockThreshold ?? 0) };
      }),
    );
    success(ok.length === 1 ? `Stock updated for ${ok[0].item.name}` : `Stock updated for ${ok.length} products`);
    setLastChange(isUndo ? null : { entries: ok.map((r) => ({ item: { ...r.item, stock: r.stock }, delta: r.delta })), label });
    setSelected(new Set());
    // Re-sync with the server in the background (filters may now exclude some rows).
    setTimeout(refresh, 600);
  };

  const undo = async () => {
    const change = lastChange;
    setLastChange(null);
    const results = [];
    for (const e of change.entries) {
      try {
        const res = await api.adjustAdminInventory(e.item._id, {
          delta: -e.delta,
          reason: "admin_adjustment",
          note: `Undo: ${change.label}`,
        });
        results.push({ item: e.item, delta: -e.delta, ok: true, stock: res?.data?.stock ?? e.item.stock - e.delta });
      } catch (err) {
        results.push({ ok: false });
        toastError(`Couldn’t undo ${e.item.name}: ${err.message}`);
      }
    }
    applyResults(results, "", true);
  };

  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  const SortTh = ({ k, children, className = "" }) => (
    <th className={`px-4 py-3.5 ${className}`} aria-sort={sort.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-ivory">
        {children}
        {sort.key === k && (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );

  const allSelected = items.length > 0 && selected.size === items.length;
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(items.map((i) => i._id)));
  const toggleOne = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const exportCsv = () => {
    if (tab === "stock") {
      downloadCsv(`inventory-page-${stockPage}.csv`, [
        ["Product", "SKU", "Stock", "Threshold", "Status"],
        ...sortedItems.map((i) => [i.name, i.sku, i.stock, i.effectiveLowStockThreshold, STATUS[statusOf(i)].label]),
      ]);
    } else {
      downloadCsv(`inventory-ledger-page-${logsPage}.csv`, [
        ["Date", "Watch", "SKU", "Reason", "Change", "After", "Order", "Note"],
        ...visibleLogs.map((l) => [
          formatDateTime(l.createdAt),
          l.productId?.name,
          l.productId?.sku,
          l.reason,
          l.delta,
          l.stockAfter,
          l.orderId?.orderNumber,
          l.note,
        ]),
      ]);
    }
  };

  const toolBtn = "inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-mist transition hover:border-white/30 hover:text-ivory";

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-ivory">Inventory &amp; ledger</h1>
          {loadedAt && <p className="mt-1 text-xs text-mist">Updated {loadedAt.toLocaleTimeString()}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={refresh} className={toolBtn} aria-label="Refresh">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button type="button" onClick={exportCsv} className={toolBtn}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <div className="inline-flex rounded-xl border border-white/10 bg-charcoal p-1">
            <button type="button" onClick={() => setParam({ tab: undefined })} className={tabBtn(tab === "stock")}>
              Stock levels
            </button>
            <button type="button" onClick={() => setParam({ tab: "logs" })} className={tabBtn(tab === "logs")}>
              Audit ledger
            </button>
          </div>
        </div>
      </div>

      {lastChange && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-elevated px-4 py-3 text-sm">
          <span className="text-ivory">
            Adjusted {lastChange.entries.length === 1 ? lastChange.entries[0].item.name : `${lastChange.entries.length} products`}.
          </span>
          <button type="button" onClick={undo} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ivory underline underline-offset-4">
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </button>
        </div>
      )}

      {tab === "stock" ? (
        <>
          <div className="grid grid-cols-3 gap-3 sm:max-w-md">
            {[
              ["out", "Out of stock"],
              ["low", "Low stock"],
              ["ok", "Healthy"],
            ].map(([k, l]) => (
              <div key={k} className="rounded-xl border border-white/10 px-4 py-3">
                <p className="font-mono text-2xl font-semibold text-ivory">{counts[k]}</p>
                <p className="text-xs text-mist">{l}</p>
              </div>
            ))}
          </div>
          <p className="-mt-3 text-[11px] text-mist">Counts and sorting cover the products on this page.</p>

          <div className="flex flex-wrap items-center gap-4">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or SKU"
              className={`${inputClass} sm:max-w-xs`}
            />
            <label className="flex items-center gap-2 text-sm text-ivory">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setParam({ low: e.target.checked ? "1" : undefined, page: 1 })}
                className="accent-gold"
              />
              Low stock only
            </label>
            {selected.size > 0 && (
              <button
                type="button"
                onClick={() => setDialogTargets(items.filter((i) => selected.has(i._id)))}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-obsidian hover:bg-gold-light"
              >
                <Sliders className="h-3.5 w-3.5" /> Adjust {selected.size} selected
              </button>
            )}
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-obsidian/60 text-xs tracking-wider text-mist">
                  <tr>
                    <th className="w-10 px-4 py-3.5">
                      <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all on this page" className="accent-gold" />
                    </th>
                    <SortTh k="name">Product</SortTh>
                    <SortTh k="sku" className="hidden md:table-cell">SKU</SortTh>
                    <SortTh k="stock">Stock</SortTh>
                    <th className="hidden px-4 py-3.5 sm:table-cell">Threshold</th>
                    <th className="px-4 py-3.5 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className={`divide-y divide-white/8 transition-opacity ${loading ? "opacity-50" : ""}`}>
                  {sortedItems.map((item) => {
                    const st = statusOf(item);
                    const thr = item.effectiveLowStockThreshold || 0;
                    const fill = Math.min(100, thr ? (item.stock / (thr * 3)) * 100 : item.stock > 0 ? 100 : 0);
                    return (
                      <tr key={item._id} className={selected.has(item._id) ? "bg-white/[0.04]" : ""}>
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={selected.has(item._id)}
                            onChange={() => toggleOne(item._id)}
                            aria-label={`Select ${item.name}`}
                            className="accent-gold"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-ivory">{item.name}</p>
                          <p className="font-mono text-[11px] text-mist md:hidden">{item.sku}</p>
                        </td>
                        <td className="hidden px-4 py-3.5 font-mono text-xs text-mist md:table-cell">{item.sku}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="w-8 font-mono text-sm font-bold text-ivory">{item.stock}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS[st].pill}`}>{STATUS[st].label}</span>
                          </div>
                          <div className="mt-1.5 hidden h-1 w-24 overflow-hidden rounded-full bg-white/10 sm:block">
                            <div className="h-full bg-white/70" style={{ width: `${fill}%` }} />
                          </div>
                        </td>
                        <td className="hidden px-4 py-3.5 font-mono text-xs text-mist sm:table-cell">{thr}</td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setDialogTargets([item])}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-ivory hover:bg-gold hover:text-obsidian"
                          >
                            <Sliders className="h-3.5 w-3.5" /> Adjust
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && items.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-mist">
                        {search || lowStockOnly ? "No products match these filters." : "No products yet."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination meta={stockMeta} onPageChange={(p) => setParam({ page: p })} />
        </>
      ) : (
        <>
          <div className="inline-flex rounded-xl border border-white/10 bg-charcoal p-1">
            {[
              ["all", "All changes"],
              ["in", "Stock in"],
              ["out", "Stock out"],
            ].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setLogFilter(k)} className={tabBtn(logFilter === k)}>
                {l}
              </button>
            ))}
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-obsidian/60 text-xs tracking-wider text-mist">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Watch</th>
                    <th className="hidden px-4 py-3.5 md:table-cell">Reason</th>
                    <th className="px-4 py-3.5">Change</th>
                    <th className="px-4 py-3.5">After</th>
                    <th className="hidden px-4 py-3.5 sm:table-cell">Note / ref</th>
                  </tr>
                </thead>
                <tbody className={`divide-y divide-white/8 transition-opacity ${loading ? "opacity-50" : ""}`}>
                  {visibleLogs.map((log) => (
                    <tr key={log._id}>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-mist">{formatDateTime(log.createdAt)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ivory">{log.productId?.name || "—"}</p>
                        <p className="font-mono text-[11px] text-mist">{log.productId?.sku}</p>
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs text-mist md:table-cell">{log.reason}</td>
                      <td className={`px-4 py-3 font-mono text-xs font-bold ${log.delta >= 0 ? "text-ivory" : "text-crimson"}`}>
                        {log.delta > 0 ? `+${log.delta}` : log.delta}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ivory">{log.stockAfter}</td>
                      <td className="hidden px-4 py-3 text-xs text-mist sm:table-cell">
                        {log.orderId?.orderNumber && <span className="mr-2 font-mono text-ivory">{log.orderId.orderNumber}</span>}
                        {log.note}
                      </td>
                    </tr>
                  ))}
                  {!loading && visibleLogs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-mist">
                        No ledger entries here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination meta={logsMeta} onPageChange={(p) => setParam({ lpage: p })} />
        </>
      )}

      {dialogTargets && (
        <AdjustDialog
          targets={dialogTargets}
          onClose={() => setDialogTargets(null)}
          onDone={(results, label) => {
            setDialogTargets(null);
            applyResults(results, label);
          }}
        />
      )}
    </PageTransition>
  );
};