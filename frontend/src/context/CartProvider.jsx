import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../services/api.js";
import { getEffectivePrice } from "../utils/format.js";
import { CartContext } from "./contexts.js";

const STORAGE_KEY = "anmol_watches_cart_v1";
const MAX_QTY_PER_ITEM = 10;

const readStoredCart = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(readStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback((product, quantity = 1) => {
    const safeQty = Math.max(1, Math.min(MAX_QTY_PER_ITEM, Number(quantity) || 1));
    const maxStock = Math.max(0, Number(product.stock ?? 0));
    if (maxStock === 0) return;

    setItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.productId === product._id);
      const unitPrice = getEffectivePrice(product);
      const snapshot = {
        productId: product._id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        brand: product.brand || "",
        imageUrl: product.images?.[0]?.url || "",
        price: product.price,
        salePrice: product.salePrice ?? null,
        unitPrice,
        stock: maxStock,
      };

      if (existingIdx >= 0) {
        const next = [...prev];
        const nextQty = Math.min(MAX_QTY_PER_ITEM, maxStock, next[existingIdx].quantity + safeQty);
        next[existingIdx] = { ...snapshot, quantity: Math.max(1, nextQty) };
        return next;
      }

      return [...prev, { ...snapshot, quantity: Math.min(safeQty, maxStock) }];
    });
    setIsDrawerOpen(true);
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    const parsed = Number(quantity);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const cap = Math.min(MAX_QTY_PER_ITEM, Math.max(1, item.stock ?? MAX_QTY_PER_ITEM));
        return { ...item, quantity: Math.min(cap, Math.max(1, Math.floor(parsed))) };
      })
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const refreshCartFromServer = useCallback(async () => {
    if (items.length === 0) return { notices: [] };
    const notices = [];
    const results = await Promise.all(
      items.map(async (item) => {
        try {
          const res = await api.getPublicProductBySlug(item.slug);
          const fresh = res.data;
          const freshUnitPrice = getEffectivePrice(fresh);
          if (freshUnitPrice !== item.unitPrice) {
            notices.push(`Price updated for ${fresh.name}`);
          }
          if (fresh.stock <= 0) {
            notices.push(`${fresh.name} is currently out of stock`);
          } else if (item.quantity > fresh.stock) {
            notices.push(`Quantity adjusted for ${fresh.name} (${fresh.stock} available)`);
          }
          return {
            ...item,
            name: fresh.name,
            imageUrl: fresh.images?.[0]?.url || item.imageUrl,
            price: fresh.price,
            salePrice: fresh.salePrice ?? null,
            unitPrice: freshUnitPrice,
            stock: fresh.stock,
            quantity:
              fresh.stock > 0
                ? Math.min(item.quantity, MAX_QTY_PER_ITEM, fresh.stock)
                : item.quantity,
            unavailable: false,
          };
        } catch {
          notices.push(`${item.name} is no longer available`);
          return { ...item, unavailable: true, stock: 0 };
        }
      })
    );

    setItems(results);
    return { notices };
  }, [items]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCartFromServer,
    }),
    [
      items,
      itemCount,
      subtotal,
      isDrawerOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCartFromServer,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
