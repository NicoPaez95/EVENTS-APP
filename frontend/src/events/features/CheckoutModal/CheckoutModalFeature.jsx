/**
 * @file CheckoutModalFeature.jsx
 * @description Multi-step ticket purchasing modal orchestrator. Restores step-based
 * sub-components rendering inside the secure structural surface.
 * @module components/events/features/CheckoutModal/CheckoutModalFeature
 * @author Nico Paez
 * */

import React, { useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import { createPortal } from "react-dom";
import { useCheckout } from "../../hooks/useCheckout";
import CheckoutModal from "../../components/CheckoutModal/CheckoutModal.jsx";
import { useTranslation } from "react-i18next";

// ... (mantené acá tus @typedef de QuantityStepI18n, PaymentStepI18n,
//      SuccessStepI18n, ProcessingStepI18n y CheckoutModalI18nBundle sin cambios)

/**
 * Event placeholder used while no event is selected, so the checkout hook always receives an object.
 * @constant {object}
 */
const EMPTY_EVENT = {
  id: "",
  title: "",
  price: 0,
  image: "",
  images: [],
  isBulk: false,
};

/**
 * Delay before resetting the wizard after the modal closes (lets the exit animation finish).
 * @constant {number}
 */
const RESET_DELAY_MS = 300;

/**
 * CheckoutModalFeature Smart Component (Orchestrator).
 *
 * Manages the multi-step purchasing state machine via custom hooks, restricts background
 * window scrolling behaviors upon engagement, and provisions a memoized localized
 * internationalization (i18n) bundle to child presentation surfaces.
 *
 * @component
 * @category Features/Checkout
 * @param {object} props - Component properties.
 * @param {boolean} props.isOpen - Tracking toggle state mapping portal rendering layout visibility.
 * @param {Function} props.onClose - Action notification callback dispatched to unmount or slide out the active modal.
 * @param {object} props.event - The structural event model instance selected for ticket generation purchase pipelines.
 * @returns {React.ReactPortal|null} React portal targeting the #modal-root viewport node, or null.
 */
const CheckoutModalFeature = ({ isOpen, onClose, event }) => {
  const { t } = useTranslation("events");

  const safeEvent = useMemo(() => event || EMPTY_EVENT, [event]);
  const checkout = useCheckout(safeEvent);
  const { resetCheckout } = checkout;

  // Reset the wizard shortly after the modal closes
  useEffect(() => {
    if (isOpen) return undefined;
    const timer = setTimeout(resetCheckout, RESET_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isOpen, resetCheckout]);

  // Lock background scroll while the modal is open and restore the previous value on close
  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  /**
   * Localized bundle handed to the presentational layer.
   * Rebuilt only when the translation function changes (language switch).
   * @type {object}
   */
  const i18nBundle = useMemo(
    () => ({
      cartLot: t("CheckoutModal.cartLot"),
      paymentFramework: t("CheckoutModal.paymentFramework"),
      quantityStep: {
        load: t("CheckoutModal.quantityStep.load"),
        admission: t("CheckoutModal.quantityStep.admission"),
        formatCurrency: t("CheckoutModal.quantityStep.formatCurrency"),
        totalCalculation: t("CheckoutModal.quantityStep.totalCalculation"),
        total: t("CheckoutModal.quantityStep.total"),
        confirm: t("CheckoutModal.quantityStep.confirm"),
      },
      paymentStep: {
        cardHolder: t("CheckoutModal.paymentStep.cardHolder"),
        demoUser: t("CheckoutModal.paymentStep.demoUser"),
        expires: t("CheckoutModal.paymentStep.expires"),
        securityCode: t("CheckoutModal.paymentStep.securityCode"),
        demoHint: t("CheckoutModal.paymentStep.demoHint"),
        demoHintUSe: t("CheckoutModal.paymentStep.demoHintUSe"),
        codeToSuceed: t("CheckoutModal.paymentStep.codeToSuceed"),
        paymentError: t("CheckoutModal.paymentStep.paymentError"),
        backButton: t("CheckoutModal.paymentStep.backButton"),
        payButton: t("CheckoutModal.paymentStep.payButton"),
        cardNumber: t("CheckoutModal.paymentStep.cardNumber"),
        expiryPlaceholder: t("CheckoutModal.paymentStep.expiryPlaceholder"),
        cvc: t("CheckoutModal.paymentStep.cvc"),
      },
      successStep: {
        purchaseSuccessful: t("CheckoutModal.successStep.purchaseSuccessful"),
        entryFor: t("CheckoutModal.successStep.entryFor"),
        isready: t("CheckoutModal.successStep.isready"),
        finish: t("CheckoutModal.successStep.finish"),
      },
      processingStep: {
        processingPayment: t("CheckoutModal.processingStep.processingPayment"),
        validate: t("CheckoutModal.processingStep.validate"),
      },
    }),
    [t]
  );

  if (!isOpen) return null;

  const modalContent = (
    <CheckoutModal
      isOpen={isOpen}
      onClose={onClose}
      event={safeEvent}
      currentStep={checkout.currentStep}
      checkoutProps={{
        quantity: checkout.quantity,
        totalAmount: checkout.totalAmount,
        paymentData: checkout.paymentData,
        error: checkout.error
          ? t(`CheckoutModal.paymentStep.errors.${checkout.error}`)
          : null,
        isFlipped: checkout.isFlipped,
        ticketData: checkout.ticketData,
        handleQuantity: checkout.handleQuantity,
        nextStep: checkout.nextStep,
        prevStep: checkout.prevStep,
        updatePaymentData: checkout.updatePaymentData,
        handlePaymentSubmit: checkout.handlePaymentSubmit,
        setIsFlipped: checkout.setIsFlipped,
      }}
      i18n={i18nBundle}
    />
  );

  // Fall back to <body> if the dedicated portal root is missing from index.html
  const modalRoot = document.getElementById("modal-root") || document.body;

  return createPortal(modalContent, modalRoot);
};

CheckoutModalFeature.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  event: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    title: PropTypes.string,
    price: PropTypes.number,
    image: PropTypes.string,
    images: PropTypes.array,
    isBulk: PropTypes.bool,
  }),
};

export default CheckoutModalFeature;
