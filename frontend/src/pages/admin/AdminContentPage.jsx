import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";

const DEFAULT_SLUGS = ["about", "faq", "returns", "shipping", "privacy", "terms"];

export const AdminContentPage = () => {
  const { success, error: toastError } = useToast();
  const [pages, setPages] = useState({});
  const [selectedSlug, setSelectedSlug] = useState("about");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const applyPageSelection = (slug, pageMap) => {
    const current = pageMap[slug];
    setSelectedSlug(slug);
    setTitle(current?.title || slug.toUpperCase());
    setContent(current?.content || "");
    setIsPublished(current?.isPublished ?? true);
  };

  useEffect(() => {
    let active = true;
    api
      .getAdminContentPages()
      .then((res) => {
        if (!active) return;
        const map = {};
        for (const p of res.data || []) {
          map[p.slug] = p;
        }
        setPages(map);
        const initial = map.about;
        setTitle(initial?.title || "ABOUT");
        setContent(initial?.content || "");
        setIsPublished(initial?.isPublished ?? true);
      })
      .catch((err) => {
        if (active) toastError(err.message || "Failed to load content pages");
      });
    return () => {
      active = false;
    };
  }, [toastError]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.upsertAdminContentPage(selectedSlug, {
        title,
        content,
        isPublished,
      });
      setPages((prev) => ({ ...prev, [selectedSlug]: res.data }));
      success(`Saved page '/${selectedSlug}'`);
    } catch (err) {
      toastError(err.message || "Failed to save content page");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">CMS</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory">Content Pages</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {DEFAULT_SLUGS.map((slug) => (
          <button
            key={slug}
            type="button"
            onClick={() => applyPageSelection(slug, pages)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold uppercase transition ${
              selectedSlug === slug
                ? "border-gold bg-gold text-obsidian"
                : "border-white/10 bg-charcoal text-mist hover:text-ivory"
            }`}
          >
            {slug}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="glass-panel rounded-2xl p-6 space-y-4">
        <FormField label="Page Title" required>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField
          label="HTML Content (Sanitized on save)"
          required
          hint="Supports standard headings, paragraphs, lists, and links."
        >
          <textarea
            rows={10}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={`${inputClass} font-mono text-xs`}
          />
        </FormField>

        <div className="flex items-center justify-between pt-2">
          <label className="flex items-center gap-2 text-sm text-ivory">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="accent-gold"
            />
            Published
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-obsidian hover:bg-gold-light"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Content"}
          </button>
        </div>
      </form>
    </PageTransition>
  );
};
