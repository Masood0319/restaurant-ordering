"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "saffron-cart-v1";
const MAX_QUANTITY = 50;

function normalize(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) &&
        Number.isFinite(Number(item.quantity))
    )
    .map((item) => ({
      id: item.id,
      name: item.name,
      price: Number(item.price),
      image: typeof item.image === "string" ? item.image : "",
      quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.round(Number(item.quantity)))),
    }));
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setItems(normalize(JSON.parse(stored)));
    } catch {
      // Ignore corrupt storage.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage might be unavailable (private mode); the cart still works in memory.
    }
  }, [items, ready]);

  const add = useCallback((dish, quantity = 1) => {
    const amount = Math.max(1, Math.round(Number(quantity) || 1));
    setItems((previous) => {
      const existing = previous.find((item) => item.id === String(dish.id));
      if (existing) {
        return previous.map((item) =>
          item.id === String(dish.id)
            ? { ...item, quantity: Math.min(MAX_QUANTITY, item.quantity + amount) }
            : item
        );
      }
      return [
        ...previous,
        {
          id: String(dish.id),
          name: dish.name,
          price: Number(dish.price),
          image: dish.image || "",
          quantity: Math.min(MAX_QUANTITY, amount),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((id, quantity) => {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.round(Number(quantity) || 1))),
            }
          : item
      )
    );
  }, []);

  const remove = useCallback((id) => {
    setItems((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = Math.round(
      items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100
    ) / 100;
    return { items, ready, add, setQuantity, remove, clear, count, subtotal };
  }, [items, ready, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}
