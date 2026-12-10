import { Outlet } from "react-router-dom";
import { WhatsAppButton } from "../ui/WhatsAppButton.jsx";
import { CartDrawer } from "./CartDrawer.jsx";
import { SiteFooter } from "./SiteFooter.jsx";
import { SiteHeader } from "./SiteHeader.jsx";

export const StoreLayout = () => (
  <div className="flex min-h-screen flex-col">
    <SiteHeader />
    <CartDrawer />
    <main className="flex-1">
      <Outlet />
    </main>
    <SiteFooter />
    <WhatsAppButton floating />
  </div>
);
