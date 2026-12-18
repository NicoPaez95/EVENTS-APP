/**
 * @file check-auth.js
 * @description Middleware to validate JWT tokens and protect private routes.
 * Ensures the request contains a valid authorization header and attaches the user identity to the request object.
 * @module middleware/check-auth
 * @author Nico Paez
 */

import jwt from 'jsonwebtoken';
import HttpError from '../models/http-error.js';
import { getJwtSecret } from '../config/env.js';

/**
 * Validates the incoming JWT token from the Authorization header.
 *
 * @function checkAuth
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {void} Calls next() if authentication is successful, otherwise forwards an HttpError (401).
 */
export default (req, res, next) => {
    /**
     * Skip authentication for OPTIONS requests to handle CORS preflight.
     */
    if (req.method === 'OPTIONS') {
        return next();
    }

    try {
        /**
         * Extract the scheme and token from the "Authorization: Bearer <TOKEN>" header.
         * Falls back to an empty string so a missing header is handled explicitly
         * instead of throwing an accidental TypeError.
         */
        const authHeader = req.headers.authorization || '';
        const [scheme, token] = authHeader.split(' ');

        /**
         * Reject the request if the scheme is not "Bearer" or the token is missing.
         */
        if (scheme !== 'Bearer' || !token) {
            throw new Error('Authentication failed!');
        }

        /**
         * Verify the token signature using the validated secret and decode the payload.
         * The algorithm is pinned to HS256 so no other algorithm is ever accepted.
         */
        const decodedToken = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });

        /**
         * Attach the decoded userId to the request object for use in protected controllers.
         */
        req.userData = { userId: decodedToken.userId };
        next();
    } catch (err) {
        /**
         * Any failure (missing header, malformed token, bad signature, expired token)
         * results in a 401 Unauthorized response.
         */
        return next(new HttpError('Authentication failed!', 401));
    }
};