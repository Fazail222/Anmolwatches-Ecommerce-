import { useEffect, useMemo, useRef, useState } from "react";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";

/* ------------------------------------------------------------------ */
/* Built-in content. Used when the API can’t be reached, and to top up */
/* pages that come back from the API with only a section or two.       */
/* ------------------------------------------------------------------ */

const FALLBACK_PAGES = {
  about: {
    title: "About Anmol Watches",
    intro: "Who we are, how we choose our watches, how every piece is inspected, and what happens long after your order arrives.",
    content: `
      <h2>Craftsmanship &amp; Reliability</h2>
      <p>Anmol Watches curates dependable dress, chronograph, and everyday wristwatches for customers across Pakistan—backed by transparent pricing, careful inspection, and dedicated after-sales care.</p>
      <p>We started with a simple idea: buying a good watch online should feel as safe and reassuring as buying one across a trusted shop counter. That means honest photography, clear specifications, realistic expectations about every movement and finish, and a real person you can talk to before and after your order.</p>
      <p>A wristwatch is one of the few personal objects people wear for hours every single day. Whether it marks a first job, a wedding gift, a milestone birthday, or simply a cleaner routine, it should feel solid on the wrist and remain dependable season after season.</p>

      <h2>How We Choose Our Watches</h2>
      <p>Every model in our catalogue is selected for build quality, movement reliability, and value at its price. We look closely at case finishing, crystal clarity, crown action, strap comfort, and how well the watch keeps time over a normal week of wear.</p>
      <p>We avoid chasing fragile gimmicks. Instead, we focus on balanced proportions, readable dials, comfortable lugs, and durable everyday materials that hold up to real routines in warm climates, busy commutes, and long workdays.</p>
      <ul>
        <li><strong>Dress watches</strong> with slim profiles, clean dials, and refined straps for weddings, office wear, and formal occasions.</li>
        <li><strong>Chronographs</strong> for people who want stopwatch sub-dials, tactile pushers, and a stronger presence on the wrist.</li>
        <li><strong>Everyday watches</strong> engineered for legibility, comfort, and dependable timekeeping that handle daily wear without fuss.</li>
      </ul>

      <h2>Movements, Materials &amp; Everyday Wear</h2>
      <p>Understanding what sits inside and around a watch helps you pick a piece that matches your lifestyle. Quartz calibres offer grab-and-go convenience and strong accuracy with minimal daily upkeep, while mechanical and automatic pieces appeal to enthusiasts who appreciate sweeping seconds hands and traditional watchmaking heritage.</p>
      <p>Outside the movement, we pay close attention to case coatings, mineral or sapphire crystal scratch resistance, clasp security, and leather or link comfort so the watch feels right from the first morning you put it on.</p>

      <h2>Inspected Before It Ships</h2>
      <p>Before dispatch, each watch is individually checked for timekeeping, crown and button function, strap or bracelet condition, and cosmetic defects. We verify that hands clear cleanly, dates or sub-dials advance properly, and clasps lock firmly.</p>
      <p>Once approved, it is carefully packed in its presentation box with protective wrapping and cushioning so it travels safely and reaches you in the exact condition it left our hands.</p>

      <h2>Sizing, Comfort &amp; Practical Guidance</h2>
      <p>Even a well-made watch loses its charm if the strap pinches or the case slides awkwardly on the wrist. We encourage customers to share wrist measurements or questions before dispatch whenever possible so we can guide them on fit and adjustment.</p>
      <p>We also share straightforward care tips—such as keeping leather straps away from heavy moisture, rinsing dust gently, and respecting water-resistance ratings—so your watch stays looking sharp for years.</p>

      <h2>After-Sales Care</h2>
      <p>Our relationship doesn’t end at delivery. If you need advice on resizing a strap, have a question about your warranty, or want guidance on caring for your watch, our support team is available Monday to Saturday.</p>
      <p>When something needs attention, you deal with a responsive team focused on clear answers and practical solutions rather than vague runarounds.</p>

      <h2>Serving All of Pakistan</h2>
      <p>From Karachi, Lahore, and Islamabad to smaller towns and northern valleys such as Gilgit, we deliver nationwide through trusted courier partners.</p>
      <p>With Cash on Delivery available across the country, you can order with confidence and pay when your watch is delivered to your door.</p>
    `,
  },

  faq: {
    title: "Frequently Asked Questions",
    intro: "Detailed answers about ordering, confirmation, delivery, payments, warranty coverage, returns, and wrist sizing.",
    content: `
      <h2>Ordering &amp; Confirmation</h2>
      <h3>How do I place an order?</h3>
      <p>Add the watch to your cart, enter your full name, active phone number, and complete delivery address at checkout, and submit your order. Our team contacts you to verify the details before dispatch so there are no address mistakes or accidental duplicates.</p>
      <h3>Can I change or cancel my order?</h3>
      <p>Yes, as long as your parcel has not yet been handed over to the courier. Contact us by phone or WhatsApp with your order number as early as possible so we can update or cancel it smoothly.</p>
      <h3>Why do you confirm orders before shipping?</h3>
      <p>A quick confirmation call or message ensures your address is complete, your availability matches delivery hours, and the exact model and strap option you selected are right.</p>

      <h2>Shipping &amp; Delivery</h2>
      <h3>How long does delivery take?</h3>
      <p>We ship nationwide across Pakistan with typical delivery in 2 to 5 business days after confirmation. Major cities often arrive sooner, while remote areas may occasionally need extra transit time.</p>
      <h3>Will I get tracking details?</h3>
      <p>Yes. Once your order is dispatched, we share the courier tracking number so you can monitor its progress from hub to doorstep.</p>
      <h3>What if nobody is home when the rider arrives?</h3>
      <p>Keep your phone reachable so the courier or our support team can coordinate delivery timing. Repeated missed attempts can cause a parcel to return to the hub.</p>

      <h2>Payment &amp; Security</h2>
      <h3>Which payment methods do you accept?</h3>
      <p>Cash on Delivery is available nationwide. Where enabled, bank transfer or mobile wallet payments may also be used and are manually verified before dispatch.</p>
      <h3>Is my payment information safe?</h3>
      <p>We never collect or store payment card numbers on our servers. Manual transfers are checked directly against the payment reference you share with us.</p>

      <h2>Warranty &amp; Servicing</h2>
      <h3>Do watches come with a warranty?</h3>
      <p>Eligible watches include a 1-year movement warranty covering manufacturing defects in the movement under normal everyday use, subject to standard care conditions.</p>
      <h3>What is not covered under warranty?</h3>
      <p>Normal wear and tear, battery depletion over time, strap or buckle wear, scratched crystals, impact damage, unauthorized opening, and water damage beyond the watch’s stated rating are not covered as movement defects.</p>

      <h2>Returns &amp; Exchanges</h2>
      <h3>Can I return or exchange a watch?</h3>
      <p>Yes. Unworn watches in original packaging with all tags, protective films, manuals, and seals intact are eligible within our 7-day return and exchange window from the delivery date.</p>
      <h3>How fast are refunds processed?</h3>
      <p>Once a returned item arrives and passes our inspection—typically within 2 business days—approved refunds are processed via bank transfer or mobile wallet to your provided account.</p>

      <h2>Sizing, Straps &amp; Care</h2>
      <h3>What if the bracelet or strap doesn’t fit?</h3>
      <p>If you share your wrist measurement before dispatch, we can advise on sizing beforehand. After delivery, our team can also guide you on link adjustment or strap care.</p>
      <h3>Can I wear my watch in water?</h3>
      <p>Water resistance varies by model. Always check the specific rating on your watch and avoid hot water, steam, saunas, or pressing crowns and pushers while wet.</p>
    `,
  },

  returns: {
    title: "Returns & Refunds Policy",
    intro: "Complete details on our 7-day return and exchange window, item eligibility, step-by-step return process, and refund timelines.",
    content: `
      <h2>7-Day Return &amp; Exchange Window</h2>
      <p>Unworn watches in original packaging with all tags and seals intact may be returned or exchanged within 7 days of delivery.</p>
      <p>This window gives you time to inspect the watch in good lighting, check its proportions against your wardrobe, and reach out promptly if anything is not quite right.</p>

      <h2>Eligibility Requirements</h2>
      <p>To qualify for a return or exchange, every watch must meet all of the following conditions:</p>
      <ul>
        <li><strong>Unworn condition:</strong> free of scratches, scuffs, marks, odours, or signs of wrist wear.</li>
        <li><strong>Complete packaging:</strong> returned in its original box along with all manuals, warranty cards, tags, and included accessories.</li>
        <li><strong>Intact seals and films:</strong> protective films, tags, and factory seals still in place and untampered.</li>
        <li><strong>Timely request:</strong> reported to our support team within 7 calendar days of the confirmed delivery date.</li>
      </ul>

      <h2>Items That Cannot Be Returned</h2>
      <p>To protect hygiene, authenticity, and fair pricing for every customer, certain items cannot be accepted for return or exchange:</p>
      <ul>
        <li>Watches that have been worn, resized, adjusted, or altered after delivery.</li>
        <li>Items showing scratches, dents, impact marks, or water exposure beyond the stated rating.</li>
        <li>Products purchased on clearance, special bundle deals, or clearly marked as final sale.</li>
        <li>Returns sent back without prior approval or missing core packaging components.</li>
      </ul>

      <h2>Step-by-Step Return Process</h2>
      <p>Following a clear process helps us inspect your watch and complete your exchange or refund without delay:</p>
      <ol>
        <li>Contact our support team by phone or WhatsApp with your order number and the reason for your return or exchange request.</li>
        <li>Wait for our team to verify eligibility and share return instructions and shipping guidance.</li>
        <li>Place the watch inside its original box with all accessories, wrap the outer parcel securely to prevent transit damage, and ship it as instructed.</li>
        <li>Once received, our team inspects the watch—usually within 2 business days—to verify condition and completeness.</li>
      </ol>

      <h2>Refunds &amp; Exchanges</h2>
      <p>Approved refunds are sent by bank transfer or mobile wallet to the account details you provide. You will receive a confirmation message once the transfer has been initiated, though bank or wallet posting times can vary slightly by provider.</p>
      <p>If you are requesting an exchange for another available model or variant, our team will confirm stock availability and any price difference before dispatching the replacement.</p>

      <h2>Damaged, Defective, or Incorrect Items</h2>
      <p>If your watch arrives physically damaged, stops working out of the box, or does not match the model you ordered, contact us within 48 hours of delivery and include clear photos of both the outer parcel and the watch.</p>
      <p>Once verified, we will arrange a replacement or full refund without charging you return shipping costs.</p>
    `,
  },

  shipping: {
    title: "Shipping Policy",
    intro: "How we verify orders, prepare protective packaging, estimate delivery windows across Pakistan, and handle parcel handovers.",
    content: `
      <h2>Nationwide Courier Delivery</h2>
      <p>Orders are confirmed before dispatch and delivered nationwide across Pakistan through reliable courier partners, typically within 2 to 5 business days.</p>
      <p>We structure our dispatch workflow around accuracy and protection so your watch arrives safely without unexpected delays.</p>

      <h2>Order Verification &amp; Confirmation</h2>
      <p>After you place an order, our team calls or messages you to confirm your name, delivery address, and order details.</p>
      <p>Orders that cannot be verified may be paused until we reach you, so keeping your phone accessible right after ordering helps your parcel move into dispatch faster.</p>

      <h2>Dispatch &amp; Protective Packaging</h2>
      <p>Confirmed orders are generally dispatched within 1 business day. Before sealing the parcel, each watch undergoes a pre-dispatch check and is placed securely in its box.</p>
      <p>We add protective wrapping and cushioning inside the shipping outer so vibrations, bumps, and shifting during transit are absorbed before they reach the watch case.</p>

      <h2>Estimated Delivery Timelines</h2>
      <p>Transit times depend on your destination city, courier routing, and local conditions:</p>
      <ul>
        <li><strong>Major cities:</strong> typically 2 to 3 business days after order confirmation.</li>
        <li><strong>Other cities and towns:</strong> typically 3 to 5 business days after order confirmation.</li>
        <li><strong>Remote or hard-to-reach areas:</strong> may take longer depending on regional courier schedules.</li>
      </ul>
      <p>Public holidays, severe weather, strikes, road closures, or peak courier volume can occasionally extend these timeframes.</p>

      <h2>Tracking Your Shipment</h2>
      <p>As soon as your parcel is handed over to the courier, we share a tracking number via SMS or WhatsApp.</p>
      <p>You can use that tracking reference to follow transit updates and plan availability when the rider approaches your area.</p>

      <h2>Receiving &amp; Inspecting Your Parcel</h2>
      <p>When your parcel arrives, check that the outer seal and packaging look intact and untampered before accepting delivery.</p>
      <p>If the box appears torn, opened, crushed, or wet, note the condition with the delivery rider and contact our support team right away with photos so we can assist promptly.</p>
    `,
  },

  privacy: {
    title: "Privacy Policy",
    intro: "What personal information we collect, why we use it, how courier sharing works, and how you control your data.",
    content: `
      <h2>Our Commitment to Your Privacy</h2>
      <p>We respect your privacy and collect only the information reasonably needed to confirm, fulfill, and support your orders.</p>
      <p>We never collect or store payment card numbers on our platform, and we do not sell or rent customer personal data to third parties.</p>

      <h2>Information We Collect</h2>
      <p>Depending on how you browse, order, or contact us, we may collect the following categories of information:</p>
      <ul>
        <li><strong>Contact details:</strong> your full name, phone number, and email address so we can confirm orders and reply to inquiries.</li>
        <li><strong>Delivery details:</strong> your street address, landmark details, city, and province needed to ship your parcel.</li>
        <li><strong>Order &amp; support records:</strong> the watches you select, order history, warranty or return requests, and support messages.</li>
        <li><strong>Payment references:</strong> transaction IDs or transfer details you voluntarily share for manual payment verification.</li>
      </ul>

      <h2>How We Use Your Information</h2>
      <p>We use your information for practical store operations: verifying and dispatching orders, coordinating courier delivery, answering questions, handling warranty or return claims, and preventing fraud or misuse.</p>
      <p>We only send promotional updates or new arrival announcements where appropriate and in line with your preferences and opt-out choices.</p>

      <h2>Courier Partners &amp; Third Parties</h2>
      <p>To deliver your order, we share necessary recipient and delivery address details with our courier partners. Those partners use that information to route and hand over your parcel.</p>
      <p>We do not sell your personal information to data brokers or external advertisers.</p>

      <h2>Data Security &amp; Retention</h2>
      <p>We limit access to customer records to authorized team members who need that information to process orders, verify payments, or provide support.</p>
      <p>We apply sensible technical and organizational safeguards and retain order and support records only as long as needed for fulfillment, warranty/return handling, accounting, or legal compliance.</p>

      <h2>Your Rights &amp; Choices</h2>
      <p>You may ask us to correct inaccurate contact or address details, request deletion of eligible personal data where no legal or operational obligation requires retention, or ask to stop receiving promotional messages.</p>
      <p>Reach out to our support team whenever you want to update your preferences or ask how your information is handled.</p>
    `,
  },

  terms: {
    title: "Terms & Conditions",
    intro: "The terms governing store browsing, pricing and stock accuracy, order verification, product presentation, warranty, and returns.",
    content: `
      <h2>Store Terms &amp; Currency</h2>
      <p>These terms govern your use of our store and any orders placed with us. Unless stated otherwise, prices are displayed in Pakistani Rupees (PKR).</p>
      <p>Final availability, applicable charges, and order totals are verified before an order is confirmed and dispatched.</p>

      <h2>Using Our Store &amp; Placing Orders</h2>
      <p>By browsing our catalogue or placing an order, you confirm that the contact, address, and payment details you provide are accurate and belong to you or someone who has authorized you to use them.</p>
      <p>You agree not to misuse the site, submit false orders, interfere with store operations, or attempt unauthorized access to accounts or systems.</p>

      <h2>Pricing &amp; Stock Accuracy</h2>
      <p>We strive to keep product listings, descriptions, and prices accurate, but human or system errors can occasionally occur.</p>
      <p>If an item’s price or stock status is inaccurate or changes before dispatch, we will contact you before fulfilling the order so you can decide whether to proceed or cancel without penalty.</p>

      <h2>Order Acceptance &amp; Cancellation</h2>
      <p>Submitting an order online is a request to purchase; an order becomes accepted once our team confirms it with you.</p>
      <p>We reserve the right to decline or cancel orders that cannot be verified by phone or message, contain incomplete or suspicious details, reflect pricing errors, or appear fraudulent.</p>

      <h2>Product Images, Colors &amp; Specifications</h2>
      <p>We photograph and describe watches to show their design, dial layout, and proportions accurately.</p>
      <p>Minor differences in color tone, dial sheen, or strap shading can occur due to lighting conditions, camera angles, and individual screen calibration.</p>

      <h2>Warranty, Returns &amp; Shipping Policies</h2>
      <p>Our Shipping Policy and Returns &amp; Refunds Policy form part of these terms and explain delivery estimates, inspection steps, 7-day return/exchange eligibility, and warranty boundaries.</p>
      <p>Please review those policies alongside these terms so you know how each stage of an order works.</p>

      <h2>Updates to These Terms</h2>
      <p>We may update these terms periodically to reflect operational changes, new policies, or legal requirements.</p>
      <p>The terms published on this page at the time your order is placed govern that order.</p>
    `,
  },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

// Pages with fewer titled sections than this get topped up from FALLBACK_PAGES.
const MIN_SECTIONS = 4;

const escapeHtml = (str = "") =>
  str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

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

/* Splits raw HTML into chapters at every <h2> so each section sits cleanly on the timeline. */
const parseSections = (html = "") => {
  if (!html.trim()) return [];
  const parts = html.split(/(?=<h2\b[^>]*>)/i).filter((chunk) => chunk.trim());

  return parts.map((chunk, index) => {
    const match = chunk.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
    if (match) {
      const titleHtml = match[1].trim();
      const bodyHtml = chunk.replace(match[0], "").trim();
      return { id: `chapter-${index}`, titleHtml, bodyHtml };
    }
    return { id: `chapter-${index}`, titleHtml: "", bodyHtml: chunk.trim() };
  });
};

const normTitle = (html = "") =>
  html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().toLowerCase();

/* Keeps everything the API sent, then appends built-in sections it doesn't already have. */
const enrichPage = (apiPage, slug, settings) => {
  const fallback = buildFallback(slug, settings);
  if (!apiPage) return fallback;

  const apiContent = apiPage.content || "";
  const apiSections = parseSections(apiContent);
  if (apiSections.filter((s) => s.titleHtml).length >= MIN_SECTIONS) return apiPage;

  const have = new Set(apiSections.map((s) => normTitle(s.titleHtml)));
  const extra = parseSections(fallback.content)
    .filter((s) => s.titleHtml && !have.has(normTitle(s.titleHtml)))
    .map((s) => `<h2>${s.titleHtml}</h2>${s.bodyHtml}`)
    .join("");

  return {
    ...apiPage,
    title: apiPage.title || fallback.title,
    intro: apiPage.intro || fallback.intro,
    content: apiContent + extra,
  };
};

/* Tracks scroll progress along the vertical timeline container. */
const useTimelineScroll = (trackRef) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frameId = null;

    const update = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportAnchor = window.innerHeight * 0.42;
      const scrolled = viewportAnchor - rect.top;
      const ratio = rect.height > 0 ? Math.min(1, Math.max(0, scrolled / rect.height)) : 0;
      setProgress(ratio);
    };

    const onScroll = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [trackRef]);

  return progress;
};

/* ------------------------------------------------------------------ */
/* Mini Watch Component                                                */
/* ------------------------------------------------------------------ */

const MiniWatch = ({ progress }) => {
  const minuteDeg = progress * 720; // Two full sweeps down the page
  const hourDeg = progress * 60;

  return (
    <div
      aria-hidden="true"
      className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-[#0a0a0a] shadow-[0_0_24px_rgba(255,255,255,0.18)]"
    >
      <span className="absolute -top-1.5 h-2 w-4 rounded-t-sm border-x border-t border-white/60 bg-[#141414]" />
      <span className="absolute -bottom-1.5 h-2 w-4 rounded-b-sm border-x border-b border-white/60 bg-[#141414]" />
      <span className="absolute -right-1.5 h-2.5 w-1 rounded-r-sm bg-white" />

      <svg viewBox="0 0 44 44" className="h-10 w-10">
        <circle cx="22" cy="22" r="19" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
        <circle cx="22" cy="22" r="15.5" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.75" />

        <line x1="22" y1="4.5" x2="22" y2="7.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="39.5" y1="22" x2="36.5" y2="22" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="22" y1="39.5" x2="22" y2="36.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="4.5" y1="22" x2="7.5" y2="22" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />

        <line
          x1="22"
          y1="22"
          x2="22"
          y2="13"
          stroke="#f5f2eb"
          strokeWidth="1.8"
          strokeLinecap="round"
          style={{ transform: `rotate(${hourDeg}deg)`, transformOrigin: "22px 22px" }}
        />
        <line
          x1="22"
          y1="22"
          x2="22"
          y2="8.5"
          stroke="#bdbdbd"
          strokeWidth="1.3"
          strokeLinecap="round"
          style={{ transform: `rotate(${minuteDeg}deg)`, transformOrigin: "22px 22px" }}
        />
        <circle cx="22" cy="22" r="2" fill="#fff" />
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Scoped Styles                                                       */
/* ------------------------------------------------------------------ */

const STYLES = `
  .cip-chapter {
    opacity: 0.45;
    transform: translateY(14px);
    transition: opacity 550ms cubic-bezier(.2,.7,.2,1), transform 550ms cubic-bezier(.2,.7,.2,1);
  }
  .cip-chapter.is-active {
    opacity: 1;
    transform: translateY(0);
  }
  .cip-chapter-node {
    transition: transform 400ms ease, background-color 400ms ease, box-shadow 400ms ease;
  }
  .cip-chapter.is-active .cip-chapter-node {
    background-color: #fff;
    transform: scale(1.25);
    box-shadow: 0 0 14px rgba(255, 255, 255, 0.6);
  }
  .cip-chapter-body p.lead {
    border-left: 2px solid rgb(255 255 255 / .6);
    padding-left: 1rem;
    margin-bottom: 1.5rem;
    color: var(--color-ivory, #f5f2eb);
  }
  .cip-chapter-body h3 {
    margin-top: 1.65rem;
    margin-bottom: 0.5rem;
    font-weight: 600;
    color: var(--color-ivory, #f5f2eb);
  }
  .cip-chapter-body p + p {
    margin-top: 1.05rem;
  }
  .cip-chapter-body ul,
  .cip-chapter-body ol {
    margin-top: 0.95rem;
    padding-left: 1.35rem;
  }
  .cip-chapter-body ol {
    list-style: decimal;
  }
  .cip-chapter-body li {
    margin-top: 0.55rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .cip-chapter {
      opacity: 1 !important;
      transform: none !important;
      transition: none !important;
    }
  }
`;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export const ContentInfoPage = ({ slug }) => {
  const { settings } = useSettings();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);

  const trackRef = useRef(null);
  const sectionRefs = useRef([]);
  const progress = useTimelineScroll(trackRef);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getContentPage(slug);
        if (active) setPage(enrichPage(res?.data, slug, settings));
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

  const sections = useMemo(() => parseSections(page?.content || ""), [page?.content]);
  const intro = page?.intro || FALLBACK_PAGES[slug]?.intro;

  useEffect(() => {
    if (loading || !sections.length) return;

    const nodes = sectionRefs.current.filter(Boolean);
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((el) => el.classList.add("is-active"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-active");
        });
      },
      { rootMargin: "0px 0px -18% 0px", threshold: 0.15 }
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading, sections]);

  return (
    <>
      <style>{STYLES}</style>

      <PageTransition className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        {loading ? (
          <div className="glass-panel rounded-3xl p-8 sm:p-12" aria-busy="true" aria-label="Loading page">
            <div className="space-y-4">
              <div className="skeleton-shimmer h-4 w-32 rounded" />
              <div className="skeleton-shimmer h-12 w-2/3 rounded" />
              <div className="skeleton-shimmer h-4 w-1/2 rounded" />
              <div className="skeleton-shimmer mt-8 h-px w-full rounded" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2 pt-8">
                  <div className="skeleton-shimmer h-6 w-1/3 rounded" />
                  <div className="skeleton-shimmer h-4 w-full rounded" />
                  <div className="skeleton-shimmer h-4 w-11/12 rounded" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <header className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">{settings.storeName}</p>
              <h1 className="mt-3 font-serif text-3xl leading-tight font-semibold text-ivory sm:text-5xl">
                {page?.title}
              </h1>
              {intro && <p className="mt-4 text-base leading-relaxed text-mist sm:text-lg">{intro}</p>}

              <div className="mt-8 flex items-center justify-center gap-3" aria-hidden="true">
                <span className="h-px w-16 bg-gradient-to-r from-transparent to-white/60" />
                <span className="h-2 w-2 rotate-45 border border-white bg-white/20" />
                <span className="h-px w-16 bg-gradient-to-l from-transparent to-white/60" />
              </div>
            </header>

            <div ref={trackRef} className="relative mt-16 pl-14 sm:pl-24">
              <div aria-hidden="true" className="absolute top-2 bottom-4 left-6 w-px bg-white/15 sm:left-10" />

              <div
                aria-hidden="true"
                className="absolute top-2 left-6 w-px origin-top bg-white sm:left-10"
                style={{ height: "calc(100% - 1.5rem)", transform: `scaleY(${progress})` }}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-6 z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-out sm:left-10"
                style={{ top: `${Math.min(98, Math.max(2, progress * 100))}%` }}
              >
                <MiniWatch progress={progress} />
              </div>

              <div className="space-y-14">
                {sections.map((section, idx) => (
                  <section
                    key={section.id}
                    ref={(el) => {
                      sectionRefs.current[idx] = el;
                    }}
                    className="cip-chapter relative"
                  >
                    <span
                      aria-hidden="true"
                      className="cip-chapter-node absolute top-8 -left-[2.35rem] h-2.5 w-2.5 rounded-full border border-white/70 bg-[#111] sm:-left-[3.85rem]"
                    />

                    <div className="glass-panel rounded-3xl p-7 sm:p-10">
                      {section.titleHtml && (
                        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-4">
                          <h2
                            className="font-serif text-xl font-semibold text-ivory sm:text-2xl"
                            dangerouslySetInnerHTML={{ __html: section.titleHtml }}
                          />
                          <span className="font-mono text-xs tracking-widest text-white/50">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                        </div>
                      )}

                      <div
                        className="prose-horology cip-chapter-body text-sm leading-relaxed text-mist sm:text-base"
                        dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                      />
                    </div>
                  </section>
                ))}
              </div>
            </div>

            <footer className="mt-20 text-center">
              <div className="flex items-center justify-center gap-4" aria-hidden="true">
                <span className="h-px w-24 bg-gradient-to-r from-transparent to-white/50" />
                <span className="h-1.5 w-1.5 rotate-45 bg-white" />
                <span className="h-px w-24 bg-gradient-to-l from-transparent to-white/50" />
              </div>
              <p className="mt-6 text-sm text-mist">
                Have a question about our watches or policies? Our support team is available Monday to Saturday.
              </p>
            </footer>
          </div>
        )}
      </PageTransition>
    </>
  );
};