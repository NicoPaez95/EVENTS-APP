/**
 * @file authService.js
 * @description Authentication Service.
 * Low-level methods that talk to the Identity Management API. Network requests,
 * JSON parsing and error normalization are delegated to the shared HTTP client.
 * @module Services/Auth
 * @author Nico Paez
 */

import { request } from "shared/services/httpClient";

/**
 * Sends a registration request to create a new user account.
 *
 * @async
 * @function registerUser
 * @param {string} name - The user's full legal name.
 * @param {string} email - A unique, valid email address.
 * @param {string} password - The raw password string.
 * @throws {import("shared/services/httpClient").ApiError} If the request fails or the server rejects the data.
 * @returns {Promise<object>} Object containing: { userId, email, name, token }.
 */
export const registerUser = (name, email, password) =>
  request("/users/register", {
    method: "POST",
    body: { name, email, password },
  });

/**
 * Authenticates an existing user and retrieves a session token.
 *
 * @async
 * @function loginUser
 * @param {string} email - The registered email address.
 * @param {string} password - The user's password.
 * @throws {import("shared/services/httpClient").ApiError} If credentials are invalid or the service is unavailable.
 * @returns {Promise<object>} Object containing: { userId, email, name, token }.
 */
export const loginUser = (email, password) =>
  request("/users/login", {
    method: "POST",
    body: { email, password },
  });