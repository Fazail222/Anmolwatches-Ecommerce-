import { Search, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FilterPanel } from "../../components/products/FilterPanel.jsx";
import { ProductCard } from "../../components/products/ProductCard.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { ProductGridSkeleton } from "../../components/ui/Skeletons.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price, low to high" },
  { value: "price_desc", label: "Price, high to low" },
  { value: "bestselling", label: "Best selling" },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light";

export const ShopPage = () => {
  const { categories } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const pageRef = useRef(null);
  const [cursorPos, setCursorPos] = useState({ x: -999, y: -999 });
  const [cursorActive, setCursorActive] = useState(false);

  const handlePointerMove = useCallback((e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const rect = pageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setCursorActive(true);
  }, []);

  const handlePointerLeave = useCallback(() => {
    setCursorActive(false);
  }, []);

  const filters = useMemo(
    () => ({
      search: searchParams.get("search") || "",
      category: searchParams.get("category") || "",
      brand: searchParams.get("brand") || "",
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      featured: searchParams.get("featured") || "",
      inStock: searchParams.get("inStock") || "",
      sort: searchParams.get("sort") || "newest",
      page: Number(searchParams.get("page") || 1),
    }),
    [searchParams]
  );

  const updateFilters = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, val] of Object.entries(patch)) {
        if (val === "" || val === null || val === undefined) {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      }
      if (!("page" in patch)) next.delete("page");
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const resetFilters = () => setSearchParams({});

  // Search box keeps its own text and updates the URL after a short pause,
  // so we don't fire a request on every keystroke.
  const [searchText, setSearchText] = useState(filters.search);
  useEffect(() => setSearchText(filters.search), [filters.search]);
  useEffect(() => {
    if (searchText === filters.search) return undefined;
    const t = setTimeout(() => updateFilters({ search: searchText }), 350);
    return () => clearTimeout(t);
  }, [searchText, filters.search, updateFilters]);

  useEffect(() => {
    let active = true;
    const fetchProducts = async () => {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await api.getPublicProducts({ ...filters, limit: 12 });
        if (!active) return;
        setProducts(res.data || []);
        setMeta(res.meta || null);
      } catch (err) {
        if (!active) return;
        setErrorMsg(err.message || "Could not load watches");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchProducts();
    return () => {
      active = false;
    };
  }, [filters]);

  // Applied filters, shown as removable chips so people can see what is narrowing the list.
  const chips = useMemo(() => {
    const list = [];
    if (filters.category) {
      const cat = categories.find((c) => c.slug === filters.category);
      list.push({ key: "category", label: cat?.name || filters.category });
    }
    if (filters.brand) list.push({ key: "brand", label: filters.brand });
    if (filters.minPrice || filters.maxPrice) {
      list.push({
        key: "price",
        label: `Rs ${filters.minPrice || 0} to ${filters.maxPrice || "any"}`,
        patch: { minPrice: "", maxPrice: "" },
      });
    }
    if (filters.featured) list.push({ key: "featured", label: "Featured" });
    if (filters.inStock) list.push({ key: "inStock", label: "In stock" });
    return list;
  }, [filters, categories]);

  const total = meta?.total ?? products.length;

  return (
    <div
      ref={pageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative overflow-x-clip"
    >
      {/* Subtle gold spotlight reveal across the page */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300 motion-reduce:hidden"
        style={{
          opacity: cursorActive ? 1 : 0,
          background: `radial-gradient(520px circle at ${
            pageRef.current
              ? pageRef.current.getBoundingClientRect().left + cursorPos.x
              : cursorPos.x
          }px ${
            pageRef.current
              ? pageRef.current.getBoundingClientRect().top + cursorPos.y
              : cursorPos.y
          }px, rgba(212, 175, 55, 0.09), rgba(245, 224, 150, 0.03) 38%, transparent 70%)`,
        }}
      />

      <PageTransition className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <header className="flex flex-col justify-between gap-6 border-b border-white/10 pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-serif text-4xl font-medium text-ivory sm:text-5xl">All watches</h1>
            {!loading && !errorMsg && (
              <p className="mt-2 text-sm text-mist">
                {total} {total === 1 ? "watch" : "watches"}
                {filters.search && <> matching &ldquo;{filters.search}&rdquo;</>}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <label className="relative flex w-full items-center border-b border-white/20 transition focus-within:border-gold sm:w-60">
              <Search className="pointer-events-none h-4 w-4 shrink-0 text-mist" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search by model or SKU"
                aria-label="Search watches"
                className="w-full bg-transparent px-3 py-2.5 text-sm text-ivory placeholder:text-mist/70 focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-mist">
              Sort
              <select
                value={filters.sort}
                onChange={(e) => updateFilters({ sort: e.target.value })}
                className="cursor-pointer border-b border-white/20 bg-transparent py-2 pr-1 text-ivory focus:border-gold focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-charcoal">
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className={`inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm text-ivory transition hover:border-gold lg:hidden ${focusRing}`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters{chips.length > 0 && ` (${chips.length})`}
            </button>
          </div>
        </header>

        {chips.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => updateFilters(chip.patch || { [chip.key]: "" })}
                aria-label={`Remove filter ${chip.label}`}
                className={`inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] py-1.5 pr-2.5 pl-3.5 text-sm text-ivory transition hover:bg-white/15 ${focusRing}`}
              >
                {chip.label}
                <X className="h-3.5 w-3.5 text-mist" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className={`ml-2 text-sm text-mist underline underline-offset-4 hover:text-gold-light ${focusRing}`}
            >
              Clear all
            </button>
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <FilterPanel
              categories={categories}
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
              mobileOpen={mobileFiltersOpen}
              onCloseMobile={() => setMobileFiltersOpen(false)}
            />
          </aside>

          <div className="lg:col-span-9">
            {errorMsg ? (
              <div role="alert" className="border-l-2 border-crimson py-2 pl-5">
                <p className="font-serif text-2xl text-ivory">The catalog did not load</p>
                <p className="mt-1 text-sm text-mist">
                  {errorMsg}. Check your connection and reload the page.
                </p>
              </div>
            ) : loading ? (
              <ProductGridSkeleton count={8} />
            ) : products.length === 0 ? (
              <div className="py-12">
                <p className="font-serif text-3xl text-ivory">No watches match these filters</p>
                <p className="mt-3 max-w-md text-base text-mist">
                  Widen the price range or remove a brand or category to see more.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className={`mt-6 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-obsidian transition hover:bg-gold-light ${focusRing}`}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product, i) => (
                    <ProductCard key={product._id} product={product} index={i} />
                  ))}
                </div>
                <Pagination
                  meta={meta}
                  onPageChange={(nextPage) => {
                    updateFilters({ page: nextPage });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </>
            )}
          </div>
        </div>
      </PageTransition>
    </div>
  );
};