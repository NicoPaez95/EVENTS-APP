// backend/middleware/validate-request.js

/**
 * @file validate-request.js
 * @description Middleware that stops the request when express-validator rules fail.
 * Must be placed after the validation chain and before the controller.
 * @module middleware/validate-request
 * @author Nico Paez
 */

import { validationResult } from 'express-validator';
import HttpError from '../models/http-error.js';

/**
 * Forwards a 422 HttpError if any validation rule failed.
 *
 * @function validateRequest
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {void}
 */
export default (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return next(new HttpError('Invalid inputs passed, please check your data.', 422));
    }
    next();
};