import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, HelpCircle, Lock, RotateCcw, Scale, Truck } from "lucide-react";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";

/* ------------------------------------------------------------------ */
/* Fallback content, used only when the API can’t be reached.          */
/* ------------------------------------------------------------------ */

const FALLBACK_PAGES = {
  about: {
    title: "About Anmol Watches",
    intro: "Who we are, how we choose our watches, and what happens after you buy one.",
    content: `
      <h2>Craftsmanship &amp; Reliability</h2>
      <p>Anmol Watches curates dependable dress, chronograph, and everyday wristwatches for customers across Pakistan—backed by transparent pricing, careful inspection, and dedicated after-sales care.</p>
      <p>We started with a simple idea: buying a good watch online should feel as safe as buying one across a shop counter. That means honest photos, clear specifications, and a real person you can talk to before and after your order.</p>

      <h2>How We Choose Our Watches</h2>
      <p>Every model in our catalogue is selected for build quality, movement reliability, and value at its price. We look closely at case finishing, crystal clarity, strap comfort, and how well the watch keeps time over a normal week of wear.</p>
      <ul>
        <li><strong>Dress watches</strong> for weddings, office wear, and formal occasions.</li>
        <li><strong>Chronographs</strong> for people who want function and presence on the wrist.</li>
        <li><strong>Everyday watches</strong> that handle daily wear without fuss.</li>
      </ul>

      <h2>Inspected Before It Ships</h2>
      <p>Before dispatch, each watch is checked for timekeeping, crown and button function, strap or bracelet condition, and cosmetic defects. It is then packed in its box with protective wrapping so it reaches you exactly as it left us.</p>

      <h2>After-Sales Care</h2>
      <p>Our relationship doesn’t end at delivery. If you need a strap resized, have a question about your warranty, or want advice on caring for your watch, our support team is available Monday to Saturday.</p>

      <h2>Serving All of Pakistan</h2>
      <p>From Karachi to Gilgit, we deliver nationwide through trusted courier partners, with Cash on Delivery available so you can pay when your watch is in your hands.</p>
    `,
  },

  faq: {
    title: "Frequently Asked Questions",
    intro: "Quick answers about ordering, delivery, payment, warranty, and returns.",
    content: `
      <h2>Ordering</h2>
      <h3>How do I place an order?</h3>
      <p>Add the watch to your cart, enter your name, phone number, and delivery address at checkout, and confirm. Our team will contact you to verify the order before it is dispatched.</p>
      <h3>Can I change or cancel my order?</h3>
      <p>Yes, as long as it hasn’t been dispatched. Contact us on WhatsApp or by phone with your order number as soon as possible.</p>

      <h2>Shipping &amp; Delivery</h2>
      <h3>How long does delivery take?</h3>
      <p>We offer Cash on Delivery nationwide across Pakistan within 2–5 business days. Remote areas may occasionally take a little longer.</p>
      <h3>Will I get tracking details?</h3>
      <p>Once your order is dispatched, we share the courier tracking number so you can follow your parcel.</p>

      <h2>Payment</h2>
      <h3>Which payment methods do you accept?</h3>
      <p>Cash on Delivery is available nationwide. Where offered, you can also pay by bank transfer or mobile wallet; these payments are manually verified before your order ships.</p>
      <h3>Is my payment information safe?</h3>
      <p>We never collect or store card numbers. Manual payments are matched against the transaction reference you share with us.</p>

      <h2>Warranty &amp; Returns</h2>
      <h3>Do watches come with a warranty?</h3>
      <p>Eligible watches include a 1-year movement warranty covering manufacturing defects in the movement under normal use.</p>
      <h3>Can I return a watch?</h3>
      <p>Yes. There is a 7-day return/exchange window on unworn items in original packaging, with all tags and seals intact.</p>

      <h2>Sizing &amp; Straps</h2>
      <h3>What if the bracelet doesn’t fit?</h3>
      <p>Send us your wrist measurement before dispatch and we can help with sizing, or contact support after delivery for advice on adjusting links.</p>
    `,
  },

  returns: {
    title: "Returns & Refunds Policy",
    intro: "What can be returned, how to start a return, and when you’ll receive your refund.",
    content: `
      <h2>7-Day Return &amp; Exchange</h2>
      <p>Unworn watches in original packaging with all tags and seals intact may be returned or exchanged within 7 days of delivery.</p>

      <h2>Eligibility</h2>
      <p>To qualify for a return or exchange, the watch must be:</p>
      <ul>
        <li>Unworn, unscratched, and free of any signs of use.</li>
        <li>In its original box with all manuals, cards, and accessories.</li>
        <li>With protective films, tags, and seals still in place.</li>
        <li>Reported to us within 7 days of the delivery date.</li>
      </ul>

      <h2>Items That Can’t Be Returned</h2>
      <ul>
        <li>Watches that have been worn, resized, or altered.</li>
        <li>Items damaged through misuse, water exposure beyond the stated rating, or accidents.</li>
        <li>Products bought on clearance or marked as final sale.</li>
      </ul>

      <h2>How to Start a Return</h2>
      <ol>
        <li>Contact us on WhatsApp or by phone with your order number and the reason for the return.</li>
        <li>Our team will confirm eligibility and share return instructions.</li>
        <li>Pack the watch securely in its original packaging and send it back as instructed.</li>
        <li>Once received, we inspect the watch, usually within 2 business days.</li>
      </ol>

      <h2>Refunds</h2>
      <p>Approved refunds are sent by bank transfer or mobile wallet to the account you provide. You’ll receive a confirmation message once the refund has been processed.</p>

      <h2>Damaged or Incorrect Items</h2>
      <p>If your watch arrives damaged or isn’t what you ordered, contact us within 48 hours of delivery with photos of the parcel and the item. We will arrange a replacement or full refund at no cost to you.</p>
    `,
  },

  shipping: {
    title: "Shipping Policy",
    intro: "How we confirm, pack, and deliver your order anywhere in Pakistan.",
    content: `
      <h2>Nationwide Courier Delivery</h2>
      <p>Orders are confirmed before dispatch and delivered nationwide within 2 to 5 business days.</p>

      <h2>Order Confirmation</h2>
      <p>After you place an order, our team calls or messages you to confirm your details. Orders that can’t be confirmed may be held until we reach you, so please keep your phone available.</p>

      <h2>Dispatch &amp; Packaging</h2>
      <p>Confirmed orders are usually dispatched within 1 business day. Each watch is inspected, placed in its box, and packed with protective wrapping to prevent damage in transit.</p>

      <h2>Delivery Times</h2>
      <ul>
        <li><strong>Major cities:</strong> typically 2–3 business days.</li>
        <li><strong>Other cities and towns:</strong> typically 3–5 business days.</li>
        <li><strong>Remote areas:</strong> may take longer depending on courier coverage.</li>
      </ul>
      <p>Public holidays, weather, and courier delays can affect these estimates.</p>

      <h2>Tracking Your Order</h2>
      <p>Once your parcel is handed to the courier, we share a tracking number by SMS or WhatsApp so you can follow it to your door.</p>

      <h2>Receiving Your Parcel</h2>
      <p>Please check that the parcel is sealed and undamaged before accepting it. If the packaging looks tampered with, note it with the rider and contact us right away.</p>
    `,
  },

  privacy: {
    title: "Privacy Policy",
    intro: "What information we collect, why we need it, and how we keep it safe.",
    content: `
      <h2>Your Data &amp; Privacy</h2>
      <p>We collect only the name, phone, email, and delivery address needed to process and fulfill your orders. We never collect or store payment card numbers.</p>

      <h2>Information We Collect</h2>
      <ul>
        <li><strong>Contact details:</strong> your name, phone number, and email address.</li>
        <li><strong>Delivery details:</strong> your shipping address and city.</li>
        <li><strong>Order details:</strong> the products you buy and your order history with us.</li>
        <li><strong>Payment references:</strong> transaction IDs you share for manual payment verification.</li>
      </ul>

      <h2>How We Use It</h2>
      <p>Your information is used to confirm and deliver orders, provide customer support, handle warranty claims and returns, and, only if you agree, tell you about new arrivals and offers.</p>

      <h2>Who We Share It With</h2>
      <p>We share delivery details with our courier partners only so they can deliver your parcel. We do not sell or rent your personal information to anyone.</p>

      <h2>How We Protect It</h2>
      <p>Access to customer data is limited to staff who need it to process orders and provide support. We take reasonable technical and organisational measures to keep it secure.</p>

      <h2>Your Choices</h2>
      <p>You can ask us to update or delete your information, or stop receiving promotional messages, at any time by contacting our support team.</p>
    `,
  },

  terms: {
    title: "Terms & Conditions",
    intro: "The rules that apply when you browse and order from our store.",
    content: `
      <h2>Store Terms</h2>
      <p>All prices are displayed in PKR. Product availability and pricing are verified on the server at checkout.</p>

      <h2>Using Our Store</h2>
      <p>By placing an order, you confirm that the information you provide is accurate and that you are authorised to use the payment method you choose.</p>

      <h2>Pricing &amp; Availability</h2>
      <p>We work to keep prices and stock accurate, but errors can happen. If a product’s price or availability changes before dispatch, we will contact you before processing the order, and you may cancel without charge.</p>

      <h2>Order Acceptance</h2>
      <p>An order is accepted once we confirm it with you. We may decline or cancel orders that cannot be verified, contain incorrect pricing, or appear fraudulent.</p>

      <h2>Product Images &amp; Descriptions</h2>
      <p>Photos are taken to represent each watch as closely as possible. Slight differences in colour may occur due to lighting and screen settings.</p>

      <h2>Warranty, Returns &amp; Shipping</h2>
      <p>Warranty coverage, returns, and delivery are governed by our Shipping Policy and Returns &amp; Refunds Policy, which form part of these terms.</p>

      <h2>Changes to These Terms</h2>
      <p>We may update these terms from time to time. The version shown on this page at the time of your order applies to that order.</p>
    `,
  },
};

const RELATED = [
  { slug: "about", label: "About us", icon: FileText },
  { slug: "faq", label: "FAQ", icon: HelpCircle },
  { slug: "shipping", label: "Shipping", icon: Truck },
  { slug: "returns", label: "Returns", icon: RotateCcw },
  { slug: "privacy", label: "Privacy", icon: Lock },
  { slug: "terms", label: "Terms", icon: Scale },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const escapeHtml = (str = "") =>
  str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const slugify = (text, i) =>
  `${text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${i}`;

// Builds a fresh copy each time so the shared fallback object is never mutated.
const buildFallback = (slug, settings) => {
  const base = FALLBACK_PAGES[slug] || { title: "Information", intro: "", content: "" };
  let summary = "";
  if (slug === "returns" && settings.returnPolicySummary) summary = settings.returnPolicySummary;
  if (slug === "shipping" && settings.shippingPolicySummary) summary = settings.shippingPolicySummary;
  return {
    ...base,
    content: summary ? `<p class="lead">${escapeHtml(summary)}</p>${base.content}` : base.content,
  };
};

/* Reading progress: a thin gold line across the top of the viewport. */
const useReadingProgress = (targetRef) => {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = targetRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const value = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
      setProgress(value);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [targetRef]);
  return progress;
};

/* ------------------------------------------------------------------ */
/* Scoped styles for the article body and line animations             */
/* ------------------------------------------------------------------ */

const STYLES = `
  @keyframes cip-draw { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes cip-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

  .cip-rule { transform-origin: left; animation: cip-draw 900ms cubic-bezier(.2,.7,.2,1) both; }
  .cip-rise { animation: cip-rise 600ms cubic-bezier(.2,.7,.2,1) both; }

  .cip-body h2 {
    position: relative;
    margin-top: 3rem;
    padding-top: 2rem;
    scroll-margin-top: 6rem;
  }
  .cip-body h2:first-child { margin-top: 0; padding-top: 0; }
  .cip-body h2:not(:first-child)::before {
    content: "";
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 1px;
    background: linear-gradient(90deg, rgb(201 169 98 / .55), rgb(255 255 255 / .08) 45%, transparent);
    transform-origin: left;
    transform: scaleX(0);
    transition: transform 900ms cubic-bezier(.2,.7,.2,1);
  }
  .cip-body h2.is-visible::before { transform: scaleX(1); }
  .cip-body p.lead {
    border-left: 2px solid rgb(201 169 98 / .6);
    padding-left: 1rem;
    margin-bottom: 2rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .cip-rule, .cip-rise { animation: none; }
    .cip-body h2::before { transition: none; transform: scaleX(1) !important; }
  }
`;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export const ContentInfoPage = ({ slug }) => {
  const { settings } = useSettings();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toc, setToc] = useState([]);
  const [activeId, setActiveId] = useState(null);

  const articleRef = useRef(null);
  const bodyRef = useRef(null);
  const progress = useReadingProgress(articleRef);

  /* Load the page, falling back to built-in copy if the API fails. */
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getContentPage(slug);
        if (active) setPage(res.data);
      } catch {
        if (active) setPage(buildFallback(slug, settings));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, settings.returnPolicySummary, settings.shippingPolicySummary]);

  /* Once content renders: give headings ids, build the contents list,
     draw each section’s divider line as it scrolls into view, and track
     the section being read. */
  useEffect(() => {
    if (loading || !bodyRef.current) return;
    const headings = Array.from(bodyRef.current.querySelectorAll("h2"));
    headings.forEach((h, i) => {
      if (!h.id) h.id = slugify(h.textContent || "section", i);
    });
    setToc(headings.map((h) => ({ id: h.id, text: h.textContent })));
    setActiveId(headings[0]?.id ?? null);

    if (!("IntersectionObserver" in window)) {
      headings.forEach((h) => h.classList.add("is-visible"));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            revealObserver.unobserve(e.target);
          }
        }),
      { threshold: 0.4 }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActiveId(visible[0].target.id);
      },
      { rootMargin: "0px 0px -70% 0px" }
    );

    headings.forEach((h) => {
      revealObserver.observe(h);
      activeObserver.observe(h);
    });

    return () => {
      revealObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [loading, page]);

  const related = useMemo(() => RELATED.filter((r) => r.slug !== slug).slice(0, 4), [slug]);
  const intro = page?.intro || FALLBACK_PAGES[slug]?.intro;

  return (
    <>
      <style>{STYLES}</style>

      {/* Reading progress line */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent">
        <div
          className="h-full origin-left bg-gradient-to-r from-gold via-gold-light to-gold transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <PageTransition className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="glass-panel rounded-3xl p-8 sm:p-12" aria-busy="true" aria-label="Loading page">
            <div className="space-y-4">
              <div className="skeleton-shimmer h-4 w-32 rounded" />
              <div className="skeleton-shimmer h-12 w-2/3 rounded" />
              <div className="skeleton-shimmer h-4 w-1/2 rounded" />
              <div className="skeleton-shimmer mt-8 h-px w-full rounded" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2 pt-6">
                  <div className="skeleton-shimmer h-6 w-1/3 rounded" />
                  <div className="skeleton-shimmer h-4 w-full rounded" />
                  <div className="skeleton-shimmer h-4 w-11/12 rounded" />
                  <div className="skeleton-shimmer h-4 w-4/5 rounded" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_15rem]">
            <article ref={articleRef} className="glass-panel cip-rise rounded-3xl p-8 sm:p-12">
              <header>
                <p className="text-sm text-gold">{settings.storeName}</p>
                <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-ivory sm:text-5xl">
                  {page?.title}
                </h1>
                {intro && <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist">{intro}</p>}

                {/* Title rule: draws in from the left on load */}
                <div className="relative mt-8 h-px w-full bg-white/10">
                  <div className="cip-rule absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-gold to-transparent" />
                </div>
              </header>

              {/* Mobile contents */}
              {toc.length > 2 && (
                <details className="mt-6 rounded-2xl border border-white/10 px-5 py-3 lg:hidden">
                  <summary className="cursor-pointer text-sm font-semibold text-ivory">On this page</summary>
                  <ol className="mt-3 space-y-2 border-l border-white/10 pl-4 text-sm">
                    {toc.map((item) => (
                      <li key={item.id}>
                        <a href={`#${item.id}`} className="text-mist hover:text-gold-light">
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                </details>
              )}

              <div
                ref={bodyRef}
                className="prose-horology cip-body mt-10"
                dangerouslySetInnerHTML={{ __html: page?.content || "" }}
              />

              {/* Closing line and help prompt */}
              <footer className="mt-14">
                <div className="flex items-center gap-4" aria-hidden>
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/50" />
                  <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/50" />
                </div>
                <div className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <p className="text-sm text-mist">Still have a question? Our team replies Monday to Saturday.</p>
                  <Link
                    to="/contact"
                    className="rounded-full border border-gold/40 px-5 py-2.5 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    Contact support
                  </Link>
                </div>
              </footer>
            </article>

            {/* Desktop sidebar: contents with an active-section line, then related pages */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-8">
                {toc.length > 2 && (
                  <nav aria-label="On this page">
                    <p className="text-sm font-semibold text-ivory">On this page</p>
                    <ol className="mt-4 space-y-1 border-l border-white/10">
                      {toc.map((item) => {
                        const isActive = item.id === activeId;
                        return (
                          <li key={item.id}>
                            <a
                              href={`#${item.id}`}
                              aria-current={isActive ? "true" : undefined}
                              className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors duration-300 ${
                                isActive
                                  ? "border-gold text-gold-light"
                                  : "border-transparent text-mist hover:border-white/30 hover:text-ivory"
                              }`}
                            >
                              {item.text}
                            </a>
                          </li>
                        );
                      })}
                    </ol>
                  </nav>
                )}

                <nav aria-label="Related pages">
                  <p className="text-sm font-semibold text-ivory">Related</p>
                  <ul className="mt-4 space-y-1">
                    {related.map(({ slug: s, label, icon: Icon }) => (
                      <li key={s}>
                        <Link
                          to={`/${s}`}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-mist transition-colors hover:bg-white/5 hover:text-ivory"
                        >
                          <Icon className="h-4 w-4 text-gold" aria-hidden />
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </aside>
          </div>
        )}

        {/* Related pages on mobile */}
        {!loading && (
          <nav aria-label="Related pages" className="mt-8 lg:hidden">
            <div className="grid grid-cols-2 gap-3">
              {related.map(({ slug: s, label, icon: Icon }) => (
                <Link
                  key={s}
                  to={`/${s}`}
                  className="glass-panel flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-ivory"
                >
                  <Icon className="h-4 w-4 text-gold" aria-hidden />
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </PageTransition>
    </>
  );
};