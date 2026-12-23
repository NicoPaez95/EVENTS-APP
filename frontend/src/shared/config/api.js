/**
 * @file api.js
 * @description Single source of truth for the backend API base URL.
 * Create React App only exposes variables prefixed with REACT_APP_ (inlined at build time).
 * @module shared/config/api
 * @author Nico Paez
 */

/**
 * Fallback used when REACT_APP_API_URL is not defined:
 * local backend in development, same-origin "/api" in production builds.
 * @constant {string}
 */
const FALLBACK_API_URL =
    process.env.NODE_ENV === "production" ? "/api" : "http://localhost:5000/api";

/**
 * Backend API base URL, without a trailing slash.
 * @constant {string}
 */
export const API_BASE_URL = (
    process.env.REACT_APP_API_URL || FALLBACK_API_URL
).replace(/\/+$/, "");