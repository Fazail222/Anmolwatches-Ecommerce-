import { ArrowLeft, ArrowRight, ImagePlus, Link2, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";

const EMPTY_FORM = {
  name: "",
  slug: "",
  sku: "",
  description: "",
  categoryId: "",
  brand: "",
  price: "",
  salePrice: "",
  stock: "1",
  warranty: "",
  lowStockThreshold: "",
  isFeatured: false,
  isPublished: true,
  specifications: {
    movement: "",
    strapMaterial: "",
    caseMaterial: "",
    dialColor: "",
    caseSize: "",
    waterResistance: "",
  },
  seo: {
    title: "",
    description: "",
  },
};

export const AdminProductFormPage = ({ mode = "create" }) => {
  const { id } = useParams();
  const isEdit = mode === "edit" && Boolean(id);
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [images, setImages] = useState([]);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newImageAlt, setNewImageAlt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const catRes = await api.getAdminCategories({ limit: 100 });
        if (active) setCategories(catRes.data || []);

        if (isEdit) {
          const prodRes = await api.getAdminProductById(id);
          const p = prodRes.data;
          if (active && p) {
            setForm({
              name: p.name || "",
              slug: p.slug || "",
              sku: p.sku || "",
              description: p.description || "",
              categoryId: p.categoryId?._id || p.categoryId || "",
              brand: p.brand || "",
              price: String(p.price ?? ""),
              salePrice: p.salePrice != null ? String(p.salePrice) : "",
              stock: String(p.stock ?? 0),
              warranty: p.warranty || "",
              lowStockThreshold: p.lowStockThreshold != null ? String(p.lowStockThreshold) : "",
              isFeatured: Boolean(p.isFeatured),
              isPublished: Boolean(p.isPublished),
              specifications: {
                movement: p.specifications?.movement || "",
                strapMaterial: p.specifications?.strapMaterial || "",
                caseMaterial: p.specifications?.caseMaterial || "",
                dialColor: p.specifications?.dialColor || "",
                caseSize: p.specifications?.caseSize || "",
                waterResistance: p.specifications?.waterResistance || "",
              },
              seo: {
                title: p.seo?.title || "",
                description: p.seo?.description || "",
              },
            });
            setImages(p.images || []);
          }
        } else if (active && catRes.data?.[0]) {
          setForm((prev) => ({ ...prev, categoryId: prev.categoryId || catRes.data[0]._id }));
        }
      } catch (err) {
        if (active) toastError(err.message || "Failed to load product form");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, isEdit, toastError]);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("images", f));

      if (isEdit) {
        const res = await api.uploadProductImagesFiles(id, fd);
        setImages(res.data || []);
      } else {
        const res = await api.uploadImagesToCloudinary(fd);
        const uploaded = (res.data || []).map((img, idx) => ({
          url: img.url,
          publicId: img.publicId || "",
          alt: form.name.trim() || "Watch photo",
          sortOrder: images.length + idx,
        }));
        setImages((prev) => [...prev, ...uploaded]);
      }
      success(`${files.length} image(s) uploaded to Cloudinary`);
    } catch (err) {
      toastError(err.message || "Cloudinary upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddUrlImage = async () => {
    const url = newImageUrl.trim();
    if (!url) return;

    if (isEdit) {
      setUploading(true);
      try {
        const res = await api.attachProductImagesJson(id, [
          { url, alt: newImageAlt.trim() || form.name },
        ]);
        setImages(res.data || []);
        setNewImageUrl("");
        setNewImageAlt("");
        success("Image attached");
      } catch (err) {
        toastError(err.message || "Failed to attach image URL");
      } finally {
        setUploading(false);
      }
    } else {
      setImages((prev) => [
        ...prev,
        { url, alt: newImageAlt.trim() || form.name, sortOrder: prev.length },
      ]);
      setNewImageUrl("");
      setNewImageAlt("");
    }
  };

  const handleReorder = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const next = [...images];
    [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
    setImages(next);

    if (isEdit && next.every((img) => img._id)) {
      try {
        const res = await api.reorderProductImages(
          id,
          next.map((img) => img._id)
        );
        setImages(res.data || next);
      } catch (err) {
        toastError(err.message || "Reorder failed");
      }
    }
  };

  const handleRemoveImage = async (index) => {
    const next = images.filter((_, idx) => idx !== index);
    setImages(next);
    if (isEdit) {
      try {
        const res = await api.updateAdminProduct(id, { images: next });
        setImages(res.data?.images || next);
        success("Image removed");
      } catch (err) {
        toastError(err.message || "Could not remove image");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.isPublished && images.length === 0) {
      toastError("Please upload at least one image from your PC before publishing.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        sku: form.sku,
        description: form.description,
        categoryId: form.categoryId,
        brand: form.brand,
        price: Number(form.price),
        salePrice: form.salePrice !== "" ? Number(form.salePrice) : null,
        warranty: form.warranty,
        lowStockThreshold: form.lowStockThreshold !== "" ? Number(form.lowStockThreshold) : null,
        isFeatured: form.isFeatured,
        isPublished: form.isPublished,
        specifications: form.specifications,
        seo: form.seo,
        images,
      };

      if (isEdit) {
        await api.updateAdminProduct(id, payload);
        success("Product updated");
      } else {
        payload.stock = Number(form.stock || 0);
        const created = await api.createAdminProduct(payload);
        success(
          form.isPublished
            ? "Watch created and published on the customer storefront!"
            : "Watch saved as draft."
        );
        navigate(`/admin/products/${created.data._id}/edit`, { replace: true });
      }
    } catch (err) {
      toastError(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="skeleton-shimmer h-96 rounded-2xl" />;
  }

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Products
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-ivory">
            {isEdit ? "Edit Watch" : "Create New Watch"}
          </h1>
        </div>
      </div>

      {isEdit && !form.isPublished && (
        <div className="rounded-2xl border border-amber-brass/40 bg-amber-brass/10 p-4 text-sm text-amber-brass">
          This watch is currently a <strong>Draft</strong> and is hidden from the customer storefront.
          Check <strong>Published on Storefront</strong> below and click <strong>Save Changes</strong> to make it visible to customers.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="font-serif text-xl font-semibold text-ivory">Core Information</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Watch Name" required>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <FormField label="SKU" required>
              <input
                type="text"
                required
                minLength={2}
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="AW-CHR-001"
                className={inputClass}
              />
            </FormField>
            <FormField label="Category" required>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className={inputClass}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {!c.isActive ? "(Inactive)" : ""}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Brand">
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <FormField label="Slug (auto-generated if blank)">
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <FormField label="Warranty">
              <input
                type="text"
                value={form.warranty}
                onChange={(e) => setForm({ ...form, warranty: e.target.value })}
                placeholder="1 Year Movement Warranty"
                className={inputClass}
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Description (minimum 10 characters)" required>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={inputClass}
                />
              </FormField>
            </div>
          </div>
        </div>

        {/* Images — PC Cloudinary Upload First */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ivory">
                Product Photos (Upload from PC)
              </h2>
              <p className="mt-0.5 text-xs text-mist">
                Uploads JPEG, PNG, or WebP directly to Cloudinary (up to 6 images, 5 MB each).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUrlInput((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-mist hover:text-gold-light"
            >
              <Link2 className="h-3.5 w-3.5" />
              {showUrlInput ? "Hide URL option" : "Or attach by URL"}
            </button>
          </div>

          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gold/40 bg-obsidian/60 px-6 py-8 text-center transition hover:border-gold hover:bg-gold/5">
            <UploadCloud className={`h-9 w-9 text-gold ${uploading ? "animate-bounce" : ""}`} />
            <span className="mt-2 text-sm font-semibold text-ivory">
              {uploading ? "Uploading to Cloudinary..." : "Click to select watch photos from your PC"}
            </span>
            <span className="mt-1 text-xs text-mist">PNG, JPG, or WebP up to 5 MB</span>
            <input
              type="file"
              multiple
              disabled={uploading}
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {showUrlInput && (
            <div className="mt-4 flex flex-wrap gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Paste image URL (https://...)"
                className={`${inputClass} flex-1`}
              />
              <input
                type="text"
                value={newImageAlt}
                onChange={(e) => setNewImageAlt(e.target.value)}
                placeholder="Alt text"
                className={`${inputClass} sm:w-48`}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={handleAddUrlImage}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slatecard px-4 py-2.5 text-xs font-semibold text-ivory hover:border-gold/50"
              >
                <ImagePlus className="h-4 w-4 text-gold" /> Add URL
              </button>
            </div>
          )}

          {images.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={img._id || img.publicId || `${img.url}-${idx}`}
                  className="overflow-hidden rounded-xl border border-white/10 bg-obsidian p-2"
                >
                  <img
                    src={img.url}
                    alt={img.alt || form.name}
                    className="aspect-square w-full rounded-lg object-cover"
                  />
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorder(idx, -1)}
                        className="rounded p-1 text-mist hover:text-ivory disabled:opacity-30"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleReorder(idx, 1)}
                        className="rounded p-1 text-mist hover:text-ivory disabled:opacity-30"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="rounded p-1 text-crimson hover:bg-crimson/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pricing & Stock */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="font-serif text-xl font-semibold text-ivory">Pricing &amp; Inventory</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <FormField label="Price (PKR)" required>
              <input
                type="number"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <FormField label="Sale Price (Optional)">
              <input
                type="number"
                min="0"
                value={form.salePrice}
                onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <FormField
              label={isEdit ? "Current Stock (via Inventory)" : "Initial Stock"}
              hint={isEdit ? "Use Inventory page to adjust" : undefined}
            >
              <input
                type="number"
                min="0"
                disabled={isEdit}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className={`${inputClass} disabled:opacity-60`}
              />
            </FormField>
            <FormField label="Low-Stock Override">
              <input
                type="number"
                min="0"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                placeholder="Default setting"
                className={inputClass}
              />
            </FormField>
          </div>

          <div className="mt-5 flex flex-wrap gap-6">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ivory">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="h-4 w-4 accent-gold"
              />
              Published on Storefront (visible to customers)
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ivory">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="h-4 w-4 accent-gold"
              />
              Featured Product (show on Home Page)
            </label>
          </div>
        </div>

        {/* Specifications & SEO */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="font-serif text-xl font-semibold text-ivory">Specifications &amp; SEO</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              ["movement", "Movement"],
              ["caseSize", "Case Size"],
              ["caseMaterial", "Case Material"],
              ["dialColor", "Dial Color"],
              ["strapMaterial", "Strap Material"],
              ["waterResistance", "Water Resistance"],
            ].map(([key, label]) => (
              <FormField key={key} label={label}>
                <input
                  type="text"
                  value={form.specifications[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      specifications: { ...form.specifications, [key]: e.target.value },
                    })
                  }
                  className={inputClass}
                />
              </FormField>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="SEO Title">
              <input
                type="text"
                value={form.seo.title}
                onChange={(e) => setForm({ ...form, seo: { ...form.seo, title: e.target.value } })}
                className={inputClass}
              />
            </FormField>
            <FormField label="SEO Description">
              <input
                type="text"
                value={form.seo.description}
                onChange={(e) =>
                  setForm({ ...form, seo: { ...form.seo, description: e.target.value } })
                }
                className={inputClass}
              />
            </FormField>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            to="/admin/products"
            className="rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-mist hover:text-ivory"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded-xl bg-gradient-to-r from-gold to-gold-light px-7 py-3 text-sm font-bold text-obsidian hover:brightness-105 disabled:opacity-50"
          >
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Watch"}
          </button>
        </div>
      </form>
    </PageTransition>
  );
};
