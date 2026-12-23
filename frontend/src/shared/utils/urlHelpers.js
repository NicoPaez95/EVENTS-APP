/**
 * @file urlHelpers.js
 * @description URL safety helpers for data coming from the API (images and links).
 * Only http(s) URLs and relative paths are accepted; any other scheme
 * (javascript:, data:, vbscript:, file: ...) is rejected.
 * @module shared/utils/urlHelpers
 * @author Nico Paez
 */

/**
 * Local placeholder bundled in /public, used when an image URL is missing, unsafe or fails to load.
 * @constant {string}
 */
export const PLACEHOLDER_IMAGE = `${process.env.PUBLIC_URL || ""
    }/assets/images/category/generic-placeholder.webp`;

/**
 * Base used to resolve relative values with the browser's own URL parser.
 * @constant {string}
 */
const PARSE_BASE = "https://base.invalid";

/**
 * Checks that a value is a string URL whose scheme is http or https
 * (relative paths resolve against an https base, so they pass).
 *
 * @function isSafeUrl
 * @param {unknown} value - Candidate URL.
 * @returns {boolean} True when the URL can be used in `src` or `href` safely.
 */
export const isSafeUrl = (value) => {
    if (typeof value !== "string" || !value.trim()) return false;

    try {
        const { protocol } = new URL(value.trim(), PARSE_BASE);
        return protocol === "http:" || protocol === "https:";
    } catch {
        return false;
    }
};

/**
 * Returns the URL if it is safe, otherwise the fallback.
 *
 * @function getSafeImageUrl
 * @param {unknown} value - Candidate image URL.
 * @param {string} [fallback] - Value returned for unsafe input (defaults to the local placeholder).
 * @returns {string} A safe URL or the fallback.
 */
export const getSafeImageUrl = (value, fallback = PLACEHOLDER_IMAGE) =>
    isSafeUrl(value) ? value.trim() : fallback;

/**
 * `onError` handler for <img>: swaps a broken image for the local placeholder once,
 * preventing an infinite error loop if the placeholder itself fails.
 *
 * @function applyImageFallback
 * @param {React.SyntheticEvent<HTMLImageElement>} event - Image error event.
 * @returns {void}
 */
export const applyImageFallback = (event) => {
    const image = event.currentTarget;
    if (image.dataset.fallbackApplied) return;
    image.dataset.fallbackApplied = "true";
    image.src = PLACEHOLDER_IMAGE;
};