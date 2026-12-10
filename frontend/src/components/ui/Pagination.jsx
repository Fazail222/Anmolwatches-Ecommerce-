import { ChevronLeft, ChevronRight } from "lucide-react";

export const Pagination = ({ meta, onPageChange }) => {
  if (!meta || meta.totalPages <= 1) return null;

  const { page, totalPages } = meta;
  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-slatecard px-3 py-2 text-sm text-ivory transition hover:border-gold/40 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
        Prev
      </button>

      {start > 1 && (
        <>
          <button
            type="button"
            onClick={() => onPageChange(1)}
            className="h-9 min-w-9 rounded-lg border border-white/10 bg-slatecard px-2.5 text-sm text-mist hover:border-gold/40 hover:text-ivory"
          >
            1
          </button>
          {start > 2 && <span className="px-1 text-mist">…</span>}
        </>
      )}

      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          aria-current={p === page ? "page" : undefined}
          className={`h-9 min-w-9 rounded-lg border px-2.5 text-sm font-medium transition ${
            p === page
              ? "border-gold bg-gold text-obsidian shadow-lg shadow-gold/20"
              : "border-white/10 bg-slatecard text-mist hover:border-gold/40 hover:text-ivory"
          }`}
        >
          {p}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-mist">…</span>}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            className="h-9 min-w-9 rounded-lg border border-white/10 bg-slatecard px-2.5 text-sm text-mist hover:border-gold/40 hover:text-ivory"
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-slatecard px-3 py-2 text-sm text-ivory transition hover:border-gold/40 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
};
