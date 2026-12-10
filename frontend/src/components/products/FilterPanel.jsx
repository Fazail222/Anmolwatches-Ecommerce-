import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { inputClass } from "../ui/FormField.jsx";

export const FilterPanel = ({
  categories = [],
  filters,
  onChange,
  onReset,
  mobileOpen,
  onCloseMobile,
}) => {
  const content = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-gold" />
          <h2 className="font-serif text-lg font-semibold text-ivory">Refine Collection</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-gold hover:text-gold-light"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Category */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold tracking-wider text-mist uppercase">
          Category
        </label>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ category: "" })}
            className={`rounded-xl px-3 py-2 text-left text-sm transition ${
              !filters.category
                ? "border border-gold/40 bg-gold/15 text-gold-light font-medium"
                : "text-mist hover:bg-white/5 hover:text-ivory"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => onChange({ category: cat.slug })}
              className={`rounded-xl px-3 py-2 text-left text-sm transition ${
                filters.category === cat.slug
                  ? "border border-gold/40 bg-gold/15 text-gold-light font-medium"
                  : "text-mist hover:bg-white/5 hover:text-ivory"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div className="space-y-2">
        <label htmlFor="filter-brand" className="block text-xs font-semibold tracking-wider text-mist uppercase">
          Brand
        </label>
        <input
          id="filter-brand"
          type="text"
          value={filters.brand}
          onChange={(e) => onChange({ brand: e.target.value })}
          placeholder="e.g. Anmol, Seiko..."
          className={inputClass}
        />
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold tracking-wider text-mist uppercase">
          Price Range (PKR)
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            placeholder="Min"
            className={inputClass}
          />
          <input
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            placeholder="Max"
            className={inputClass}
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-3 border-t border-white/10 pt-4">
        <label className="flex cursor-pointer items-center justify-between text-sm text-mist">
          <span>In Stock Only</span>
          <input
            type="checkbox"
            checked={filters.inStock === "true"}
            onChange={(e) => onChange({ inStock: e.target.checked ? "true" : "" })}
            className="h-4 w-4 accent-gold"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between text-sm text-mist">
          <span>Featured Pieces</span>
          <input
            type="checkbox"
            checked={filters.featured === "true"}
            onChange={(e) => onChange({ featured: e.target.checked ? "true" : "" })}
            className="h-4 w-4 accent-gold"
          />
        </label>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden rounded-2xl border gold-hairline bg-charcoal/80 p-5 lg:block">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="fixed inset-y-0 right-0 w-80 max-w-[85vw] overflow-y-auto border-l gold-hairline bg-charcoal p-6 shadow-2xl">
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-mist hover:bg-white/5 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {content}
          </div>
        </div>
      )}
    </>
  );
};
