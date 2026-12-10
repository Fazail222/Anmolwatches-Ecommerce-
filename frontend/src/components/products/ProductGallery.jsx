import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

export const ProductGallery = ({ images = [], productName }) => {
  const sorted = [...images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = sorted[selectedIdx] || sorted[0];

  if (sorted.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-3xl border border-white/10 bg-slatecard text-sm text-mist">
        No product imagery available
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="group relative aspect-square overflow-hidden rounded-3xl border gold-hairline bg-charcoal">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.url}
            src={current.url}
            alt={current.alt || productName}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </AnimatePresence>
      </div>

      {sorted.length > 1 && (
        <div className="grid grid-cols-5 gap-3">
          {sorted.map((img, idx) => (
            <button
              key={img._id || img.url || idx}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`aspect-square overflow-hidden rounded-xl border-2 transition ${
                idx === selectedIdx
                  ? "border-gold ring-2 ring-gold/25"
                  : "border-white/10 opacity-65 hover:opacity-100"
              }`}
            >
              <img
                src={img.url}
                alt={img.alt || `${productName} view ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
