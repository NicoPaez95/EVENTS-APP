/**
 * @file db.js
 * @description Database connection configuration using Mongoose.
 * Manages the asynchronous handshake between the Express server and MongoDB Atlas,
 * monitors connection events, and handles graceful shutdown.
 * @module config/db
 * @author Nico Paez
 */

import mongoose from 'mongoose';

let listenersRegistered = false;
let isShuttingDown = false;

/**
 * Registers Mongoose connection lifecycle and OS termination hooks once.
 *
 * @function registerConnectionHooks
 * @returns {void}
 */
const registerConnectionHooks = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (error) => {
    console.error(`\n  ❌ MongoDB connection error: ${error.message}\n`);
  });

  mongoose.connection.on('disconnected', () => {
    if (!isShuttingDown) {
      console.warn('\n  ⚠️  MongoDB disconnected.\n');
    }
  });

  const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`\n  🛑 Received ${signal}. Closing MongoDB connection...`);
    try {
      await mongoose.connection.close(false);
      console.log('  ✅ MongoDB connection closed cleanly.\n');
      process.exit(0);
    } catch (error) {
      console.error(`  ❌ Error closing MongoDB connection: ${error.message}\n`);
      process.exit(1);
    }
  };

  process.once('SIGINT', () => gracefulShutdown('SIGINT'));
  process.once('SIGTERM', () => gracefulShutdown('SIGTERM'));
};

/**
 * Establishes a connection to the MongoDB database.
 * Uses the connection string provided in the environment variables.
 *
 * @async
 * @function connectDB
 * @throws {Error} If the connection string is invalid or the database is unreachable.
 * @returns {Promise<void>}
 */
export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || typeof uri !== 'string' || !uri.trim()) {
    console.error(`
  ❌ MongoDB configuration error: MONGODB_URI is missing or empty.
  ⚠️  Set MONGODB_URI in your .env or VPS environment variables before starting.
    `);
    process.exit(1);
  }

  registerConnectionHooks();

  try {
    // Attempting to connect using the URI from the environment
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000
    });

    console.log(`
  ✅ MongoDB connected successfully!
  📂 Host: ${conn.connection.host}
  🗄️  Database: ${conn.connection.name}
    `);
  } catch (error) {
    console.error(`
  ❌ MongoDB connection error: ${error.message}
  ⚠️  Make sure your MONGODB_URI in .env is correct and your IP is whitelisted.
    `);

    /**
     * Terminate the process with failure.
     * 1 indicates that the process exited due to an unhandled error.
     */
    process.exit(1);
  }
};