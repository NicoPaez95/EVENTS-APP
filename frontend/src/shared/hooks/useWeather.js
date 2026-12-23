/**
 * @file useWeather.js
 * @description Custom Hook to manage weather data fetching from the application's backend.
 * Implements the Proxy Pattern logic by consuming the internal weather endpoint
 * instead of direct external API calls.
 * @module hooks/useWeather
 * @author Nico Paez
 */

import { useState, useEffect } from "react";
import { request } from "../services/httpClient";

/**
 * Custom Hook: useWeather.
 * Orchestrates the lifecycle of weather data requests, managing loading,
 * success, and error states. The in-flight request is cancelled on unmount
 * or when the location changes.
 *
 * @hook
 * @category Hooks/Shared
 * @param {string} [location] - The city and country code to fetch data for (defaults to 'Cordoba,AR').
 * @returns {object} An object containing:
 * - {object|null} weather: Normalized weather data (temp, condition, city, icon).
 * - {boolean} loading: Operational status of the asynchronous request.
 * - {string|null} error: Error message if the request fails.
 */
export const useWeather = (location = "Cordoba,AR") => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    /**
     * Fetches the weather through the shared client. The location is encoded so
     * characters like "/", "?", "#" or spaces cannot alter the request path.
     */
    const fetchWeather = async () => {
      try {
        const data = await request(
          `/weather/${encodeURIComponent(location)}`,
          { signal: controller.signal }
        );
        setWeather(data);
        setError(null);
      } catch (err) {
        // An aborted request means unmount or location change: not an error.
        if (err.name === "AbortError") return;
        setError(err.message || "Weather data unavailable");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchWeather();

    return () => controller.abort();
  }, [location]);

  return { weather, loading, error };
};