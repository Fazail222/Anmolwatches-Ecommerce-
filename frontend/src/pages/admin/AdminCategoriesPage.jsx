import { Edit, Plus, Power } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";

const EMPTY_CAT = { name: "", slug: "", description: "", sortOrder: "0", isActive: true };

export const AdminCategoriesPage = () => {
  const { success, error: toastError } = useToast();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_CAT);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.getAdminCategories({ limit: 100 });
      setCategories(res.data || []);
    } catch (err) {
      toastError(err.message || "Failed to load categories");
    }
  }, [toastError]);

  useEffect(() => {
    let active = true;
    api
      .getAdminCategories({ limit: 100 })
      .then((res) => {
        if (active) setCategories(res.data || []);
      })
      .catch((err) => {
        if (active) toastError(err.message || "Failed to load categories");
      });
    return () => {
      active = false;
    };
  }, [toastError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description,
        sortOrder: Number(form.sortOrder || 0),
        isActive: form.isActive,
      };
      if (editingId) {
        await api.updateAdminCategory(editingId, payload);
        success("Category updated");
      } else {
        await api.createAdminCategory(payload);
        success("Category created");
      }
      setForm(EMPTY_CAT);
      setEditingId(null);
      load();
    } catch (err) {
      toastError(err.message || "Could not save category");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat) => {
    try {
      if (cat.isActive) {
        await api.deactivateAdminCategory(cat._id);
        success("Category deactivated");
      } else {
        await api.updateAdminCategory(cat._id, { isActive: true });
        success("Category activated");
      }
      load();
    } catch (err) {
      toastError(err.message || "Failed to update category");
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Taxonomy</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory">Categories</h1>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6">
        <h2 className="font-serif text-xl font-semibold text-ivory">
          {editingId ? "Edit Category" : "Add Category"}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <FormField label="Name" required>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Slug (optional)">
            <input
              type="text"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Sort Order">
            <input
              type="number"
              min="0"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Description">
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
            />
          </FormField>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm text-ivory">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="accent-gold"
            />
            Active on storefront
          </label>
          <div className="flex gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_CAT);
                }}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-mist"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-obsidian hover:bg-gold-light"
            >
              <Plus className="h-3.5 w-3.5" />
              {saving ? "Saving..." : editingId ? "Update Category" : "Create Category"}
            </button>
          </div>
        </div>
      </form>

      <div className="glass-panel overflow-hidden rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 bg-obsidian/60 text-xs tracking-wider text-mist uppercase">
            <tr>
              <th className="px-4 py-3.5">Name</th>
              <th className="px-4 py-3.5">Slug</th>
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {categories.map((cat) => (
              <tr key={cat._id}>
                <td className="px-4 py-3.5 font-medium text-ivory">{cat.name}</td>
                <td className="px-4 py-3.5 font-mono text-xs text-mist">{cat.slug}</td>
                <td className="px-4 py-3.5 font-mono text-xs text-mist">{cat.sortOrder}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs ${
                      cat.isActive
                        ? "bg-emerald-dial/35 text-emerald-glow"
                        : "bg-crimson/20 text-crimson"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat._id);
                        setForm({
                          name: cat.name,
                          slug: cat.slug,
                          description: cat.description || "",
                          sortOrder: String(cat.sortOrder ?? 0),
                          isActive: cat.isActive,
                        });
                      }}
                      className="rounded-lg border border-white/10 p-1.5 text-mist hover:text-ivory"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(cat)}
                      className="rounded-lg border border-white/10 p-1.5 text-mist hover:text-gold-light"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageTransition>
  );
};
