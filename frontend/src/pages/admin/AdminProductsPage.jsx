import { Edit, Eye, EyeOff, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";
import { inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";
import { formatPKR } from "../../utils/format.js";

export const AdminProductsPage = () => {
  const { success, error: toastError } = useToast();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState("");
  const [publishedFilter, setPublishedFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminProducts({
        search,
        isPublished: publishedFilter,
        page,
        limit: 15,
      });
      setProducts(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      toastError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [search, publishedFilter, page, toastError]);

  useEffect(() => {
    let active = true;
    api
      .getAdminProducts({
        search,
        isPublished: publishedFilter,
        page,
        limit: 15,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data || []);
        setMeta(res.meta || null);
      })
      .catch((err) => {
        if (active) toastError(err.message || "Failed to load products");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, publishedFilter, page, toastError]);

  const togglePublish = async (product) => {
    try {
      await api.updateAdminProduct(product._id, { isPublished: !product.isPublished });
      success(product.isPublished ? "Product unpublished" : "Product published");
      loadProducts();
    } catch (err) {
      toastError(err.message || "Could not update publish status");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteOrArchiveAdminProduct(deleteTarget._id);
      const action = res.data?.action;
      success(
        action === "archived"
          ? "Product archived (order history preserved)"
          : "Product deleted permanently"
      );
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toastError(err.message || "Failed to remove product");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Catalogue</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory">Products</h1>
        </div>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-bold text-obsidian hover:bg-gold-light"
        >
          <Plus className="h-4 w-4" /> New Watch
        </Link>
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
            placeholder="Search name, SKU, brand..."
            className={`${inputClass} pl-10`}
          />
        </div>
        <select
          value={publishedFilter}
          onChange={(e) => {
            setPage(1);
            setPublishedFilter(e.target.value);
          }}
          className="rounded-xl border border-white/12 bg-charcoal px-3.5 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="true">Published</option>
          <option value="false">Draft / Unpublished</option>
        </select>
      </div>

      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-obsidian/60 text-xs tracking-wider text-mist uppercase">
              <tr>
                <th className="px-4 py-3.5">Watch</th>
                <th className="px-4 py-3.5">SKU</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Visibility</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-mist">
                    Loading catalogue...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-mist">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p._id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-obsidian">
                          {p.images?.[0]?.url && (
                            <img
                              src={p.images[0].url}
                              alt={p.name}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-ivory">{p.name}</p>
                          <p className="text-xs text-mist">{p.categoryId?.name || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-mist">{p.sku}</td>
                    <td className="px-4 py-3.5 font-mono text-xs">
                      <span className="text-gold-light">{formatPKR(p.salePrice ?? p.price)}</span>
                      {p.salePrice != null && (
                        <span className="ml-1.5 text-mist/60 line-through">
                          {formatPKR(p.price)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-ivory">{p.stock}</td>
                    <td className="px-4 py-3.5">
                      {p.isArchived ? (
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-mist">
                          Archived
                        </span>
                      ) : p.isPublished ? (
                        <span className="rounded-full bg-emerald-dial/35 px-2.5 py-0.5 text-xs text-emerald-glow">
                          Published
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-brass/20 px-2.5 py-0.5 text-xs text-amber-brass">
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {!p.isArchived && (
                          <button
                            type="button"
                            onClick={() => togglePublish(p)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                              p.isPublished
                                ? "border-white/15 text-mist hover:border-amber-brass/40 hover:text-amber-brass"
                                : "border-emerald-glow/40 bg-emerald-dial/30 text-emerald-glow hover:bg-emerald-dial"
                            }`}
                          >
                            {p.isPublished ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" /> Unpublish
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" /> Publish
                              </>
                            )}
                          </button>
                        )}
                        <Link
                          to={`/admin/products/${p._id}/edit`}
                          className="rounded-lg border border-white/10 p-1.5 text-mist hover:border-gold/40 hover:text-ivory"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        {!p.isArchived && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="rounded-lg border border-white/10 p-1.5 text-mist hover:border-crimson/40 hover:text-crimson"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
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
        title="Remove or Archive Product?"
        description={`"${deleteTarget?.name}" will be permanently deleted if it has no order history, or archived automatically if referenced by existing orders.`}
        confirmLabel="Confirm"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PageTransition>
  );
};
