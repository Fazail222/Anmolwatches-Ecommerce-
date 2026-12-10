import { useEffect, useState } from "react";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";

const FALLBACK_PAGES = {
  about: {
    title: "About Anmol Watches",
    content:
      "<h2>Craftsmanship &amp; Reliability</h2><p>Anmol Watches curates dependable dress, chronograph, and everyday wristwatches for customers across Pakistan—backed by transparent pricing, careful inspection, and dedicated after-sales care.</p>",
  },
  faq: {
    title: "Frequently Asked Questions",
    content:
      "<h2>Shipping &amp; Delivery</h2><p>We offer Cash on Delivery nationwide across Pakistan within 2–5 business days.</p><h2>Warranty &amp; Returns</h2><p>Eligible watches include a 1-year movement warranty and a 7-day return/exchange window on unworn items in original packaging.</p>",
  },
  returns: {
    title: "Returns & Refunds Policy",
    content:
      "<h2>7-Day Return &amp; Exchange</h2><p>Unworn watches in original packaging with all tags and seals intact may be returned or exchanged within 7 days of delivery.</p>",
  },
  shipping: {
    title: "Shipping Policy",
    content:
      "<h2>Nationwide Courier Delivery</h2><p>Orders are confirmed before dispatch and delivered nationwide within 2 to 5 business days.</p>",
  },
  privacy: {
    title: "Privacy Policy",
    content:
      "<h2>Your Data &amp; Privacy</h2><p>We collect only the name, phone, email, and delivery address needed to process and fulfill your orders. We never collect or store payment card numbers.</p>",
  },
  terms: {
    title: "Terms & Conditions",
    content:
      "<h2>Store Terms</h2><p>All prices are displayed in PKR. Product availability and pricing are verified on the server at checkout.</p>",
  },
};

export const ContentInfoPage = ({ slug }) => {
  const { settings } = useSettings();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getContentPage(slug);
        if (active) setPage(res.data);
      } catch {
        const fallback = FALLBACK_PAGES[slug] || { title: "Information", content: "" };
        if (slug === "returns" && settings.returnPolicySummary) {
          fallback.content = `<p>${settings.returnPolicySummary}</p>` + fallback.content;
        }
        if (slug === "shipping" && settings.shippingPolicySummary) {
          fallback.content = `<p>${settings.shippingPolicySummary}</p>` + fallback.content;
        }
        if (active) setPage(fallback);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug, settings.returnPolicySummary, settings.shippingPolicySummary]);

  return (
    <PageTransition className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="glass-panel rounded-3xl p-8 sm:p-12">
        {loading ? (
          <div className="space-y-4">
            <div className="skeleton-shimmer h-10 w-2/3 rounded" />
            <div className="skeleton-shimmer h-40 w-full rounded" />
          </div>
        ) : (
          <>
            <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">
              {settings.storeName}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-ivory sm:text-5xl">
              {page?.title}
            </h1>
            <div
              className="prose-horology mt-8 border-t border-white/10 pt-6"
              dangerouslySetInnerHTML={{ __html: page?.content || "" }}
            />
          </>
        )}
      </div>
    </PageTransition>
  );
};
