/**
 * @file eventService.js
 * @description Data access layer for the Events domain.
 * Provides methods to interact with the events-related endpoints of the backend API.
 * @module services/eventService
 * @author Nico Paez
 */

import { request, ApiError } from "shared/services/httpClient";
import { isSafeUrl } from "shared/utils/urlHelpers";

/**
 * Sanitization & Normalization Layer:
 * maps database fields into strict frontend domain attributes.
 * - `price` is always a clean number.
 * - Image URLs with unsafe schemes are replaced by an empty value so UI fallbacks apply.
 *
 * @param {object} event - Raw event returned by the API.
 * @returns {object} Normalized event.
 */
const normalizeEvent = (event) => ({
  ...event,
  price: Number(event.price) || 0,
  image: isSafeUrl(event.image) ? event.image : "",
  ...(Array.isArray(event.images)
    ? { images: event.images.filter(isSafeUrl) }
    : {}),
});

/**
 * Retrieves the complete collection of events from the remote server.
 *
 * @async
 * @function fetchEventsService
 * @param {object} [options] - Request options.
 * @param {AbortSignal} [options.signal] - Signal used to cancel the request.
 * @throws {ApiError} If the server fails, is unreachable or returns an unexpected payload.
 * @returns {Promise<object[]>} A promise that resolves to an array of normalized event objects.
 */
const fetchEventsService = async ({ signal } = {}) => {
  const data = await request("/events", { signal });

  if (!Array.isArray(data.events)) {
    throw new ApiError("The server returned an unexpected response.", {
      status: 200,
      code: "invalid-response",
    });
  }

  return data.events
    .filter((event) => event && typeof event === "object")
    .map(normalizeEvent);
};

export default fetchEventsService;