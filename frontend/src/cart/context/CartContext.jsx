/**
 * @file CartContext.jsx
 * @description Global state provider for managing multi-ticket commercial selections,
 * operational quantity boundaries, session inventory constraints, and aggregate pricing computations.
 * @module cart/context/CartContext
 * @author Nico Paez
 */

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";

const CartContext = createContext(null);

const MAX_TICKETS_PER_EVENT = 5;

/**
 * localStorage key holding the cart session.
 * @constant {string}
 */
const CART_STORAGE_KEY = "app_cart_session";

/**
 * Reads the persisted cart. Corrupt or unexpected data results in an empty cart.
 *
 * @returns {object} Map of { [eventId]: { event, quantity } }.
 */
const readStoredCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch (error) {
    console.error("[CartContext] Hydration Error:", error);
    return {};
  }
};

/**
 * Returns a copy of the cart map without the given key.
 *
 * @param {object} cart - Current cart map.
 * @param {string|number} eventId - Key to drop.
 * @returns {object} A new cart map.
 */
const withoutItem = (cart, eventId) =>
  Object.fromEntries(
    Object.entries(cart).filter(([key]) => key !== String(eventId))
  );

/**
 * CartProvider Component.
 *
 * The cart map is mirrored in a ref so mutators can validate against the latest value
 * synchronously (needed to report cap violations accurately from `addToCart`).
 *
 * @component
 * @param {object} props - Component properties.
 * @param {import("react").ReactNode} props.children - Subtree children nodes.
 * @returns {React.JSX.Element} The context wrapper layer.
 */
export const CartProvider = ({ children }) => {
  // Structure: { [eventId]: { event: EventObject, quantity: number } }
  const [cartItems, setCartItems] = useState(readStoredCart);
  const cartRef = useRef(cartItems);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (error) {
      console.error("[CartContext] Persist Error:", error);
    }
  }, [cartItems]);

  /**
   * Single write path: keeps the ref and the React state aligned.
   * @param {object} next - New cart map.
   */
  const commit = useCallback((next) => {
    cartRef.current = next;
    setCartItems(next);
  }, []);

  /**
   * Adds an event experience or increments its operational quantity inside the cart.
   * @function
   * @param {object} event - The target event resource metadata.
   * @returns {boolean} True if operation succeeded, false if capped by limits.
   */
  const addToCart = useCallback(
    (event) => {
      const current = cartRef.current;
      const currentQty = current[event.id]?.quantity ?? 0;

      if (currentQty >= MAX_TICKETS_PER_EVENT) return false;

      commit({
        ...current,
        [event.id]: { event, quantity: currentQty + 1 },
      });
      return true;
    },
    [commit]
  );

  /**
   * Updates the exact ticket volume for a specific catalog key.
   * @function
   * @param {string|number} eventId - Target signature.
   * @param {number} quantity - New target value.
   */
  const updateQuantity = useCallback(
    (eventId, quantity) => {
      const current = cartRef.current;
      if (!current[eventId] || !Number.isFinite(quantity)) return;

      if (quantity <= 0) {
        commit(withoutItem(current, eventId));
        return;
      }

      commit({
        ...current,
        [eventId]: {
          ...current[eventId],
          quantity: Math.min(quantity, MAX_TICKETS_PER_EVENT),
        },
      });
    },
    [commit]
  );

  /**
   * Drops an element entirely from the active commercial allocation map.
   * @function
   * @param {string|number} eventId - Unique structural key.
   */
  const removeFromCart = useCallback(
    (eventId) => {
      commit(withoutItem(cartRef.current, eventId));
    },
    [commit]
  );

  /** Flushes all parameters to clean up session memory states. */
  const clearCart = useCallback(() => {
    commit({});
  }, [commit]);

  /** Checks if an item is currently present in the cart array keys. */
  const isInCart = useCallback(
    (eventId) => {
      return !!cartItems[eventId];
    },
    [cartItems]
  );

  /** Compute operational sums and count metrics */
  const cartSummary = useMemo(() => {
    const itemsArray = Object.values(cartItems);
    const totalItems = itemsArray.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = itemsArray.reduce(
      (sum, item) => sum + (item.event.price || 0) * item.quantity,
      0
    );

    return {
      items: itemsArray,
      totalItems,
      totalAmount,
    };
  }, [cartItems]);

  /**
   * Compound Value Memoization Layer.
   * Guarantees reference equality to prevent down-tree visual rendering cascading.
   */
  const value = useMemo(
    () => ({
      cartItems,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      isInCart,
      ...cartSummary,
    }),
    [
      cartItems,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      isInCart,
      cartSummary,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

/**
 * Hook to access commercial e-commerce state modifiers.
 * @function
 * @returns {object} Context actions and state mappings.
 */
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error(
      "useCart must be executed within a valid CartProvider subtree."
    );
  }
  return context;
};
