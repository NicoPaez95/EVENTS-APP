/**
 * @file eventTransformers.js
 * @description Data transformation utilities for the Events domain.
 * Provides pure functions to filter, group, and localize event datasets for presentation layers.
 * @module events/utils/eventTransformers
 * @author Nico Paez
 */

const DEFAULT_TIME_ZONE = "America/Argentina/Cordoba";

/**
 * Converts a Date, ISO string, or timestamp into a calendar key ("YYYY-MM-DD")
 * using an explicit IANA timezone to avoid UTC vs. local day mismatches.
 *
 * @private
 * @function toDateKey
 * @param {Date|string|number|null|undefined} rawDate - Raw event date value.
 * @param {string} [timeZone=DEFAULT_TIME_ZONE] - Target IANA timezone identifier.
 * @returns {string|null} Normalized "YYYY-MM-DD" key, or null if invalid.
 */
const toDateKey = (rawDate, timeZone = DEFAULT_TIME_ZONE) => {
    if (!rawDate) return null;

    const parsed = rawDate instanceof Date ? rawDate : new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) return null;

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(parsed);

    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    return year && month && day ? `${year}-${month}-${day}` : null;
};

/**
 * Transforms a flat list of events into a date-indexed Hash Map.
 *
 * 1. Filtering: Isolates only the events present in `savedIds` (matching `id` or `_id`).
 * 2. Grouping: Aggregates events into a map keyed by "YYYY-MM-DD" in the target timezone.
 *
 * @function groupSavedEventsByDate
 * @category Utils/Events
 * @param {Object[]} events - Master catalog containing available events.
 * @param {Array<string|number>} savedIds - Collection of identifiers bookmarked by the user.
 * @param {string} [timeZone=DEFAULT_TIME_ZONE] - Timezone used to compute day keys.
 * @returns {Record<string, Object[]>} Map where keys are "YYYY-MM-DD" and values are event arrays.
 */
export const groupSavedEventsByDate = (
    events,
    savedIds,
    timeZone = DEFAULT_TIME_ZONE
) => {
    if (
        !Array.isArray(events) ||
        !Array.isArray(savedIds) ||
        savedIds.length === 0
    ) {
        return {};
    }

    const savedSet = new Set(savedIds.map((id) => String(id)));

    return events.reduce((acc, event) => {
        const eventId = event?.id ?? event?._id;
        if (!eventId || !savedSet.has(String(eventId))) return acc;

        const dateKey = toDateKey(event.date, timeZone);
        if (!dateKey) return acc;

        if (!acc[dateKey]) {
            acc[dateKey] = [];
        }

        acc[dateKey].push(event);
        return acc;
    }, {});
};

/**
 * Resolves a multilingual field according to the active language fallback chain.
 *
 * @private
 * @function resolveLocalizedField
 * @param {string|Record<string, string>} field - Raw string or locale dictionary.
 * @param {string} language - Target language locale code.
 * @returns {string} Localized string or empty fallback.
 */
const resolveLocalizedField = (field, language) => {
    if (!field) return "";

    if (typeof field === "string") {
        return field;
    }

    const lang = language?.slice(0, 2) || "en";

    return field[lang] ?? field.en ?? "";
};

/**
 * Converts a raw bilingual event entity into a single-language view model.
 *
 * @function localizeEvent
 * @param {Object} event - Raw event object containing multilingual dictionaries.
 * @param {string} language - Target language locale code.
 * @returns {Object} Flat-string localized event view model.
 */
export const localizeEvent = (event, language) => ({
    ...event,
    title: resolveLocalizedField(event.title, language),
    description: resolveLocalizedField(event.description, language),
    category: resolveLocalizedField(event.category, language),
    venue: {
        ...event.venue,
        name: resolveLocalizedField(event.venue?.name, language),
    },
});

/**
 * Maps a collection of raw events into localized display models.
 *
 * @function localizeEvents
 * @param {Object[]} [events=[]] - Collection of raw events.
 * @param {string} language - Target language locale code.
 * @returns {Object[]} Array of localized event view models.
 */
export const localizeEvents = (events = [], language) => {
    return events.map((event) => localizeEvent(event, language));
};