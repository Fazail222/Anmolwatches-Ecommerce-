import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Menu, Search, ShoppingBag, User, Watch, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useSettings } from "../../hooks/useSettings.js";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Collection", hasCategories: true },
  { to: "/about", label: "Heritage" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian";

const iconBtn = `inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-charcoal/70 text-mist transition hover:border-gold/40 hover:text-gold-light ${focusRing}`;

export const SiteHeader = () => {
  const { settings, categories = [] } = useSettings();
  const { customer } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const catsTimer = useRef(null);

  const storeName = settings.storeName || "Anmol Watches";
  const firstName = customer?.name?.trim().split(" ")[0] || "Account";
  const threshold = Number(settings.freeShippingThreshold) || 0;

  // Compact header once the page scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close overlays whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setCatsOpen(false);
  }, [location.pathname, location.search]);

  // Lock page scroll while the drawer is open; Escape closes overlays
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setMobileOpen(false);
      setSearchOpen(false);
      setCatsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const openCats = () => {
    clearTimeout(catsTimer.current);
    setCatsOpen(true);
  };
  const closeCats = () => {
    catsTimer.current = setTimeout(() => setCatsOpen(false), 120);
  };

  const fade = reduceMotion
    ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 } };

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b gold-hairline backdrop-blur-xl transition-colors duration-300 ${
          scrolled ? "bg-obsidian/95 shadow-lg shadow-black/30" : "bg-obsidian/80"
        }`}
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        {/* Announcement bar: collapses on scroll, shorter copy on phones */}
        <div
          className={`overflow-hidden border-b border-white/5 bg-charcoal/80 text-center text-[10px] tracking-[0.18em] text-mist uppercase transition-all duration-300 sm:text-[11px] ${
            scrolled ? "max-h-0 py-0 opacity-0" : "max-h-10 py-1.5 opacity-100"
          }`}
        >
          <span>Cash on delivery across Pakistan</span>
          <span className="hidden sm:inline">
            {" "}
            <span className="text-gold/60">•</span>{" "}
            {threshold
              ? `Free shipping over PKR ${threshold.toLocaleString("en-PK")}`
              : "1-year movement warranty"}
          </span>
        </div>

        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 transition-[height] duration-300 sm:px-6 lg:px-8 ${
            scrolled ? "h-14" : "h-16 lg:h-[72px]"
          }`}
        >
          {/* Left: menu + brand */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              className={`${iconBtn} lg:hidden`}
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className={`group flex min-w-0 items-center gap-2.5 rounded-xl ${focusRing}`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-gradient-to-br from-gold/20 to-emerald-dial/30 text-gold transition group-hover:scale-105">
                <Watch className="h-5 w-5" />
              </span>
              <span className="min-w-0 leading-none">
                <span className="block truncate font-serif text-lg font-semibold tracking-wide text-ivory sm:text-xl">
                  {storeName}
                </span>
                <span className="hidden text-[9px] tracking-[0.26em] text-gold/80 uppercase sm:block">
                  Horology • Pakistan
                </span>
              </span>
            </Link>
          </div>

          {/* Desktop navigation */}
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex xl:gap-3">
            {NAV_LINKS.map((link) => {
              const showCats = link.hasCategories && categories.length > 0;
              return (
                <div
                  key={link.to}
                  className="relative"
                  onMouseEnter={showCats ? openCats : undefined}
                  onMouseLeave={showCats ? closeCats : undefined}
                >
                  <NavLink
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) =>
                      `relative inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition ${focusRing} ${
                        isActive ? "text-gold-light" : "text-mist hover:text-ivory"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {link.label}
                        {showCats && (
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition ${catsOpen ? "rotate-180 text-gold" : ""}`}
                          />
                        )}
                        {isActive && (
                          <motion.span
                            layoutId="header-nav-underline"
                            className="absolute right-3 -bottom-0.5 left-3 h-0.5 rounded-full bg-gold"
                          />
                        )}
                      </>
                    )}
                  </NavLink>

                  {showCats && (
                    <button
                      type="button"
                      onClick={() => setCatsOpen((v) => !v)}
                      onFocus={openCats}
                      aria-label="Show categories"
                      aria-expanded={catsOpen}
                      className="sr-only focus:not-sr-only"
                    />
                  )}

                  <AnimatePresence>
                    {showCats && catsOpen && (
                      <motion.div
                        {...fade}
                        transition={{ duration: 0.16 }}
                        className="absolute top-full left-1/2 w-64 -translate-x-1/2 pt-3"
                      >
                        <div className="rounded-2xl border gold-hairline bg-charcoal/98 p-2 shadow-2xl shadow-black/50">
                          {categories.map((cat) => (
                            <Link
                              key={cat._id}
                              to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                              className={`block rounded-xl px-3 py-2 text-sm text-mist transition hover:bg-white/5 hover:text-ivory ${focusRing}`}
                            >
                              {cat.name}
                            </Link>
                          ))}
                          <Link
                            to="/shop"
                            className={`mt-1 block rounded-xl border-t border-white/10 px-3 pt-2.5 pb-2 text-sm font-medium text-gold-light hover:text-gold ${focusRing}`}
                          >
                            View all watches
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={searchOpen ? "Close search" : "Search watches"}
              aria-expanded={searchOpen}
              className={`${iconBtn} ${searchOpen ? "border-gold/50 text-gold-light" : ""}`}
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            <Link
              to={customer ? "/account" : "/login"}
              aria-label={customer ? "My account" : "Sign in"}
              className={`hidden h-10 items-center gap-2 rounded-xl border border-white/10 bg-charcoal/70 px-2.5 text-sm font-medium text-mist transition hover:border-gold/40 hover:text-ivory min-[400px]:inline-flex sm:px-3 ${focusRing}`}
            >
              <User className="h-4 w-4 text-gold" />
              <span className="hidden max-w-[7rem] truncate md:inline">
                {customer ? firstName : "Sign in"}
              </span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open bag, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
              className={`relative inline-flex h-10 items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-2.5 text-sm font-semibold text-gold-light transition hover:bg-gold hover:text-obsidian sm:px-3 ${focusRing}`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={reduceMotion ? false : { scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 font-mono text-[11px] font-bold text-obsidian ring-2 ring-obsidian sm:static sm:ring-0"
                >
                  {itemCount > 99 ? "99+" : itemCount}
                </motion.span>
              )}
            </button>
          </div>
        </div>

        {/* Expandable search, full width on every screen */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={reduceMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-white/10 bg-charcoal/95"
            >
              <form
                onSubmit={handleSearch}
                role="search"
                className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:px-6"
              >
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-obsidian/70 px-3 focus-within:border-gold/60">
                  <Search className="h-4 w-4 shrink-0 text-gold" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by name, brand or SKU"
                    aria-label="Search watches"
                    autoFocus
                    className="h-11 w-full min-w-0 bg-transparent text-base text-ivory placeholder:text-mist/50 focus:outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className={`h-11 shrink-0 rounded-xl bg-gold px-4 text-sm font-semibold text-obsidian transition hover:bg-gold-light ${focusRing}`}
                >
                  Search
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 flex w-80 max-w-[86vw] flex-col border-r gold-hairline bg-charcoal shadow-2xl"
              style={{
                paddingTop: "max(1.25rem, env(safe-area-inset-top))",
                paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
              }}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 pb-4">
                <span className="truncate font-serif text-xl font-semibold text-ivory">{storeName}</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className={`rounded-lg p-2 text-mist hover:bg-white/5 hover:text-ivory ${focusRing}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain px-5">
                <form onSubmit={handleSearch} role="search" className="mt-4">
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-obsidian px-3 focus-within:border-gold">
                    <Search className="h-4 w-4 shrink-0 text-gold" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search watches"
                      aria-label="Search watches"
                      className="h-11 w-full bg-transparent text-base text-ivory placeholder:text-mist/50 focus:outline-none"
                    />
                  </div>
                </form>

                <nav aria-label="Mobile" className="mt-5 flex flex-col gap-1">
                  {NAV_LINKS.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.end}
                      className={({ isActive }) =>
                        `rounded-xl px-3.5 py-3 text-[15px] font-medium transition ${focusRing} ${
                          isActive ? "bg-gold/15 text-gold-light" : "text-mist hover:bg-white/5 hover:text-ivory"
                        }`
                      }
                    >
                      {link.label}
                    </NavLink>
                  ))}
                </nav>

                {categories.length > 0 && (
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <p className="mb-2 px-3.5 text-xs font-semibold text-gold">Shop by category</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {categories.map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                          className={`truncate rounded-xl border border-white/5 px-3 py-2.5 text-sm text-mist hover:border-gold/30 hover:text-ivory ${focusRing}`}
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 px-5 pt-4">
                <Link
                  to={customer ? "/account" : "/login"}
                  className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 text-sm font-semibold text-obsidian hover:bg-gold-light ${focusRing}`}
                >
                  <User className="h-4 w-4" />
                  {customer ? `My account (${firstName})` : "Sign in or register"}
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};