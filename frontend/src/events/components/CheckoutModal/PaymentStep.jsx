/**
 * @file PaymentStep.jsx
 * @description Presentational step component for the billing stage. Dispatches key/value pairs
 * to the parent orchestrator mutation boundaries to guarantee fluid reactive typing.
 * Integrates masking utilities and a live card preview (digit-by-digit fill, active field
 * highlight, brand detection and a 3D flip to the security code side).
 * @module components/events/Checkout/PaymentStep
 * @author Nico Paez
 */

import React, { useState } from "react";
import PropTypes from "prop-types";
import PrimaryButton from "shared/components/UI/PrimaryButton";
import PrimaryInput from "shared/components/UI/PrimaryInput";
import { useCurrencyFormatter } from "shared/hooks/useCurrencyFormatter";
import {
  formatCardNumber,
  formatExpiryDate,
  formatCVC,
} from "../../../shared/utils/paymentFormatter";

/**
 * Number of digits shown on the card preview.
 * @constant {number}
 */
const CARD_LENGTH = 16;

/**
 * Digits per visual group on the card.
 * @constant {number}
 */
const GROUP_SIZE = 4;

/**
 * Inline 3D styles (plain Tailwind 3 has no backface/preserve-3d utilities).
 * @constant {object}
 */
const FACE_STYLE = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

/**
 * Highlight applied to the card area that matches the input being edited.
 * @constant {string}
 */
const ACTIVE_AREA_CLASSES = "ring-2 ring-inverse/70 bg-inverse/10";

/**
 * Detects the card brand from its first digits.
 *
 * @param {string} digits - Card number digits only.
 * @returns {string} "VISA", "MASTERCARD" or an empty string when unknown.
 */
const detectBrand = (digits) => {
  if (digits.startsWith("4")) return "VISA";
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return "MASTERCARD";
  return "";
};

/**
 * CardNumberDisplay: shows the 16 card slots in groups of four.
 * Empty slots show a bullet; each newly typed digit animates in.
 *
 * @param {object} props - Component properties.
 * @param {string} props.digits - Card number digits only.
 * @returns {React.JSX.Element} The card number row.
 */
const CardNumberDisplay = ({ digits }) => {
  const groups = Array.from(
    { length: CARD_LENGTH / GROUP_SIZE },
    (_, groupIndex) =>
      Array.from({ length: GROUP_SIZE }, (__, slotIndex) => {
        const index = groupIndex * GROUP_SIZE + slotIndex;
        return { index, digit: digits[index] || null };
      })
  );

  return (
    <div className="flex justify-center gap-4 text-xl font-mono text-inverse">
      {groups.map((group) => (
        <span key={group[0].index} className="flex gap-0.5">
          {group.map(({ index, digit }) =>
            digit ? (
              // key includes the digit so the entrance animation replays on every change
              <span
                key={`${index}-${digit}`}
                className="inline-block animate-in zoom-in-50 fade-in duration-200"
              >
                {digit}
              </span>
            ) : (
              <span key={`${index}-empty`} className="inline-block opacity-50">
                •
              </span>
            )
          )}
        </span>
      ))}
    </div>
  );
};

CardNumberDisplay.propTypes = {
  digits: PropTypes.string.isRequired,
};

/**
 * PaymentStep Presentational Component.
 *
 * Renders a checkout form segment including a CSS-driven 3D card preview that reacts to typing.
 * The card flips toward its security code side when the CVC input is focused.
 * The total on the pay button follows the active app language through the shared currency hook.
 *
 * @component
 * @category Components/Events/Checkout
 * @param {object} props - Component properties.
 * @param {object} props.paymentData - Structured domain values capturing active user billing records.
 * @param {string} props.paymentData.cardNumber - Formatted card number ("4242 4242 ...").
 * @param {string} props.paymentData.expiry - Expiry date shorthand ("MM/YY").
 * @param {string} props.paymentData.cvv - Card verification value.
 * @param {number} props.totalAmount - Aggregated numeric value translated to final checkout cost.
 * @param {Function} props.onUpdate - Callback triggered when editing fields. Expects field name and value.
 * @param {Function} props.onNext - Callback that submits the payment.
 * @param {Function} props.onPrev - Callback that goes back one step.
 * @param {string|null} props.error - Localized message describing a validation or payment error.
 * @param {boolean} props.isFlipped - Whether the card shows its back side.
 * @param {Function} props.setIsFlipped - Setter for the flip state.
 * @param {object} props.i18n - Explicit translation dictionary slice for visual UI labels.
 * @param {string} props.i18n.cardHolder - Cardholder label.
 * @param {string} props.i18n.demoUser - Static demo cardholder name.
 * @param {string} props.i18n.expires - Expiration date label.
 * @param {string} props.i18n.securityCode - Security code label.
 * @param {string} props.i18n.demoHint - Demo badge header.
 * @param {string} props.i18n.demoHintUSe - Instruction lead-in.
 * @param {string} props.i18n.codeToSuceed - Instruction describing how the demo payment succeeds.
 * @param {string} props.i18n.paymentError - Error panel title.
 * @param {string} props.i18n.backButton - Back button text.
 * @param {string} props.i18n.payButton - Pay button text.
 * @param {string} props.i18n.cardNumber - Card number input placeholder and accessible name.
 * @param {string} props.i18n.expiryPlaceholder - Expiry input placeholder and accessible name.
 * @param {string} props.i18n.cvc - Security code input placeholder and accessible name.
 * @returns {React.JSX.Element} An interactive payment form accompanied by a live card preview.
 */
const PaymentStep = ({
  paymentData,
  totalAmount,
  onUpdate,
  onNext,
  onPrev,
  error,
  isFlipped,
  setIsFlipped,
  i18n,
}) => {
  const formatPrice = useCurrencyFormatter();

  /** Input currently being edited ("cardNumber" | "expiry" | "cvv" | null). */
  const [activeField, setActiveField] = useState(null);

  const digits = paymentData.cardNumber.replace(/\D/g, "");
  const brand = detectBrand(digits);

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-500">
      {/* 1. VISUAL CARD PREVIEW (decorative: the inputs below carry the data) */}
      <div
        className="w-full h-44 mb-8"
        style={{ perspective: "1000px" }}
        aria-hidden="true"
      >
        <div
          className="relative w-full h-full transition-transform duration-700 ease-in-out motion-reduce:transition-none"
          style={{
            transformStyle: "preserve-3d",
            transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          {/* FRONT SIDE */}
          <div
            className="absolute inset-0 w-full h-full bg-gradient-to-br from-primary-hover to-primary rounded-2xl p-6 text-inverse shadow-2xl flex flex-col justify-between border border-inverse/10"
            style={FACE_STYLE}
          >
            <div className="flex justify-between items-start">
              <div className="w-10 h-7 bg-amber-400/20 rounded border border-amber-400/40" />
              <span
                key={brand}
                className="font-bold italic text-secondary-muted animate-in fade-in duration-300"
              >
                {brand || "CARD"}
              </span>
            </div>

            <div
              className={`rounded-md px-2 py-1 transition-all duration-200 ${
                activeField === "cardNumber" ? ACTIVE_AREA_CLASSES : ""
              }`}
            >
              <CardNumberDisplay digits={digits} />
            </div>

            <div className="flex justify-between items-end">
              <div>
                <p className="text-[9px] uppercase text-secondary-muted mb-0.5">
                  {i18n.cardHolder}
                </p>
                <p className="text-xs font-medium tracking-widest uppercase text-inverse">
                  {i18n.demoUser}
                </p>
              </div>
              <div
                className={`text-right rounded-md px-2 py-1 transition-all duration-200 ${
                  activeField === "expiry" ? ACTIVE_AREA_CLASSES : ""
                }`}
              >
                <p className="text-[9px] uppercase text-secondary-muted mb-0.5">
                  {i18n.expires}
                </p>
                <p className="text-sm font-mono text-inverse">
                  {paymentData.expiry || i18n.expiryPlaceholder}
                </p>
              </div>
            </div>
          </div>

          {/* BACK SIDE */}
          <div
            className="absolute inset-0 w-full h-full bg-primary rounded-2xl py-6 text-inverse shadow-2xl flex flex-col border border-inverse/10"
            style={{ ...FACE_STYLE, transform: "rotateY(180deg)" }}
          >
            <div className="w-full h-10 bg-primary-hover mb-4" />
            <div className="px-6">
              <p className="text-[8px] text-right text-secondary-muted uppercase mb-1">
                {i18n.securityCode}
              </p>
              <div
                className={`bg-secondary-light h-9 rounded flex items-center justify-end px-4 border border-secondary-border transition-all duration-200 ${
                  activeField === "cvv" ? "ring-2 ring-accent" : ""
                }`}
              >
                <span className="text-primary font-mono font-bold italic tracking-widest">
                  {paymentData.cvv || "•••"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. DEMO HINT & ERROR ALERT */}
      <div className="space-y-4 mb-6">
        <div className="p-3 bg-accent-muted border border-secondary-border rounded-xl flex items-center gap-3">
          <span className="text-lg" aria-hidden="true">
            ℹ️
          </span>
          <p className="text-[11px] text-accent leading-tight">
            <strong>{i18n.demoHint}:</strong> {i18n.demoHintUSe}{" "}
            <code className="font-bold bg-secondary-light px-1">4242</code>{" "}
            {i18n.codeToSuceed}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 bg-danger-light border-l-4 border-danger text-danger text-xs rounded-r-lg animate-in fade-in slide-in-from-top-1 duration-300"
          >
            <p className="font-bold">{i18n.paymentError}</p>
            <p>{error}</p>
          </div>
        )}
      </div>

      {/* 3. INPUTS FORM WITH LIVE SANITIZATION HANDLERS */}
      <div className="space-y-4">
        <PrimaryInput
          placeholder={i18n.cardNumber}
          value={paymentData.cardNumber}
          inputMode="numeric"
          autoComplete="cc-number"
          onFocus={() => {
            setIsFlipped(false);
            setActiveField("cardNumber");
          }}
          onBlur={() => setActiveField(null)}
          onChange={(e) =>
            onUpdate("cardNumber", formatCardNumber(e.target.value))
          }
          error={!!error}
        />

        <div className="grid grid-cols-2 gap-4">
          <PrimaryInput
            placeholder={i18n.expiryPlaceholder}
            value={paymentData.expiry}
            inputMode="numeric"
            autoComplete="cc-exp"
            onFocus={() => {
              setIsFlipped(false);
              setActiveField("expiry");
            }}
            onBlur={() => setActiveField(null)}
            onChange={(e) =>
              onUpdate("expiry", formatExpiryDate(e.target.value))
            }
          />
          <PrimaryInput
            placeholder={i18n.cvc}
            value={paymentData.cvv}
            inputMode="numeric"
            autoComplete="cc-csc"
            onFocus={() => {
              setIsFlipped(true);
              setActiveField("cvv");
            }}
            onBlur={() => {
              setIsFlipped(false);
              setActiveField(null);
            }}
            onChange={(e) => onUpdate("cvv", formatCVC(e.target.value))}
          />
        </div>
      </div>

      {/* 4. FOOTER BUTTONS */}
      <div className="flex gap-4 mt-8">
        <button
          type="button"
          onClick={onPrev}
          className="flex-1 py-4 text-secondary font-bold hover:bg-secondary-light rounded-xl transition-colors active:scale-95"
        >
          {i18n.backButton}
        </button>
        <PrimaryButton onClick={onNext} fullWidth={false} className="flex-[2]">
          {i18n.payButton} {formatPrice(totalAmount)}
        </PrimaryButton>
      </div>
    </div>
  );
};

PaymentStep.propTypes = {
  paymentData: PropTypes.shape({
    cardNumber: PropTypes.string.isRequired,
    expiry: PropTypes.string.isRequired,
    cvv: PropTypes.string.isRequired,
  }).isRequired,
  totalAmount: PropTypes.number.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onNext: PropTypes.func.isRequired,
  onPrev: PropTypes.func.isRequired,
  error: PropTypes.string,
  isFlipped: PropTypes.bool.isRequired,
  setIsFlipped: PropTypes.func.isRequired,
  i18n: PropTypes.shape({
    cardHolder: PropTypes.string.isRequired,
    demoUser: PropTypes.string.isRequired,
    expires: PropTypes.string.isRequired,
    securityCode: PropTypes.string.isRequired,
    demoHint: PropTypes.string.isRequired,
    demoHintUSe: PropTypes.string.isRequired,
    codeToSuceed: PropTypes.string.isRequired,
    paymentError: PropTypes.string.isRequired,
    backButton: PropTypes.string.isRequired,
    payButton: PropTypes.string.isRequired,
    cardNumber: PropTypes.string.isRequired,
    expiryPlaceholder: PropTypes.string.isRequired,
    cvc: PropTypes.string.isRequired,
  }).isRequired,
};

export default PaymentStep;
