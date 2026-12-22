/**
 * @file useCheckout.js
 * @description Custom hook managing the checkout wizard steps and the simulated payment processing.
 * @module events/hooks/useCheckout
 * @author Nico Paez
 */

import { useState, useEffect, useCallback, useMemo, useRef } from "react";

/**
 * Simulated gateway latency, in milliseconds.
 * @constant {number}
 */
const PROCESSING_DELAY_MS = 2000;

/**
 * Value encoded in the demo ticket QR code.
 * @constant {string}
 */
const DEMO_QR_VALUE = "https://github.com/nicopaez";

/**
 * Blank payment form state.
 * @constant {object}
 */
const EMPTY_PAYMENT_DATA = {
  cardNumber: "",
  cardName: "",
  expiry: "",
  cvv: "",
};

/**
 * @typedef {object} CheckoutItem
 * @property {string|number} id - The unique identifier for the event.
 * @property {string} title - The title of the event.
 * @property {number|string} price - The price per ticket (numeric or string formatted).
 * @property {number} [quantity] - The number of tickets to purchase (defaults to 1).
 */

/**
 * @typedef {object} TicketData
 * @property {string} ticketId - Reservation identifier shown on the ticket.
 * @property {string} qrValue - Value encoded in the ticket QR code.
 */

/**
 * Normalizes the hook input into an array of checkout items.
 *
 * @param {CheckoutItem|CheckoutItem[]|undefined} inputItems - Single event or collection.
 * @returns {CheckoutItem[]} A structural array (empty when the input is not valid).
 */
const normalizeItems = (inputItems) => {
  if (Array.isArray(inputItems)) return inputItems;
  if (inputItems && inputItems.id) {
    return [{ ...inputItems, quantity: inputItems.quantity || 1 }];
  }
  return [];
};

/**
 * Sanitizes and casts a price property to a valid number, preventing NaN in calculations.
 *
 * @param {CheckoutItem} item - The checkout item.
 * @returns {number} Clean numerical representation of the unit price.
 */
const getSafePrice = (item) => {
  if (!item || item.price === undefined || item.price === null) return 0;

  if (typeof item.price === "string") {
    // Strips currency characters, commas, or spaces to isolate numeric dots/digits
    const sanitized = item.price.replace(/[^0-9.-]+/g, "");
    return parseFloat(sanitized) || 0;
  }

  return Number(item.price) || 0;
};

/**
 * Builds the mock ticket returned after a successful simulated payment.
 *
 * @returns {TicketData} Ticket identifier and QR value.
 */
const generateTicketData = () => ({
  ticketId: `RES-${Math.floor(100000 + Math.random() * 900000)}`,
  qrValue: DEMO_QR_VALUE,
});

/**
 * Custom hook to manage the checkout wizard steps and payment processing.
 * Safely normalizes input to handle both single event objects and array collections.
 * The pending processing timer is cancelled on reset and on unmount.
 *
 * @param {CheckoutItem|CheckoutItem[]} [inputItems] - Single event item or array of items being purchased.
 * @returns {object} The checkout state, total amount, and step handlers.
 */
export const useCheckout = (inputItems) => {
  // 1. Defensive normalization: always operate on a structural array
  const items = useMemo(() => normalizeItems(inputItems), [inputItems]);

  // 2. Single-item quantity, kept in sync with the incoming props
  const singleItem = items.length === 1 ? items[0] : null;
  const singleItemId = singleItem ? singleItem.id : null;
  const singleItemQuantity = singleItem ? singleItem.quantity || 1 : 1;

  const [quantity, setQuantity] = useState(singleItemQuantity);

  useEffect(() => {
    setQuantity(singleItemQuantity);
  }, [singleItemId, singleItemQuantity]);

  // 3. Derive total amount with strict number casting to prevent NaN
  const totalAmount =
    items.length === 1
      ? quantity * getSafePrice(items[0])
      : items.reduce(
        (sum, item) => sum + getSafePrice(item) * (item.quantity || 1),
        0
      );

  // 4. Wizard state machine
  const [currentStep, setCurrentStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [error, setError] = useState(null);
  const [ticketData, setTicketData] = useState(null);
  const [paymentData, setPaymentData] = useState(EMPTY_PAYMENT_DATA);

  /** Pending processing timer id. */
  const timerRef = useRef(null);

  /**
   * Cancels the pending processing timer, if any.
   */
  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Cancel the timer when the host component unmounts
  useEffect(() => clearTimer, [clearTimer]);

  /**
   * Updates the ticket quantity (Step 1).
   * @param {number} newQuantity - Value to set.
   * @returns {void}
   */
  const handleQuantity = useCallback((newQuantity) => {
    if (newQuantity >= 1) setQuantity(newQuantity);
  }, []);

  /**
   * Updates a single payment field.
   * @param {string} field - Field identifier token.
   * @param {string} value - User raw input payload.
   * @returns {void}
   */
  const updatePaymentData = useCallback((field, value) => {
    setPaymentData((prev) => ({ ...prev, [field]: value }));
  }, []);

  /**
   * Advances the wizard one step.
   * @returns {void}
   */
  const nextStep = useCallback(() => setCurrentStep((prev) => prev + 1), []);

  /**
   * Rewinds the wizard one step.
   * @returns {void}
   */
  const prevStep = useCallback(() => setCurrentStep((prev) => prev - 1), []);

  /**
   * Starts the simulated payment authorization. Ignored while a payment is already in flight.
   * @returns {void}
   */
  const handlePaymentSubmit = useCallback(() => {
    if (timerRef.current) return;

    setError(null);
    setCurrentStep(3); // Processing loader step
    setIsProcessing(true);

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setTicketData(generateTicketData());
      setCurrentStep(4); // Success screen
      setIsProcessing(false);
    }, PROCESSING_DELAY_MS);
  }, []);

  /**
   * Resets the whole wizard to its baseline and cancels any pending payment timer.
   * @returns {void}
   */
  const resetCheckout = useCallback(() => {
    clearTimer();
    setCurrentStep(1);
    setQuantity(singleItemQuantity);
    setIsProcessing(false);
    setIsFlipped(false);
    setError(null);
    setTicketData(null);
    setPaymentData(EMPTY_PAYMENT_DATA);
  }, [clearTimer, singleItemQuantity]);

  return {
    items,
    quantity,
    totalAmount,
    currentStep,
    isProcessing,
    isFlipped,
    error,
    ticketData,
    paymentData,
    setIsFlipped,
    handleQuantity,
    updatePaymentData,
    nextStep,
    prevStep,
    handlePaymentSubmit,
    resetCheckout,
  };
};