export const parsePagination = (query = {}, defaults = { page: 1, limit: 12, maxLimit: 100 }) => {
  const maxLimit = defaults.maxLimit ?? 100;
  const page = Math.max(1, Number.parseInt(query.page, 10) || defaults.page || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || defaults.limit || 12;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const buildPaginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
