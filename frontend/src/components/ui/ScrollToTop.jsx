import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

export const ScrollToTop = () => {
  const { pathname, search } = useLocation();
  const [show, setShow] = useState(false);

  // Stop the browser restoring the old scroll position after a reload
  useEffect(() => {
    window.history.scrollRestoration = "manual";
  }, []);

  // Start at the top on reload and on every page change
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search]);

  // Show the button after scrolling down
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  };

  if (!show) return null;

  return (
 <button
  type="button"
  onClick={goTop}
  aria-label="Scroll to top"
  className="fixed right-5 bottom-24 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/80 text-white backdrop-blur transition hover:border-emerald-400 hover:bg-emerald-400 hover:text-neutral-950"
>
  <ArrowUp className="h-5 w-5" />
</button>
  );
};