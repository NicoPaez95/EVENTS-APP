/**
 * @file demo-dates.js
 * @description Keeps the fictitious demo events upcoming. Any event whose date has passed is
 * moved forward in multiples of a fixed period (28 days, a whole number of weeks, so the weekday
 * is preserved). Opt-in through REFRESH_DEMO_DATES=true: it must never touch real data.
 * @module utils/demo-dates
 * @author Nico Paez
 */

import mongoose from 'mongoose';
import Event from '../models/event.js';

/**
 * Milliseconds in one day.
 * @constant {number}
 */
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Rolling period, in days. A multiple of 7 keeps each event on the same weekday.
 * @constant {number}
 */
const ROLLING_PERIOD_DAYS = 28;

/**
 * Rolling period, in milliseconds.
 * @constant {number}
 */
const PERIOD_MS = ROLLING_PERIOD_DAYS * DAY_MS;

/**
 * How often the refresh runs while the server is up (6 hours).
 * @constant {number}
 */
const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;

/**
 * Moves every past event forward by the smallest whole number of periods that makes it upcoming.
 * Runs as a single server-side update, so it is atomic and needs no documents loaded in memory.
 *
 * @async
 * @function refreshDemoEventDates
 * @param {Date} [now] - Reference instant (defaults to the current time).
 * @returns {Promise<number>} How many events were moved.
 */
export const refreshDemoEventDates = async (now = new Date()) => {
    const result = await Event.collection.updateMany(
        { date: { $lte: now } },
        [
            {
                $set: {
                    date: {
                        $add: [
                            '$date',
                            {
                                $multiply: [
                                    PERIOD_MS,
                                    {
                                        $add: [
                                            {
                                                $floor: {
                                                    $divide: [{ $subtract: [now, '$date'] }, PERIOD_MS],
                                                },
                                            },
                                            1,
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                },
            },
        ]
    );

    return result.modifiedCount;
};

/**
 * Starts the demo date maintenance: one run as soon as the database is connected,
 * then one every few hours. Does nothing unless REFRESH_DEMO_DATES is "true".
 *
 * @function startDemoDateRefresh
 * @returns {void}
 */
export const startDemoDateRefresh = () => {
    if (process.env.REFRESH_DEMO_DATES !== 'true') return;

    const run = async () => {
        try {
            const moved = await refreshDemoEventDates();
            if (moved > 0) console.log(`[demo-dates] Moved ${moved} past event(s) forward.`);
        } catch (error) {
            console.error('[demo-dates] Refresh failed:', error.message);
        }
    };

    // Wait for the connection without depending on how connectDB() is written
    if (mongoose.connection.readyState === 1) {
        run();
    } else {
        mongoose.connection.once('connected', run);
    }

    // unref(): the timer never keeps the process alive during a graceful shutdown
    setInterval(run, REFRESH_INTERVAL_MS).unref();
};