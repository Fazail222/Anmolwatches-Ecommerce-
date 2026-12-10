import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { PageTransition } from "../components/ui/PageTransition.jsx";

export const NotFoundPage = () => (
  <PageTransition className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
    <span className="font-mono text-sm tracking-[0.3em] text-gold uppercase">404</span>
    <h1 className="mt-2 font-serif text-4xl font-semibold text-ivory sm:text-5xl">
      Page Not Found
    </h1>
    <p className="mt-3 text-sm text-mist">
      The page or timepiece you are looking for does not exist or has been moved.
    </p>
    <Link
      to="/"
      className="mt-7 inline-flex items-center gap-2 rounded-xl bg-gold px-6 py-3 text-sm font-bold text-obsidian hover:bg-gold-light"
    >
      <ArrowLeft className="h-4 w-4" /> Return Home
    </Link>
  </PageTransition>
);
