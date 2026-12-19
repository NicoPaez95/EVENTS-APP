/**
 * @file users-controller.js
 * @description Business logic for user management, authentication, and saved events.
 * Implements JWT-based security and password hashing.
 * Input shape is validated upstream by the route-level validation chain
 * (see middleware/validate-request.js).
 * @module controllers/userController
 * @author Nico Paez
 */
import { getJwtSecret } from '../config/env.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import HttpError from '../models/http-error.js';
import User from '../models/user.js';

/**
 * Registers a new user in the database.
 *
 * @async
 * @function register
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 */
const register = async (req, res, next) => {
  const { name, password } = req.body;
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new HttpError('User exists already, please login instead.', 422));
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const createdUser = new User({
      name: typeof name === 'string' ? name.trim() : name,
      email,
      password: hashedPassword,
      image: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png',
      savedEvents: [],
    });

    await createdUser.save();

    const token = jwt.sign(
      { userId: createdUser.id, email: createdUser.email },
      getJwtSecret(),
      { expiresIn: '1h' }
    );

    res.status(201).json({
      userId: createdUser.id,
      email: createdUser.email,
      name: createdUser.name,
      token: token,
    });
  } catch (err) {
    return next(new HttpError('Registering user failed, please try again later.', 500));
  }
};

/**
 * Authenticates a user and generates a session token.
 *
 * @async
 * @function login
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 */
const login = async (req, res, next) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const { password } = req.body;

  let existingUser;
  try {
    // Password is excluded by default (select: false in models/user.js)
    existingUser = await User.findOne({ email }).select('+password');
  } catch (err) {
    return next(new HttpError('Logging in failed, please try again later.', 500));
  }

  if (!existingUser) {
    return next(new HttpError('Invalid credentials, could not log you in.', 401));
  }

  let isValidPassword = false;
  try {
    isValidPassword = await bcrypt.compare(password, existingUser.password);
  } catch (err) {
    return next(new HttpError('Could not log you in, please check your credentials.', 500));
  }

  if (!isValidPassword) {
    return next(new HttpError('Invalid credentials, could not log you in.', 401));
  }

  let token;
  try {
    token = jwt.sign(
      { userId: existingUser.id, email: existingUser.email },
      getJwtSecret(),
      { expiresIn: '1h' }
    );
  } catch (err) {
    return next(new HttpError('Logging in failed, please try again later.', 500));
  }

  res.json({
    userId: existingUser.id,
    email: existingUser.email,
    name: existingUser.name,
    token: token,
  });
};

/**
 * Fetches the list of saved event IDs for a specific user.
 * Includes a security check to ensure the requester owns the data.
 *
 * @async
 * @function getSavedEvents
 * @param {import('express').Request} req - Express request object containing the 'uid' param.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 */
const getSavedEvents = async (req, res, next) => {
  const userId = req.params.uid;

  if (userId !== req.userData.userId) {
    return next(new HttpError('Forbidden: You are not authorized to access these saved events.', 403));
  }

  try {
    const user = await User.findById(userId);
    if (!user) return next(new HttpError('User not found', 404));

    const savedIds = user.savedEvents.map((id) => id.toString());
    res.json({ savedEvents: savedIds });
  } catch (err) {
    // Safety net: a malformed id must not surface as a misleading 500
    if (err.name === 'CastError') {
      return next(new HttpError('Invalid identifier.', 422));
    }
    return next(new HttpError('Fetching saved events failed.', 500));
  }
};

/**
 * Toggles an event ID within the user's savedEvents collection.
 * Uses atomic Mongoose operations (addToSet/pull) for consistency.
 * Includes a security check to ensure the requester is the account owner.
 *
 * @async
 * @function updateSavedEvents
 * @param {import('express').Request} req - Express request object containing the 'uid' param and 'eventId' body field.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 */
const updateSavedEvents = async (req, res, next) => {
  const userId = req.params.uid;
  const { eventId } = req.body;

  if (userId !== req.userData.userId) {
    return next(new HttpError('Forbidden: You are not authorized to modify this user data.', 403));
  }

  try {
    const user = await User.findById(userId);
    if (!user) return next(new HttpError('User not found', 404));

    // eventId is guaranteed to be a valid ObjectId string by the route validation
    const isSaved = user.savedEvents.some((id) => id.toString() === eventId);

    if (isSaved) {
      user.savedEvents.pull(eventId);
    } else {
      user.savedEvents.addToSet(eventId);
    }

    await user.save();
    const savedIds = user.savedEvents.map((id) => id.toString());
    res.json({ savedEvents: savedIds });
  } catch (err) {
    // Safety net: a malformed id must not surface as a misleading 500
    if (err.name === 'CastError') {
      return next(new HttpError('Invalid identifier.', 422));
    }
    console.error('[UserController Error]:', err);
    return next(new HttpError('Updating saved events failed.', 500));
  }
};

export { register, login, getSavedEvents, updateSavedEvents };