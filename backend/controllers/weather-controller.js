/**
 * @file weather-controller.js
 * @description Proxy controller to fetch weather data from external APIs.
 * Protects API keys server-side, normalizes payloads, and applies short-lived
 * in-memory caching with in-flight deduplication.
 * @module controllers/weather-controller
 * @author Nico Paez
 */

import HttpError from '../models/http-error.js';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_CACHE_ENTRIES = 500;
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

/** @type {Map<string, { expiresAt: number, payload: { temp: number, condition: string, city: string, icon: string } }>} */
const weatherCache = new Map();

/** @type {Map<string, Promise<{ temp: number, condition: string, city: string, icon: string }>>} */
const inFlightRequests = new Map();

/**
 * Stores a normalized weather payload in the bounded in-memory cache.
 *
 * @function setCachedWeather
 * @param {string} key - Normalized city cache key.
 * @param {{ temp: number, condition: string, city: string, icon: string }} payload - Normalized response data.
 */
const setCachedWeather = (key, payload) => {
    const now = Date.now();
    for (const [entryKey, entry] of weatherCache.entries()) {
        if (entry.expiresAt <= now) {
            weatherCache.delete(entryKey);
        }
    }

    if (weatherCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = weatherCache.keys().next().value;
        if (oldestKey) {
            weatherCache.delete(oldestKey);
        }
    }

    weatherCache.set(key, {
        expiresAt: now + CACHE_TTL_MS,
        payload
    });
};

/**
 * Retrieves weather metrics for a specified city using a short-lived cache.
 *
 * @async
 * @function getWeatherByCity
 * @param {import('express').Request} req - Express request object, containing 'city' in params.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next function for error handling.
 * @returns {Promise<void>} Sends a JSON response with normalized weather data.
 */
export const getWeatherByCity = async (req, res, next) => {
    const rawCity = typeof req.params.city === 'string' && req.params.city.trim()
        ? req.params.city.trim()
        : 'Cordoba,AR';
    const cacheKey = rawCity.toLowerCase();
    const API_KEY = process.env.WEATHER_API_KEY;

    // Security check: Ensure the API key is present in environment variables
    if (!API_KEY) {
        const error = new HttpError(
            'Weather service configuration error: Missing API Key.',
            500
        );
        return next(error);
    }

    const cached = weatherCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
        res.set('X-Cache', 'HIT');
        return res.status(200).json(cached.payload);
    }

    try {
        let pending = inFlightRequests.get(cacheKey);

        if (!pending) {
            pending = (async () => {
                const url = `${BASE_URL}?q=${encodeURIComponent(rawCity)}&units=metric&appid=${encodeURIComponent(API_KEY)}`;
                const response = await fetch(url);

                // Validate external API response status
                if (!response.ok) {
                    const error = new HttpError(
                        `External weather service responded with status: ${response.status}`,
                        response.status
                    );
                    error.isUpstreamError = true;
                    throw error;
                }

                const data = await response.json();

                /**
                 * Data Normalization:
                 * Only essential fields are dispatched to the client to reduce payload size
                 * and decouple the frontend from the external API's schema.
                 */
                const payload = {
                    temp: Math.round(data.main.temp),
                    condition: data.weather[0].main,
                    city: data.name,
                    icon: data.weather[0].icon
                };

                setCachedWeather(cacheKey, payload);
                return payload;
            })();

            inFlightRequests.set(cacheKey, pending);
        }

        const payload = await pending;
        res.set('X-Cache', 'MISS');
        return res.status(200).json(payload);
    } catch (err) {
        if (err?.isUpstreamError && err?.code) {
            return next(new HttpError(err.message, err.code));
        }

        // Catch-all for network failures or parsing errors
        const error = new HttpError(
            'Fetching weather data failed due to a network or server error.',
            500
        );
        return next(error);
    } finally {
        inFlightRequests.delete(cacheKey);
    }
};