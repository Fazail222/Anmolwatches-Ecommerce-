import {
  Boxes,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useToast } from "../../hooks/useToast.js";
import { BrandMark } from "../ui/BrandLogo.jsx";
import { NotificationBell } from "../ui/NotificationBell.jsx";

const ADMIN_NAV = [
  { to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/settings", label: "Store Settings", icon: Settings },
  { to: "/admin/content", label: "Content Pages", icon: FileText },
];

export const AdminLayout = () => {
  const { admin, logoutAdmin } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logoutAdmin();
    success("Admin session ended");
    navigate("/admin/login", { replace: true });
  };

  const navContent = (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <Link to="/admin" className="flex items-center gap-2.5">
          <BrandMark className="h-9 w-9 shrink-0" />
          <div>
            <p className="font-serif text-lg font-semibold text-ivory leading-none">Anmol Admin</p>
            <p className="mt-0.5 text-[10px] tracking-widest text-emerald-400 uppercase">Control Deck</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-mist lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="mt-5 flex-1 space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "border border-gold/40 bg-gold/15 text-gold-light"
                    : "text-mist hover:bg-white/5 hover:text-ivory"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 pt-4">
        <div className="px-2">
          <p className="truncate text-xs font-semibold text-ivory">{admin?.name}</p>
          <p className="truncate text-[11px] text-mist">{admin?.email}</p>
        </div>
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-mist hover:border-gold/40 hover:text-ivory"
        >
          <ExternalLink className="h-3.5 w-3.5 text-gold" />
          Open Storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-crimson hover:bg-crimson/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-obsidian">
      <aside className="hidden w-64 shrink-0 border-r gold-hairline bg-charcoal lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-64 border-r gold-hairline bg-charcoal shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-charcoal/90 px-4 backdrop-blur-lg lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="rounded-lg border border-white/10 p-2 text-mist hover:text-ivory lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <BrandMark className="h-7 w-7" />
              <span className="font-serif text-lg font-semibold text-ivory">Anmol Admin</span>
            </div>
            <p className="hidden font-mono text-[11px] tracking-[0.2em] text-mist uppercase lg:block">
              Store Operations &amp; Live Order Alerts
            </p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell role="admin" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
