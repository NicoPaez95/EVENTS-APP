/**
 * @file events-routes.js
 * @description Routing configuration for event-related endpoints.
 * Maps HTTP methods and URL paths to the corresponding controller functions.
 * Path parameters are validated as MongoDB ObjectIds before reaching the controllers.
 * @module routes/events
 * @author Nico Paez
 */

import express from 'express';
import { param } from 'express-validator';
import * as eventsController from '../controllers/events-controller.js';
import validateRequest from '../middleware/validate-request.js';

/** * Express Router instance for event-based paths.
 * @type {import('express').Router} 
 */
const router = express.Router();

/**
 * @route   GET /api/events/
 * @desc    Retrieve a comprehensive list of all events in the system.
 * @access  Public
 */
router.get('/', eventsController.getAllEvents);

/**
 * @route   GET /api/events/:eid
 * @desc    Fetch detailed information for a specific event by its unique ID.
 * @access  Public
 * @param   {string} eid - The unique event identifier (24-character hex ObjectId).
 * @throws  {HttpError} 422 - The provided ID is not a valid ObjectId.
 */
router.get(
    '/:eid',
    [param('eid').isMongoId()],
    validateRequest,
    eventsController.getEventById
);

/**
 * @route   GET /api/events/user/:uid
 * @desc    Retrieve all event entries associated with a specific creator ID.
 * @access  Public
 * @param   {string} uid - The unique user identifier (24-character hex ObjectId).
 * @throws  {HttpError} 422 - The provided ID is not a valid ObjectId.
 */
router.get(
    '/user/:uid',
    [param('uid').isMongoId()],
    validateRequest,
    eventsController.getEventByUserId
);

export default router;