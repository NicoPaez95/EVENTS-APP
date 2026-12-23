/**
 * @file CheckoutModal.jsx
 * @description Presentational structural framework for the secure checkout ecosystem.
 * Dynamically switches internal atomic step interfaces based on operational flags.
 * @module components/events/components/CheckoutModal/CheckoutModal
 * @author Nico Paez
 */

import React from "react";
import PropTypes from "prop-types";
import QuantityStep from "./QuantityStep";
import PaymentStep from "./PaymentStep";
import ProcessingStep from "./ProcessingStep";
import SuccessStep from "./SuccessStep";
import CloseButton from "shared/components/UI/CloseButton";
import { getSafeImageUrl, applyImageFallback } from "shared/utils/urlHelpers";

/**
 * CheckoutModal Presentational Component.
 *
 * Provides the visual structural shell, background glass backdrop blur effect,
 * conditional top banner stack for bulk/single events, and switches layout states
 * between ticket selection, credit card forms, and final completion ticketing tokens.
 * Banner image URLs are validated before rendering; the banner is hidden if none is safe.
 *
 * @component
 * @category Components/Events
 * @param {object} props - Component properties.
 * @param {Function} props.onClose - Trigger callback dispatched to dismiss the layout.
 * @param {object} props.event - Selected event data containing titles, prices, and media arrays.
 * @param {number} props.currentStep - Sequential state machine active step indicator (1 to 4).
 * @param {object} props.checkoutProps - Destructured functional operations and states bundled by the hook.
 * @param {object} props.i18n - Layered translation map namespaces extracted from localization files.
 * @returns {React.JSX.Element} The rendered modal structural shell layout.
 */
const CheckoutModal = ({
  onClose,
  event,
  currentStep,
  checkoutProps,
  i18n,
}) => {
  const stackRotations = [
    "-rotate-6 -translate-x-4",
    "rotate-0 z-10 scale-105",
    "rotate-6 translate-x-4",
  ];

  // Validated media: empty values are dropped so unsafe URLs are never rendered
  const heroImage = getSafeImageUrl(event.image, "");
  const heroImages = Array.isArray(event.images)
    ? event.images.map((src) => getSafeImageUrl(src, "")).filter(Boolean)
    : [];
  const showHero = (heroImage || heroImages.length > 0) && currentStep < 3;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Surface Structure */}
      <div
        className="relative bg-surface w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-300 flex flex-col border border-secondary-border"
        role="dialog"
        aria-modal="true"
      >
        {/* --- HERO MEDIA BANNER (Dynamic Stack Selection) --- */}
        {showHero && (
          <div className="relative w-full h-44 bg-primary overflow-hidden flex items-center justify-center select-none">
            {event.isBulk && heroImages.length > 0 ? (
              <>
                <img
                  src={heroImages[0]}
                  alt=""
                  onError={applyImageFallback}
                  className="absolute inset-0 w-full h-full object-cover blur-xl opacity-40 scale-110 pointer-events-none"
                />
                <div className="relative flex items-center justify-center w-full h-full pt-2">
                  {heroImages.slice(0, 3).map((img, index) => (
                    <img
                      key={`${img}-${index}`}
                      src={img}
                      alt=""
                      onError={applyImageFallback}
                      className={`w-20 h-28 object-cover rounded-xl shadow-2xl border-2 border-inverse/90 transition-transform duration-300 ${
                        stackRotations[index] || ""
                      }`}
                    />
                  ))}
                </div>
              </>
            ) : (
              heroImage && (
                <img
                  src={heroImage}
                  alt=""
                  onError={applyImageFallback}
                  className="w-full h-full object-cover"
                />
              )
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-black/10 pointer-events-none" />

            {event.isBulk && (
              <span className="absolute bottom-3 left-4 bg-primary/80 backdrop-blur-sm text-inverse text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md z-20">
                {i18n.cartLot}
              </span>
            )}
          </div>
        )}

        {/* Close Interaction Point */}
        <div className="absolute top-4 right-4 z-20">
          <CloseButton onClick={onClose} ariaLabel="Close modal" />
        </div>

        {/* Dynamic Composite Step Pipeline */}
        <div className="p-8 flex-grow">
          {currentStep === 1 && (
            <QuantityStep
              event={event}
              quantity={checkoutProps.quantity}
              totalAmount={checkoutProps.totalAmount}
              onQuantityChange={checkoutProps.handleQuantity}
              onNext={checkoutProps.nextStep}
              i18n={i18n.quantityStep}
            />
          )}

          {currentStep === 2 && (
            <PaymentStep
              paymentData={checkoutProps.paymentData}
              totalAmount={checkoutProps.totalAmount}
              onUpdate={checkoutProps.updatePaymentData}
              onNext={checkoutProps.handlePaymentSubmit}
              onPrev={checkoutProps.prevStep}
              error={checkoutProps.error}
              isFlipped={checkoutProps.isFlipped}
              setIsFlipped={checkoutProps.setIsFlipped}
              i18n={i18n.paymentStep}
            />
          )}

          {currentStep === 3 && <ProcessingStep i18n={i18n.processingStep} />}

          {currentStep === 4 && (
            <SuccessStep
              event={event}
              quantity={checkoutProps.quantity}
              ticketData={checkoutProps.ticketData}
              onClose={onClose}
              i18n={i18n.successStep}
            />
          )}
        </div>

        {/* Security Baseline Context */}
        {currentStep < 4 && (
          <div className="bg-secondary-light py-3 border-t border-secondary-border flex justify-center items-center gap-2 mt-auto">
            <span className="text-[10px] font-bold text-secondary uppercase tracking-widest">
              {i18n.paymentFramework}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

CheckoutModal.propTypes = {
  onClose: PropTypes.func.isRequired,
  event: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    title: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    price: PropTypes.number,
    image: PropTypes.string,
    images: PropTypes.array,
    isBulk: PropTypes.bool,
  }).isRequired,
  currentStep: PropTypes.number.isRequired,
  checkoutProps: PropTypes.shape({
    quantity: PropTypes.number.isRequired,
    totalAmount: PropTypes.number.isRequired,
    paymentData: PropTypes.object.isRequired,
    error: PropTypes.string,
    isFlipped: PropTypes.bool,
    ticketData: PropTypes.object,
    handleQuantity: PropTypes.func.isRequired,
    nextStep: PropTypes.func.isRequired,
    prevStep: PropTypes.func.isRequired,
    updatePaymentData: PropTypes.func.isRequired,
    handlePaymentSubmit: PropTypes.func.isRequired,
    setIsFlipped: PropTypes.func,
  }).isRequired,
  i18n: PropTypes.shape({
    cartLot: PropTypes.string,
    paymentFramework: PropTypes.string,
    quantityStep: PropTypes.object,
    paymentStep: PropTypes.object,
    processingStep: PropTypes.object,
    successStep: PropTypes.object,
  }).isRequired,
};

export default CheckoutModal;
