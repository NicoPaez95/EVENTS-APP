/**
 * @file useCurrencyFormatter.js
 * @description Returns a price formatter bound to the app currency and the active UI language.
 * Keeps currency and locale decisions in a single place.
 * @module shared/hooks/useCurrencyFormatter
 * @author Nico Paez
 */

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "../utils/paymentFormatter";

/**
 * Single source of truth for the currency used across the app.
 * @constant {string}
 */
const APP_CURRENCY = "ARS";

/**
 * Maps the active i18n language to a BCP 47 locale for number formatting.
 * @constant {Object<string, string>}
 */
const LOCALE_BY_LANG = { en: "en-US", es: "es-AR" };

/**
 * Price formatter hook. Components re-render when the language changes,
 * so prices always follow the language toggle in the header.
 *
 * @hook
 * @category Hooks/Shared
 * @returns {(value: number) => string} Formatter bound to the app currency and active locale.
 */
export const useCurrencyFormatter = () => {
    const { i18n } = useTranslation();
    const lang = i18n.language?.slice(0, 2) || "en";
    const locale = LOCALE_BY_LANG[lang] || "en-US";

    return useCallback(
        (value) => formatCurrency(Number(value) || 0, APP_CURRENCY, locale),
        [locale]
    );
};