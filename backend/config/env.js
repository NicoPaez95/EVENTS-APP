/**
 * @file env.js
 * @description Centralized environment validation for the Events App Backend.
 * Enforces a fail-fast policy: the process must not start with missing
 * or weak security-critical configuration.
 * @module config/env
 * @author Nico Paez
 */

/**
 * Minimum accepted length for the JWT signing secret.
 * @type {number}
 */
const MIN_JWT_SECRET_LENGTH = 32;

/**
 * Reads and validates the JWT signing secret from the environment.
 * Intentionally has no fallback value: a missing or weak secret must
 * stop the server instead of silently signing tokens with a public key.
 *
 * @function getJwtSecret
 * @returns {string} The validated secret used to sign and verify JWTs.
 * @throws {Error} If JWT_KEY is undefined, empty, or shorter than the minimum length.
 */
export const getJwtSecret = () => {
    const secret = process.env.JWT_KEY;

    if (!secret || secret.trim().length < MIN_JWT_SECRET_LENGTH) {
        throw new Error(
            `JWT_KEY must be defined in the environment and be at least ${MIN_JWT_SECRET_LENGTH} characters long.`
        );
    }

    return secret;
};