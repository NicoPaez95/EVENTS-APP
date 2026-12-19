/**
 * @file events-controller.js
 * @description Controller logic for event-related operations.
 * Manages database interactions using Mongoose for retrieving,
 * filtering, paginating, and displaying event data.
 * Path parameters are validated upstream by the route-level validation chain.
 * @module controllers/events
 * @author Nico Paez
 */

import HttpError from '../models/http-error.js';
import Event from '../models/event.js';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Normalizes pagination query parameters safely.
 *
 * @function parsePagination
 * @param {import('express').Request['query']} query - Express request query object.
 * @returns {{ page: number, limit: number, skip: number }} Normalized pagination values.
 */
const parsePagination = (query) => {
  const rawPage = Number.parseInt(String(query?.page ?? '1'), 10);
  const rawLimit = Number.parseInt(String(query?.limit ?? String(DEFAULT_LIMIT)), 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, MAX_LIMIT) : DEFAULT_LIMIT;
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * @typedef {Object} Location
 * @property {number} lat - Latitude coordinate.
 * @property {number} lng - Longitude coordinate.
 */

/**
 * @typedef {Object} Event
 * @property {string} id - Unique identifier for the event.
 * @property {string} title - The name of the event.
 * @property {string} description - Detailed information about the event.
 * @property {Location} location - Geographical coordinates.
 * @property {string} address - Physical address of the venue.
 * @property {string} creator - ID of the user who created the event.
 */

/**
 * Retrieves paginated events stored in the database.
 * @async
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next function.
 */
const getAllEvents = async (req, res, next) => {
  const { page, limit, skip } = parsePagination(req.query);

  let events;
  let total;
  try {
    [events, total] = await Promise.all([
      Event.find({})
        .sort({ date: 1 })
        .skip(skip)
        .limit(limit)
        .lean({ getters: true }),
      Event.countDocuments({})
    ]);
  } catch (err) {
    return next(
      new HttpError('Fetching events failed, please try again later.', 500)
    );
  }

  // Normalize _id to id while keeping backward-compatible 'events' payload shape
  const normalizedEvents = events.map((e) => ({
    ...e,
    id: e.id ?? e._id?.toString()
  }));

  res.json({
    events: normalizedEvents,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  });
};

/**
 * Retrieves a specific event by its unique database ID.
 * @async
 * @param {import('express').Request} req - Express request object containing 'eid' param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next function.
 */
const getEventById = async (req, res, next) => {
  const eventId = req.params.eid;
  let event;

  try {
    event = await Event.findById(eventId);
  } catch (err) {
    // Safety net: a malformed id must not surface as a misleading 500
    if (err.name === 'CastError') {
      return next(new HttpError('Invalid identifier.', 422));
    }
    // Database connection or query error
    return next(
      new HttpError('Something went wrong, could not retrieve event data.', 500)
    );
  }

  if (!event) {
    return next(
      new HttpError('Could not find an event for the provided ID.', 404)
    );
  }

  res.json({ event: event.toObject({ getters: true }) });
};

/**
 * Retrieves paginated events created by a specific user.
 * @async
 * @param {import('express').Request} req - Express request object containing 'uid' param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next function.
 */
const getEventByUserId = async (req, res, next) => {
  const userId = req.params.uid;
  const { page, limit, skip } = parsePagination(req.query);

  let userEvents;
  let total;
  try {
    [userEvents, total] = await Promise.all([
      Event.find({ creator: userId })
        .sort({ date: 1 })
        .skip(skip)
        .limit(limit)
        .lean({ getters: true }),
      Event.countDocuments({ creator: userId })
    ]);
  } catch (err) {
    // Safety net: a malformed id must not surface as a misleading 500
    if (err.name === 'CastError') {
      return next(new HttpError('Invalid identifier.', 422));
    }
    return next(
      new HttpError('Fetching user events failed, please try again later.', 500)
    );
  }

  if (!userEvents || userEvents.length === 0) {
    return next(
      new HttpError('Could not find any events for the provided user ID.', 404)
    );
  }

  const normalizedEvents = userEvents.map((event) => ({
    ...event,
    id: event.id ?? event._id?.toString()
  }));

  res.json({
    events: normalizedEvents,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  });
};

export { getAllEvents, getEventById, getEventByUserId }; a