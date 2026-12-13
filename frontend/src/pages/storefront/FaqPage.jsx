import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { CrosshairDivider, ScrollReveal } from "../../components/ui/ScrollPrimitives.jsx";
import { WhatsAppButton } from "../../components/ui/WhatsAppButton.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";
import { buildFallback, enrichPage, parseSections } from "../../utils/contentPages.js";
import { ScriptText, Underline } from "../../components/ui/AnimatedText.jsx";

const stripTags = (html = "") =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&rsquo;|&#39;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

/**
 * Splits a section's bodyHtml at every <h3> into individual Q&A items for accordions.
 * If no <h3> headings exist (e.g. a custom admin-written section), keeps the whole block as one item.
 */
const parseQuestionsFromSection = (section, secIdx) => {
  const category = stripTags(section.titleHtml) || `Topic ${secIdx + 1}`;
  const html = section.bodyHtml || "";
  const chunks = html.split(/(?=<h3\b[^>]*>)/i).filter((c) => c.trim());

  const items = [];
  chunks.forEach((chunk, qIdx) => {
    const match = chunk.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
    if (match) {
      const question = stripTags(match[1]);
      const answerHtml = chunk.replace(match[0], "").trim();
      items.push({
        id: `${section.id}-q-${qIdx}`,
        category,
        question,
        answerHtml,
        searchText: `${category} ${question} ${stripTags(answerHtml)}`.toLowerCase(),
      });
    } else if (stripTags(chunk)) {
      items.push({
        id: `${section.id}-q-${qIdx}`,
        category,
        question: category,
        answerHtml: chunk.trim(),
        searchText: `${category} ${stripTags(chunk)}`.toLowerCase(),
      });
    }
  });
  return items;
};

export const FaqPage = () => {
  const { settings } = useSettings();
  const reduceMotion = useReducedMotion();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [openIds, setOpenIds] = useState(() => new Set(["chapter-0-q-0"]));

  useEffect(() => {
    let active = true;
    api
      .getContentPage("faq")
      .then((res) => {
        if (active) setPage(enrichPage(res?.data, "faq", settings));
      })
      .catch(() => {
        if (active) setPage(buildFallback("faq", settings));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [settings]);

  const sections = useMemo(() => parseSections(page?.content || ""), [page?.content]);

  const allQuestions = useMemo(
    () => sections.flatMap((sec, idx) => parseQuestionsFromSection(sec, idx)),
    [sections]
  );

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(allQuestions.map((q) => q.category)))],
    [allQuestions]
  );

  const filteredQuestions = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return allQuestions.filter((item) => {
      const matchesCat = activeCategory === "All" || item.category === activeCategory;
      const matchesQuery = !qLower || item.searchText.includes(qLower);
      return matchesCat && matchesQuery;
    });
  }, [allQuestions, activeCategory, search]);

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setOpenIds(new Set(filteredQuestions.map((q) => q.id)));
  const collapseAll = () => setOpenIds(new Set());

  return (
    <PageTransition className="overflow-x-clip">
      {/* Header */}
     <section className="arch-grid relative isolate overflow-hidden border-b border-white/10 bg-[#050505] pt-14 pb-12 sm:pt-20">
  {/* Looping background video */}
  <video
    src="/faq.mp4"
    autoPlay={!reduceMotion}
    loop
    muted
    playsInline
    preload="auto"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover"
  />
  {/* Dark overlay so the text stays readable */}
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-black/65" />
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          
          <h1 className="font-display text-4xl leading-[0.94] font-bold tracking-tight text-white uppercase sm:text-6xl lg:text-7xl">
            Frequently Asked <Underline delay={1.6}>
  <ScriptText delay={0.5} className="text-emerald-300">Questions</ScriptText>
</Underline>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist sm:text-lg">
            {page?.intro ||
              "Detailed answers about ordering, verification, nationwide COD delivery, warranty coverage, returns, and sizing."}
          </p>

          {/* Search Bar + Quick Category Filter */}
          <div className="mt-8 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-emerald-300" />
                <input
                  type="text"
                  role="searchbox"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search questions (e.g. COD, tracking, warranty, strap)..."
                  aria-label="Search FAQs"
                  className="w-full rounded-full border border-white/15 bg-charcoal/90 py-3.5 pr-10 pl-11 text-sm text-ivory placeholder:text-mist/60 focus:border-emerald-400 focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-mist hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 font-mono text-[11px] uppercase">
                <button
                  type="button"
                  onClick={expandAll}
                  className="rounded-full border border-white/15 px-4 py-2.5 text-mist transition hover:border-white/40 hover:text-white"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="rounded-full border border-white/15 px-4 py-2.5 text-mist transition hover:border-white/40 hover:text-white"
                >
                  Collapse
                </button>
              </div>
            </div>

            {!loading && categories.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`rounded-full px-4 py-2 font-mono text-[11px] font-semibold tracking-wider uppercase transition ${
                        isActive
                          ? "bg-white text-neutral-950"
                          : "border border-white/12 bg-white/[0.03] text-mist hover:border-white/35 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <CrosshairDivider
            leftLabel="01 ANSWERS"
            rightLabel={`${filteredQuestions.length} TOPICS`}
            className="mt-10 px-0!"
          />
        </div>
      </section>

      {/* Accordion List */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer h-20 rounded-2xl" />
            ))}
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center">
            <p className="font-display text-3xl font-semibold text-white uppercase">
              No Matching Questions Found
            </p>
            <p className="mt-2 text-sm text-mist">
              Try clearing your search or reach out directly on WhatsApp for instant help.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
              className="mt-5 rounded-full bg-white px-6 py-2.5 text-xs font-bold tracking-wider text-neutral-950 uppercase"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/10 border-y border-white/10">
            {filteredQuestions.map((item, idx) => {
              const isOpen = openIds.has(item.id);
              return (
                <ScrollReveal key={item.id} variant="fadeUp" delay={Math.min(idx * 0.03, 0.2)}>
                  <div
                    className={`transition-colors ${
                      isOpen ? "bg-white/[0.025]" : "hover:bg-white/[0.015]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-3 py-6 text-left sm:px-5"
                    >
                      <div className="flex min-w-0 items-baseline gap-4 sm:gap-6">
                        <span
                          className={`shrink-0 font-mono text-xs font-bold ${
                            isOpen ? "text-emerald-300" : "text-mist/60"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] tracking-[0.2em] text-mist/70 uppercase">
                            {item.category}
                          </p>
                          <h2 className="mt-1 font-serif text-xl font-semibold text-ivory sm:text-2xl">
                            {item.question}
                          </h2>
                        </div>
                      </div>

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
                          isOpen
                            ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                            : "border-white/15 text-mist"
                        }`}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-300 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={reduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                          animate={reduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                          exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div
                            className="prose-horology px-3 pb-6 pl-11 text-sm leading-relaxed text-mist sm:px-5 sm:pl-16 sm:text-base"
                            dangerouslySetInnerHTML={{ __html: item.answerHtml }}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        )}

        {/* Concierge CTA Card */}
        <ScrollReveal variant="fadeUp" className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="border border-white bg-white p-6 text-neutral-950 sm:p-8 lg:col-span-7">
            <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
              02 / Personal Guidance
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase sm:text-5xl">
              Still Have A Question?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              Ask us about wrist sizing, bank transfer verification, or express courier routes for
              your city.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-xs font-bold tracking-wider text-white uppercase transition hover:bg-neutral-800"
              >
                Contact Concierge <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/policies/shipping"
                className="inline-flex items-center gap-2 rounded-full border border-neutral-900/20 px-5 py-3 text-xs font-semibold tracking-wider text-neutral-900 uppercase transition hover:border-neutral-950"
              >
                Shipping Policy
              </Link>
            </div>
          </div>

          <div className="glass-panel flex flex-col justify-between rounded-none border border-white/15 p-8 lg:col-span-5">
            <div>
              <p className="font-mono text-[10px] tracking-[0.22em] text-emerald-300 uppercase">
                Instant Channel
              </p>
              <h3 className="mt-2 font-display text-3xl font-semibold text-white uppercase">
                WhatsApp Support
              </h3>
              <p className="mt-2 text-sm text-mist">
                Monday – Saturday, 10:00 AM to 8:00 PM PKT. Share your order number for priority
                help.
              </p>
            </div>
            <div className="mt-6">
              <WhatsAppButton label="Chat on WhatsApp" className="w-full rounded-full" />
            </div>
          </div>
        </ScrollReveal>
      </section>
    </PageTransition>
  );
};
