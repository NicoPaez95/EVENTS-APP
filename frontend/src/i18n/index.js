/**
 * @file index.js
 * @description Core internationalization (i18n) configuration module.
 * Initializes i18next with structural bundle splitting using explicit namespaces
 * (`events` and `shared`) for domain-specific data and ambient layout components.
 * Integrates runtime browser language detection and React 19 architecture context bindings.
 * @module i18n/index
 * @author Nico Paez
 */

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// Domain specific locale resources
import enEvents from "./locales/en/events.json";
import esEvents from "./locales/es/events.json";

// Shared/Ambient layout component resources
import enShared from "./locales/en/shared.json";
import esShared from "./locales/es/shared.json";

/**
 * Languages the app ships translations for.
 * @constant {string[]}
 */
const SUPPORTED_LANGUAGES = ["en", "es"];

/**
 * i18next Initialization Pipeline
 * Configures localization capabilities across decoupled layers using bundled JSON targets.
 *
 * - `LanguageDetector`: Resolves the active language from the user's saved choice, then the browser.
 * - `initReactI18next`: Bridges i18next lifecycle hooks directly into React hooks and Context API.
 */
i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        /**
         * Static dictionary containing memory-allocated key-value schemas.
         * Separated into structural translation namespaces to optimize lookups.
         * @type {object}
         */
        resources: {
            en: {
                events: enEvents,
                shared: enShared,
            },
            es: {
                events: esEvents,
                shared: esShared,
            },
        },

        /**
         * Languages with translations available. Anything else falls back to `fallbackLng`.
         * @type {string[]}
         */
        supportedLngs: SUPPORTED_LANGUAGES,

        /**
         * Collapses regional variants (es-AR, es-ES, en-GB) to their base language,
         * so they resolve to the bundled `es` / `en` dictionaries.
         * @type {string}
         */
        load: "languageOnly",

        /**
         * Fallback locale strategy if the detected language is unsupported
         * or the requested dictionary keys do not exist in the active profile.
         * @type {string}
         */
        fallbackLng: "en",

        /**
         * Detection strategy. A saved choice (language toggle) wins over the browser setting.
         * The chosen language is persisted in localStorage under "i18nextLng".
         */
        detection: {
            order: ["localStorage", "navigator"],
            caches: ["localStorage"],
        },

        /**
         * Configuration options for string interpolations.
         */
        interpolation: {
            /**
             * Disables manual character escaping.
             * Safe to mark false since React automatically serializes output to protect against XSS injections.
             * @type {boolean}
             */
            escapeValue: false,
        },
    });

/**
 * Keeps the <html lang> attribute in sync with the active language
 * (screen readers and browsers use it for pronunciation and translation prompts).
 */
const syncDocumentLanguage = (language) => {
    document.documentElement.lang = (language || "en").slice(0, 2);
};

syncDocumentLanguage(i18n.language);
i18n.on("languageChanged", syncDocumentLanguage);

export default i18n;