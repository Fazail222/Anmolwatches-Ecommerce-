import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Grid2x2, Grid3x3, Search, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FilterPanel } from "../../components/products/FilterPanel.jsx";
import { ProductCard } from "../../components/products/ProductCard.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { ProductGridSkeleton } from "../../components/ui/Skeletons.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { ScriptText, Underline } from "../../components/ui/AnimatedText.jsx";
import { api } from "../../services/api.js";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price, low to high" },
  { value: "price_desc", label: "Price, high to low" },
  { value: "bestselling", label: "Best selling" },
];

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00d492]";
const greenBtn = `rounded-full bg-[#00d492] px-6 py-3 text-sm font-semibold text-black transition hover:bg-[#33e0ab] ${focusRing}`;

export const ShopPage = () => {
  const { categories = [] } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [dense, setDense] = useState(false);
  const [retry, setRetry] = useState(0);
  const spotlight = useRef(null);

  // Spotlight moves through CSS variables, so the product grid never re-renders on mouse move
  const moveSpotlight = (e) => {
    const el = spotlight.current;
    if (!el || e.pointerType !== "mouse") return;
    el.style.setProperty("--x", `${e.clientX}px`);
    el.style.setProperty("--y", `${e.clientY}px`);
    el.style.opacity = "1";
  };

  const filters = useMemo(() => {
    const get = (key) => searchParams.get(key) || "";
    return {
      search: get("search"),
      category: get("category"),
      brand: get("brand"),
      minPrice: get("minPrice"),
      maxPrice: get("maxPrice"),
      featured: get("featured"),
      inStock: get("inStock"),
      sort: get("sort") || "newest",
      page: Number(get("page") || 1),
    };
  }, [searchParams]);

  const updateFilters = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, val] of Object.entries(patch)) {
        if (val === "" || val === null || val === undefined) next.delete(key);
        else next.set(key, String(val));
      }
      if (!("page" in patch)) next.delete("page");
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );
  const resetFilters = () => setSearchParams({});

  // Wait for a short pause in typing before updating the URL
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
        if (active) setErrorMsg(err.message || "Could not load watches");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchProducts();
    return () => {
      active = false;
    };
  }, [filters, retry]);

  const activeCategory = categories.find((c) => c.slug === filters.category);

  const chips = [
    filters.category && { key: "category", label: activeCategory?.name || filters.category },
    filters.brand && { key: "brand", label: filters.brand },
    (filters.minPrice || filters.maxPrice) && {
      key: "price",
      label: `Rs ${filters.minPrice || 0} to ${filters.maxPrice || "any"}`,
      patch: { minPrice: "", maxPrice: "" },
    },
    filters.featured && { key: "featured", label: "Featured" },
    filters.inStock && { key: "inStock", label: "In stock" },
  ].filter(Boolean);

  const total = meta?.total ?? products.length;
  const heading = activeCategory?.name || (filters.featured ? "Featured watches" : "watches");

  return (
    <div
      onPointerMove={moveSpotlight}
      onPointerLeave={() => spotlight.current && (spotlight.current.style.opacity = "0")}
      className="relative overflow-x-clip"
    >
      <div
        ref={spotlight}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-0 transition-opacity duration-300 motion-reduce:hidden"
        style={{ background: "radial-gradient(520px circle at var(--x) var(--y), rgba(0,212,146,0.08), transparent 70%)" }}
      />

      <PageTransition className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <header>
          <h1 className="font-display text-5xl font-bold tracking-tight text-white uppercase sm:text-7xl">ALL{" "}
<Underline delay={1.6}>
  <ScriptText delay={0.5} className="text-emerald-300">{heading}</ScriptText>
</Underline></h1>
          <p aria-live="polite" className="mt-2 h-5 text-sm text-mist">
            {!loading && !errorMsg && `${total} ${total === 1 ? "watch" : "watches"}`}
            {!loading && !errorMsg && filters.search && ` matching “${filters.search}”`}
          </p>
        </header>

        

        <div className="mt-5 flex flex-wrap items-center gap-3 border-y border-white/10 py-4">
          <label className="flex w-full items-center rounded-full border border-white/15 px-4 transition focus-within:border-[#00d492] sm:w-72">
            <Search className="h-4 w-4 shrink-0 text-[#00d492]" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by model or SKU"
              aria-label="Search watches"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-ivory placeholder:text-mist/70 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className={`inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-sm text-ivory hover:border-[#00d492] lg:hidden ${focusRing}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters{chips.length > 0 && ` (${chips.length})`}
          </button>
          <label className="ml-auto flex items-center gap-2 text-sm text-mist">
            Sort
            <select
              value={filters.sort}
              onChange={(e) => updateFilters({ sort: e.target.value })}
              className="cursor-pointer rounded-full border border-white/15 bg-charcoal px-3 py-2.5 text-ivory focus:border-[#00d492] focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setDense((v) => !v)}
            aria-label={dense ? "Show larger cards" : "Show more cards per row"}
            className={`rounded-full border border-white/15 p-2.5 text-ivory hover:border-[#00d492] hover:text-[#00d492] ${focusRing}`}
          >
            {dense ? <Grid2x2 className="h-4 w-4" /> : <Grid3x3 className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-4 flex min-h-9 flex-wrap items-center gap-2">
          <AnimatePresence>
            {chips.map((chip) => (
              <motion.button
                key={chip.key}
                type="button"
                initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => updateFilters(chip.patch || { [chip.key]: "" })}
                aria-label={`Remove filter ${chip.label}`}
                className={`inline-flex items-center gap-1.5 rounded-full border border-[#00d492]/40 bg-[#00d492]/10 py-1.5 pr-2.5 pl-3.5 text-sm text-ivory ${focusRing}`}
              >
                {chip.label}
                <X className="h-3.5 w-3.5 text-[#00d492]" />
              </motion.button>
            ))}
          </AnimatePresence>
          {chips.length > 0 && (
            <button type="button" onClick={resetFilters} className={`ml-2 text-sm text-mist underline underline-offset-4 hover:text-[#00d492] ${focusRing}`}>
              Clear all
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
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

          <div className="lg:col-span-9" aria-busy={loading}>
            {errorMsg ? (
              <div role="alert" className="py-8">
                <p className="font-serif text-2xl text-ivory">The catalog did not load</p>
                <p className="mt-2 mb-5 text-sm text-mist">{errorMsg}. Check your connection and try again.</p>
                <button type="button" onClick={() => setRetry((n) => n + 1)} className={greenBtn}>
                  Try again
                </button>
              </div>
            ) : loading && products.length === 0 ? (
              <ProductGridSkeleton count={8} />
            ) : products.length === 0 ? (
              <div className="py-12">
                <p className="font-serif text-3xl text-ivory">No watches match these filters</p>
                <p className="mt-3 mb-6 max-w-md text-mist">Widen the price range or remove a brand or category to see more.</p>
                <button type="button" onClick={resetFilters} className={greenBtn}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div className={`transition-opacity duration-300 ${loading ? "pointer-events-none opacity-40" : ""}`}>
                <motion.div
                  layout={!reduceMotion}
                  className={`grid gap-y-10 ${dense ? "grid-cols-2 gap-x-3 md:grid-cols-3 xl:grid-cols-4" : "grid-cols-1 gap-x-5 sm:grid-cols-2 xl:grid-cols-3"}`}
                >
                  {products.map((product, i) => (
                    <ProductCard key={product._id} product={product} index={i} />
                  ))}
                </motion.div>
                <Pagination
                  meta={meta}
                  onPageChange={(page) => {
                    updateFilters({ page });
                    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </PageTransition>
    </div>
  );
};