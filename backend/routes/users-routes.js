import express from 'express';
import { body, param } from 'express-validator';
import * as usersController from '../controllers/users-controller.js';
import checkAuth from '../middleware/check-auth.js';
import validateRequest from '../middleware/validate-request.js';

const router = express.Router();

/**
 * Public Authentication Routes
 * Inputs are forced to be strings before reaching the database query,
 * which blocks NoSQL operator injection (e.g. { "$ne": null }).
 */
router.post(
    '/register',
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