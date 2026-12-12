import { Outlet, useLocation } from "react-router-dom";
import { ScrollProgressBar } from "../ui/ScrollPrimitives.jsx";
import { WhatsAppButton } from "../ui/WhatsAppButton.jsx";
import { CartDrawer } from "./CartDrawer.jsx";
import { SiteFooter } from "./SiteFooter.jsx";
import { SiteHeader } from "./SiteHeader.jsx";

const HIDE_FLOATING_WA = new Set(["/login", "/register", "/checkout"]);

export const StoreLayout = () => {
  const { pathname } = useLocation();
  const showFloatingWhatsApp =
    !HIDE_FLOATING_WA.has(pathname) && !pathname.startsWith("/product/");

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-ivory">
      <ScrollProgressBar />
      <SiteHeader />
      <CartDrawer />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      {showFloatingWhatsApp && <WhatsAppButton floating />}
    </div>
  );
};
