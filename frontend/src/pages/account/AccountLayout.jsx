import { LayoutDashboard, LogOut, Package, UserCog } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { CustomerAvatar } from "../../components/ui/CustomerAvatar.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useToast } from "../../hooks/useToast.js";

const ACCOUNT_LINKS = [
  { to: "/account", end: true, label: "Overview", icon: LayoutDashboard },
  { to: "/account/orders", label: "Order History", icon: Package },
  { to: "/account/profile", label: "Profile & Addresses", icon: UserCog },
];

export const AccountLayout = () => {
  const { customer, logoutCustomer } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutCustomer();
    success("Signed out");
    navigate("/", { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              {customer?.avatar && <CustomerAvatar customer={customer} sizeClass="h-10 w-10" />}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-widest text-gold uppercase">
                  Customer Account
                </p>
                <p className="mt-1 truncate font-serif text-xl font-semibold text-ivory">
                  {customer?.name}
                </p>
                <p className="truncate text-xs text-mist">{customer?.email}</p>
              </div>
            </div>

            <nav className="mt-4 flex flex-col gap-1">
              {ACCOUNT_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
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

              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-crimson transition hover:bg-crimson/10"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </nav>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
