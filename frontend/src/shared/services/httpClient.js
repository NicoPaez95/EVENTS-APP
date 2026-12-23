/**
 * @file httpClient.js
 * @description Minimal HTTP client for the backend API.
 * Centralizes base URL resolution, auth headers, safe JSON parsing and error normalization,
 * so services never call `response.json()` on non-JSON bodies (e.g. an HTML 502 page).
 * @module shared/services/httpClient
 * @author Nico Paez
 */

import { API_BASE_URL } from "../config/api";

/**
 * Error raised for every failed API interaction.
 * `status` is 0 when the server could not be reached, otherwise the HTTP status code.
 */
export class ApiError extends Error {
    /**
     * @param {string} message - Human readable error message.
     * @param {object} [details] - Extra error details.
     * @param {number} [details.status] - HTTP status code (0 for network failures).
     * @param {string} [details.code] - Machine readable category: "network" | "http" | "invalid-response".
     */
    constructor(message, { status = 0, code = "http" } = {}) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
    }
}

/**
 * Callback executed when an authenticated request is rejected with 401.
 * @type {(function(): void)|null}
 */
let unauthorizedHandler = null;

/**
 * Registers the callback that reacts to expired or invalid sessions (HTTP 401).
 *
 * @param {(function(): void)|null} handler - Callback, or null to unregister.
 * @returns {void}
 */
export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

/**
 * Parses the response body as JSON only when the server declares JSON.
 *
 * @param {Response} response - Fetch response.
 * @returns {Promise<object|null>} Parsed body, or null when it is not valid JSON.
 */
const parseJsonSafely = async (response) => {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;

    try {
        return await response.json();
    } catch {
        return null;
    }
};

/**
 * Performs a JSON request against the backend API.
 *
 * @async
 * @function request
 * @param {string} path - Path relative to the API base URL (e.g. "/users/login").
 * @param {object} [options] - Request options.
 * @param {string} [options.method] - HTTP method (defaults to GET).
 * @param {string} [options.token] - JWT sent as a Bearer token.
 * @param {object} [options.body] - Payload serialized as JSON.
 * @param {AbortSignal} [options.signal] - Signal used to cancel the request.
 * @returns {Promise<object>} Parsed JSON body of a successful response.
 * @throws {ApiError} On network failure, HTTP error or a non-JSON body.
 * @throws {DOMException} AbortError when the request is cancelled through `signal`.
 */
export const request = async (
    path,
    { method = "GET", token, body, signal } = {}
) => {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers,
            signal,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch (error) {
        // Cancellations are not failures: let callers recognize them
        if (error.name === "AbortError") throw error;
        throw new ApiError("Could not reach the server.", {
            status: 0,
            code: "network",
        });
    }

    const data = await parseJsonSafely(response);

    if (!response.ok) {
        if (response.status === 401 && token && unauthorizedHandler) {
            unauthorizedHandler();
        }
        const message =
            data && typeof data.message === "string" && data.message
                ? data.message
                : `Request failed with status ${response.status}.`;
        throw new ApiError(message, { status: response.status, code: "http" });
    }

    if (data === null) {
        throw new ApiError("The server returned an unexpected response.", {
            status: response.status,
            code: "invalid-response",
        });
    }

    return data;
};