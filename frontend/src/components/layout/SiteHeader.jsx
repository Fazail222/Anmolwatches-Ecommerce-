import { AnimatePresence, motion } from "framer-motion";
import { Menu, Search, ShoppingBag, User, Watch, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import { useSettings } from "../../hooks/useSettings.js";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Collection" },
  { to: "/about", label: "Heritage" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
];

export const SiteHeader = () => {
  const { settings, categories } = useSettings();
  const { customer } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b gold-hairline bg-obsidian/85 backdrop-blur-xl">
        {/* Top micro-bar */}
        <div className="border-b border-white/5 bg-charcoal/80 px-4 py-1.5 text-center text-[11px] tracking-widest text-mist uppercase">
          Cash on Delivery Across Pakistan •{" "}
          {settings.freeShippingThreshold
            ? `Complimentary Shipping Over PKR ${Number(settings.freeShippingThreshold).toLocaleString("en-PK")}`
            : "1-Year Movement Warranty"}
        </div>

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-white/10 p-2 text-mist transition hover:border-gold/40 hover:text-ivory lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="group flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/40 bg-gradient-to-br from-gold/20 to-emerald-dial/30 text-gold transition group-hover:scale-105">
                <Watch className="h-5 w-5" />
              </span>
              <div className="leading-none">
                <span className="block font-serif text-xl font-semibold tracking-wide text-ivory">
                  {settings.storeName || "Anmol Watches"}
                </span>
                <span className="block text-[9px] tracking-[0.26em] text-gold/80 uppercase">
                  Horology • Pakistan
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium transition ${
                    isActive ? "text-gold-light" : "text-mist hover:text-ivory"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {link.label}
                    {isActive && (
                      <motion.span
                        layoutId="header-nav-underline"
                        className="absolute right-0 -bottom-1 left-0 h-0.5 rounded-full bg-gold"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search watches"
              className="rounded-xl border border-white/10 bg-charcoal/70 p-2.5 text-mist transition hover:border-gold/40 hover:text-gold-light"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to={customer ? "/account" : "/login"}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-charcoal/70 px-3 py-2 text-sm font-medium text-mist transition hover:border-gold/40 hover:text-ivory"
            >
              <User className="h-4 w-4 text-gold" />
              <span className="hidden sm:inline">
                {customer ? customer.name.split(" ")[0] : "Sign In"}
              </span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping cart"
              className="relative inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-sm font-semibold text-gold-light transition hover:bg-gold hover:text-obsidian"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 font-mono text-[11px] font-bold text-obsidian">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-white/10 bg-charcoal/95"
            >
              <form
                onSubmit={handleSearch}
                className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3"
              >
                <Search className="h-4 w-4 text-gold" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by watch name, brand, or SKU..."
                  autoFocus
                  className="flex-1 bg-transparent text-sm text-ivory placeholder:text-mist/50 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-gold px-3.5 py-1.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
                >
                  Search
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col border-r gold-hairline bg-charcoal p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="font-serif text-xl font-semibold text-ivory">
                  {settings.storeName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-mist hover:bg-white/5 hover:text-ivory"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSearch} className="mt-4 flex gap-2">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search watches..."
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-ivory focus:border-gold focus:outline-none"
                />
              </form>

              <nav className="mt-6 flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? "bg-gold/15 text-gold-light"
                          : "text-mist hover:bg-white/5 hover:text-ivory"
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>

              {categories.length > 0 && (
                <div className="mt-6 border-t border-white/10 pt-4">
                  <p className="mb-2 px-3 text-[11px] font-semibold tracking-widest text-gold uppercase">
                    Categories
                  </p>
                  <div className="flex flex-col gap-1">
                    {categories.map((cat) => (
                      <Link
                        key={cat._id}
                        to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl px-3 py-2 text-sm text-mist hover:bg-white/5 hover:text-ivory"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto border-t border-white/10 pt-4">
                <Link
                  to={customer ? "/account" : "/login"}
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-sm font-semibold text-obsidian"
                >
                  <User className="h-4 w-4" />
                  {customer ? "My Account" : "Sign In / Register"}
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
