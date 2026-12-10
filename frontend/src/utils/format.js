export const formatPKR = (amount) => {
  const numeric = Number(amount ?? 0);
  if (!Number.isFinite(numeric)) return "PKR 0";
  return `PKR ${Math.round(numeric).toLocaleString("en-PK")}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-PK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-PK", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const getEffectivePrice = (product) => {
  if (!product) return 0;
  if (
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    product.salePrice < product.price
  ) {
    return product.salePrice;
  }
  return product.price;
};

export const PAYMENT_METHOD_LABELS = {
  cod: "Cash on Delivery (COD)",
  bank_transfer: "Bank Transfer",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
};

export const ORDER_STATUS_META = {
  pending: { label: "Pending", tone: "amber" },
  confirmed: { label: "Confirmed", tone: "gold" },
  processing: { label: "Processing", tone: "gold" },
  dispatched: { label: "Dispatched", tone: "emerald" },
  delivered: { label: "Delivered", tone: "emerald" },
  cancelled: { label: "Cancelled", tone: "crimson" },
  returned: { label: "Returned", tone: "crimson" },
};

export const PAYMENT_STATUS_META = {
  unpaid: { label: "Unpaid", tone: "amber" },
  pending_verification: { label: "Pending Verification", tone: "gold" },
  paid: { label: "Paid", tone: "emerald" },
  refunded: { label: "Refunded", tone: "crimson" },
};

export const ALLOWED_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["dispatched", "cancelled"],
  dispatched: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export const buildWhatsAppUrl = (number, text = "Assalam-o-Alaikum, I have a question about Anmol Watches.") => {
  const digits = String(number || "").replace(/[^\d]/g, "");
  if (!digits) return "#";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};
