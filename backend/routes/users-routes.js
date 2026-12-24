import express from 'express';
import { body, param } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import * as usersController from '../controllers/users-controller.js';
import checkAuth from '../middleware/check-auth.js';
import validateRequest from '../middleware/validate-request.js';
import HttpError from '../models/http-error.js';

const router = express.Router();

const createAuthRouteLimiter = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => next(new HttpError(message, 429)),
  });

const registerLimiter = createAuthRouteLimiter(
  60,
  'Too many registration attempts, please try again later.'
);

const loginLimiter = createAuthRouteLimiter(
  15,
  'Too many authentication attempts, please try again later.'
);

/**
 * Public Authentication Routes
 * Inputs are forced to be strings before reaching the database query,
 * which blocks NoSQL operator injection (e.g. { "$ne": null }).
 */
router.post(
    '/register',
    registerLimiter,
    [
        body('name').isString().bail().trim().notEmpty(),
        body('email').isString().bail().trim().isEmail(),
        body('password').isString().bail().isLength({ min: 8, max: 72 }),
    ],
    validateRequest,
    usersController.register
);

router.post(
    '/login',
    loginLimiter,
    [
        body('email').isString().bail().trim().isEmail(),
        body('password').isString().bail().notEmpty().isLength({ max: 72 }),
    ],
    validateRequest,
    usersController.login
);

router.use(checkAuth);

/**
 * Protected User Preference Routes
 * Ids are validated as 24-char hex ObjectIds before touching the database.
 */
router.get(
    '/:uid/saved',
    [param('uid').isMongoId()],
    validateRequest,
    usersController.getSavedEvents
);

router.patch(
    '/:uid/saved',
    [param('uid').isMongoId(), body('eventId').isString().bail().isMongoId()],
    validateRequest,
    usersController.updateSavedEvents
);

export default router;
