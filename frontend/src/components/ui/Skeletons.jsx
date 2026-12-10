export const ProductCardSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-white/8 bg-slatecard p-3">
    <div className="skeleton-shimmer aspect-[4/5] w-full rounded-xl" />
    <div className="mt-4 space-y-2.5 px-1 pb-2">
      <div className="skeleton-shimmer h-3 w-1/3 rounded" />
      <div className="skeleton-shimmer h-5 w-4/5 rounded" />
      <div className="skeleton-shimmer h-4 w-1/2 rounded" />
    </div>
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, idx) => (
      <ProductCardSkeleton key={idx} />
    ))}
  </div>
);
