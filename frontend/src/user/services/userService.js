/**
 * @file userService.js
 * @description Data access layer for User-specific operations.
 * Handles synchronization of saved events and user preferences with the backend.
 * @module services/userService
 * @author Nico Paez
 */

import { request, ApiError } from "shared/services/httpClient";

/**
 * Validates that the API returned the saved events list.
 *
 * @param {object} data - Parsed response body.
 * @returns {Array<string>} The saved event ids.
 * @throws {ApiError} If the payload does not contain an array.
 */
const extractSavedEvents = (data) => {
    if (!Array.isArray(data.savedEvents)) {
        throw new ApiError("The server returned an unexpected response.", {
            status: 200,
            code: "invalid-response",
        });
    }
    return data.savedEvents;
};

/**
 * Retrieves the collection of saved event identifiers for a specific user.
 *
 * @async
 * @function fetchSavedEventsIds
 * @param {string} userId - The unique identifier of the user.
 * @param {string} token - JWT Bearer token for authentication.
 * @param {object} [options] - Request options.
 * @param {AbortSignal} [options.signal] - Signal used to cancel the request.
 * @throws {ApiError} If the request is unauthorized or the user is not found.
 * @returns {Promise<Array<string>>} An array of event IDs stored in the user's profile.
 */
export const fetchSavedEventsIds = async (userId, token, { signal } = {}) => {
    const data = await request(`/users/${encodeURIComponent(userId)}/saved`, {
        token,
        signal,
    });
    return extractSavedEvents(data);
};

/**
 * Updates the user's saved events collection (toggle logic on the backend).
 *
 * @async
 * @function updateSavedEvent
 * @param {string} userId - The unique identifier of the user.
 * @param {string} eventId - The identifier of the event to add or remove.
 * @param {string} token - JWT Bearer token for authentication.
 * @throws {ApiError} If the update fails due to server-side validation or connectivity.
 * @returns {Promise<Array<string>>} The updated array of saved event IDs.
 */
export const updateSavedEvent = async (userId, eventId, token) => {
    const data = await request(`/users/${encodeURIComponent(userId)}/saved`, {
        method: "PATCH",
        token,
        body: { eventId },
    });
    return extractSavedEvents(data);
};