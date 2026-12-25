import React, { createContext, useContext, useMemo, useState } from 'react';
import { useAuth } from './useAuth';
import type { CartItem, Product } from '../types';

export const DEALER_MOQ = 2;

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  getUnitPrice: (product: Product) => number;
  addToCart: (product: Product, qty?: number) => void;
  updateQuantity: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isApprovedDealer } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);

  const getUnitPrice = (product: Product): number =>
    isApprovedDealer ? product.dealerPrice : product.customerPrice;

  const addToCart = (product: Product, qty?: number) => {
    const minQty = isApprovedDealer ? DEALER_MOQ : 1;
    const addQty = Math.max(qty ?? minQty, 1);

    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + addQty, product.stock);
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, product, quantity: nextQty } : i,
        );
      }
      const initialQty = Math.min(Math.max(addQty, minQty), product.stock);
      if (initialQty <= 0) return prev;
      return [...prev, { product, quantity: initialQty }];
    });
  };

  const updateQuantity = (productId: string, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) return prev.filter((i) => i.product.id !== productId);
      return prev.map((i) => {
        if (i.product.id !== productId) return i;
        const bounded = Math.min(Math.max(qty, 1), i.product.stock);
        return { ...i, quantity: bounded };
      });
    });
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => setItems([]);

  const { totalCount, subtotal } = useMemo(() => {
    let count = 0;
    let sum = 0;
    for (const item of items) {
      count += item.quantity;
      sum += getUnitPrice(item.product) * item.quantity;
    }
    return { totalCount: count, subtotal: sum };
  }, [items, isApprovedDealer]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        getUnitPrice,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
