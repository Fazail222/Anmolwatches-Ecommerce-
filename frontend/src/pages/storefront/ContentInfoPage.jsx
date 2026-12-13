import { useEffect, useMemo, useRef, useState } from "react";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { CrosshairDivider, MiniWatch } from "../../components/ui/ScrollPrimitives.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";
import {
  buildFallback,
  enrichPage,
  FALLBACK_PAGES,
  parseSections,
  useTimelineScroll,
} from "../../utils/contentPages.js";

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
    background-color: #34d399;
    transform: scale(1.25);
    box-shadow: 0 0 14px rgba(52, 211, 153, 0.7);
  }
  .cip-chapter-body p.lead {
    border-left: 2px solid rgb(52 211 153 / .7);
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

export const ContentInfoPage = ({ slug }) => {
  const { settings } = useSettings();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);

  const trackRef = useRef(null);
  const sectionRefs = useRef([]);
  const progress = useTimelineScroll(trackRef);

  useEffect(() => {
    let active = true;
    api
      .getContentPage(slug)
      .then((res) => {
        if (active) setPage(enrichPage(res?.data, slug, settings));
      })
      .catch(() => {
        if (active) setPage(buildFallback(slug, settings));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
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
{/* Looping background video */}
          <video
            src="/hero.mp4"
            autoPlay={!reduceMotion}
            loop
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover"
          />
          {/* Dark overlay so the text stays readable */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-black/60" />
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
              <h1 className="font-display text-4xl leading-[0.94] font-bold tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
                {page?.title}
              </h1>
              {intro && <p className="mt-4 text-base leading-relaxed text-mist sm:text-lg">{intro}</p>}

              <CrosshairDivider
                leftLabel="01 VERIFIED"
                rightLabel={slug.toUpperCase()}
                className="mt-8 px-0!"
              />
            </header>

            <div ref={trackRef} className="relative mt-16 pl-12 sm:pl-24">
              <div aria-hidden="true" className="absolute top-2 bottom-4 left-5 w-px bg-white/15 sm:left-10" />

              <div
                aria-hidden="true"
                className="absolute top-2 left-5 w-px origin-top bg-emerald-400 sm:left-10"
                style={{ height: "calc(100% - 1.5rem)", transform: `scaleY(${progress})` }}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-5 z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-out sm:left-10"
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
                      className="cip-chapter-node absolute top-8 -left-[2.15rem] h-2.5 w-2.5 rounded-full border border-white/70 bg-[#111] sm:-left-[3.85rem]"
                    />

                    <div className="glass-panel rounded-3xl p-5 sm:p-10">
                      {section.titleHtml && (
                        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-4">
                          <h2
                            className="font-display text-2xl font-semibold tracking-tight text-white uppercase sm:text-3xl"
                            dangerouslySetInnerHTML={{ __html: section.titleHtml }}
                          />
                          <span className="font-mono text-xs tracking-widest text-emerald-300">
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
                <span className="h-1.5 w-1.5 rotate-45 bg-emerald-400" />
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
