/**
 * @file app.js
 * @description Core entry point for the Events App Backend.
 * Orchestrates Express configuration, security headers, rate limiting,
 * database connectivity, cross-origin resource sharing (CORS),
 * and centralized error dispatching.
 * @author Nico Paez
 * @version 1.1.0
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import HttpError from './models/http-error.js';
import eventsRoutes from './routes/events-routes.js';
import userRoutes from './routes/users-routes.js';
import weatherRoutes from './routes/weather-routes.js';
import { connectDB } from './config/db.js';
import { getJwtSecret } from './config/env.js';
import { startDemoDateRefresh } from './config/demo-dates.js';

/**
 * Fail-fast security check.
 * Aborts the process at startup if JWT_KEY is missing or too weak,
 * preventing the API from signing tokens with an insecure secret.
 */
getJwtSecret();

// Establish asynchronous connection to the database
connectDB();
// Keeps the fictitious demo events upcoming (opt-in via REFRESH_DEMO_DATES=true)
startDemoDateRefresh();

/**
 * Express application instance.
 * @type {import('express').Application}
 */
const app = express();

/**
 * Reverse proxy awareness.
 * TRUST_PROXY = number of proxies in front of the app (1 for nginx, 2 for Cloudflare + nginx).
 * Left unset in development: trusting the header without a proxy would let clients spoof their IP.
 */
const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY, 10);
if (Number.isInteger(trustProxyHops) && trustProxyHops > 0) {
  app.set('trust proxy', trustProxyHops);
}

/**
 * Middleware: Security Headers.
 * Applies baseline HTTP hardening headers via Helmet.
 */
app.use(helmet());

/**
 * Middleware: Body Parser.
 * Intercepts and parses incoming requests with JSON payloads up to 10kb.
 */
app.use(express.json({ limit: '10kb' }));

/**
 * Middleware: CORS Policy Handler.
 * Configures security headers to enable controlled cross-origin interaction
 * between the React frontend and this API.
 */
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Origin', 'X-Requested-With', 'Accept']
  })
);

/**
 * Rate limiter factory for API route groups.
 *
 * @function createLimiter
 * @param {number} windowMs - Time window in milliseconds.
 * @param {number} max - Maximum requests allowed per IP within the window.
 * @param {string} message - Error message returned on limit breach.
 * @returns {import('express-rate-limit').RateLimitRequestHandler}
 */
const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new HttpError(message, 429));
    }
  });

const apiLimiter = createLimiter(
  15 * 60 * 1000,
  300,
  'Too many requests from this IP, please try again later.'
);

const authLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  'Too many authentication attempts, please try again later.'
);

const weatherLimiter = createLimiter(
  5 * 60 * 1000,
  60,
  'Too many weather requests, please try again later.'
);

app.use('/api', apiLimiter);

/**
 * Domain-Specific Routes: Events.
 * Mounting the events module at the /api/events prefix.
 */
app.use('/api/events', eventsRoutes);

/**
 * Domain-Specific Routes: Users.
 * Mounting the users module at the /api/users prefix with stricter rate limiting.
 */
app.use('/api/users', authLimiter, userRoutes);

/**
 * Domain-Specific Routes: Weather Proxy.
 * Provides real-time weather data by acting as a secure bridge
 * to external weather providers without exposing sensitive API credentials.
 */
app.use('/api/weather', weatherLimiter, weatherRoutes);

/**
 * Middleware: Unhandled Route Interceptor.
 * Acts as a fallback for any incoming request that does not match
 * the defined API endpoints.
 * @throws {HttpError} 404 - Exception indicating the requested route was not found.
 */
app.use((req, res, next) => {
  const error = new HttpError('Could not find this route.', 404);
  throw error;
});

/**
 * Normalizes arbitrary error codes into a safe HTTP status code.
 *
 * @function resolveHttpStatus
 * @param {unknown} rawCode - Candidate status code from an error object.
 * @returns {number} Valid HTTP status code in range 400-599.
 */
const resolveHttpStatus = (rawCode) => {
  const numericCode = Number(rawCode);
  if (Number.isInteger(numericCode) && numericCode >= 400 && numericCode <= 599) {
    return numericCode;
  }
  return 500;
};

/**
 * Middleware: Global Error Pipeline.
 * Standardizes API error responses. Ensures the client always receives
 * a structured JSON payload with a valid numeric HTTP status code.
 *
 * @param {HttpError|Error} error - The caught exception.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next function.
 */
app.use((error, req, res, next) => {
  // If headers have already been sent to the client, delegate to the default Express error handler.
  if (res.headerSent) {
    return next(error);
  }

  const statusCode = resolveHttpStatus(error?.code ?? error?.statusCode);
  const isProduction = process.env.NODE_ENV === 'production';

  if (!error?.code && !error?.statusCode) {
    console.error('[Unhandled Error]:', error);
  }

  res.status(statusCode).json({
    message:
      statusCode === 500 && isProduction
        ? 'An internal server error occurred!'
        : error?.message || 'An internal server error occurred!',
    status: statusCode
  });
});

/**
 * Server execution port.
 * @type {number|string}
 */
const PORT = process.env.PORT || 5000;

/**
 * Bootstrap: Server Initialization.
 * Launches the listener and logs environment details to the console.
 */
app.listen(PORT, () => {
  console.log(`
  🚀 Server properly initialized!
  📡 API Base URL: http://localhost:${PORT}/api
  🛠️  Execution Mode: ${process.env.NODE_ENV || 'Development'}
  `);
});