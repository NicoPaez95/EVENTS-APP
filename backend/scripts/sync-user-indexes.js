/**
 * @file sync-user-indexes.js
 * @description One-off maintenance script to synchronize Mongoose indexes for the User collection.
 * Run manually after cleaning up any duplicate case-insensitive emails in MongoDB.
 * @module scripts/syncUserIndexes
 * @author Nico Paez
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import User from '../models/user.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Connects to MongoDB, synchronizes indexes on the User model, and closes the connection.
 *
 * @async
 * @function run
 * @returns {Promise<void>}
 */
const run = async () => {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        console.error('[sync-user-indexes] MONGODB_URI is not defined in the environment.');
        process.exit(1);
    }

    try {
        await mongoose.connect(uri);
        const result = await User.syncIndexes();
        console.log('[sync-user-indexes] Synced User indexes:', result);
    } catch (err) {
        console.error('[sync-user-indexes] Index sync failed:', err);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

run();