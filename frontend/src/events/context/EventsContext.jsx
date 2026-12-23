/**
 * @file EventsContext.jsx
 * @description Global state management provider for the Events domain.
 * Implements a Single Source of Truth architecture pattern, partitioning master catalogs
 * from active presentational matrices while handling data mutations and memoized filter streams.
 * @module events/context/EventsContext
 * @author Nico Paez
 */

import React, {
  createContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from "react";
import fetchEventsService from "../services/eventService";
import { filterEvents } from "../utils/filterEvents";
import {
  getTitleSuggestions,
  getCategorySuggestions,
  getLocationSuggestions,
} from "../utils/eventSuggestions";
import { useTranslation } from "react-i18next";
import { localizeEvents } from "../utils/eventTransformers";

/**
 * @typedef {object} EventVenueEntity
 * @property {string} name - Explicit architectural name of the venue location.
 * @property {string} city - Urban municipality geographical boundary.
 */

/**
 * @typedef {object} ContextEventSchema
 * @property {string|number} id - Unique operational domain identification token.
 * @property {string} title - Explicit display name of the experience.
 * @property {string} category - Classification taxonomy label.
 * @property {string} date - Temporal ISO operational schedule string.
 * @property {number} price - Unit cost per single ticket entry directly mapped from the database.
 * @property {string} [location] - General geographical text fallback location.
 * @property {EventVenueEntity} venue - Structured physical facility entity tracking data.
 * @property {boolean} [isRecommended] - Flag driving structural administrative recommendations.
 */

/**
 * @typedef {object} SuggestionEngineProviders
 * @property {function(string): string[]} getTitle - Resolves unique collection arrays matching active title sequences.
 * @property {function(string): string[]} getCategory - Resolves target classification arrays matching filter query structures.
 * @property {function(string): string[]} getLocation - Resolves geographic text segments matching physical location strings.
 */

/**
 * @typedef {object} EventsContextValue
 * @property {ContextEventSchema[]} events - Dynamic filtered sub-collection feeding active presentational grids.
 * @property {ContextEventSchema[]} allEvents - Persistent unmutated master repository cache serving as structural anchor.
 * @property {boolean} loading - True only while the catalog is being fetched from the server.
 * @property {string|null} error - Explicit network infrastructure anomaly message tracking.
 * @property {function(object, boolean=): void} handleSearch - Synchronous in-memory filter over the master catalog.
 * @property {function(string): void} handleCategorySelect - High-level quick filter bridge attaching visual UX scroll enhancements.
 * @property {function(): void} clearFilters - Flushes current view models to restore baseline operational arrays.
 * @property {SuggestionEngineProviders} suggestions - Decoupled lookup functions powering active autocomplete inputs.
 */

/**
 * Context object for global event state distribution layers.
 * @type {React.Context<EventsContextValue>}
 */
export const EventsContext = createContext();

/**
 * EventsProvider Component.
 *
 * Implements the centralized Single Source of Truth pattern for all events ecosystem components.
 * Prevents downstream re-renders across consumers by strictly controlling value compound identities.
 *
 * @component
 * @param {object} props - Structural component property parameters.
 * @param {React.ReactNode} props.children - Subtree components granted global context parsing capabilities.
 * @returns {JSX.Element} The decorated Context Provider encapsulation wrapper.
 */
export const EventsProvider = ({ children }) => {
  /* --- State Management Units --- */
  const [allEvents, setAllEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { i18n } = useTranslation();

  /**
   * Effect: Initial Data Bootstrap.
   * Pulls data from the server once and ignores the result if the provider unmounted meanwhile.
   */
  useEffect(() => {
    const controller = new AbortController();

    const loadInitialData = async () => {
      setLoading(true);
      setError(null);
      try {
        const eventsData = await fetchEventsService({
          signal: controller.signal,
        });
        setAllEvents(eventsData);
        setFilteredEvents(eventsData);
      } catch (err) {
        // A cancelled request (unmount or StrictMode re-run) is not an error
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to sync events from the server.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadInitialData();

    return () => controller.abort();
  }, []);

  /**
   * Filters the master catalog in memory. The operation is synchronous,
   * so no loading state is toggled.
   *
   * @function handleSearch
   */
  const handleSearch = useCallback(
    (filters, isStrict = false) => {
      setFilteredEvents(filterEvents(allEvents, filters, isStrict));
    },
    [allEvents]
  );

  /**
   * Flushes operational view filters to synchronize active listings with cached records.
   *
   * @function clearFilters
   */
  const clearFilters = useCallback(() => {
    setFilteredEvents(allEvents);
  }, [allEvents]);

  /**
   * Quick-filters current listing collections using explicit category taxonomies.
   * Controls window alignment to reposition the display smoothly over layout content.
   *
   * @function handleCategorySelect
   */
  const handleCategorySelect = useCallback(
    (categoryName) => {
      const filterValue = categoryName === "All" ? "" : categoryName;
      handleSearch({ category: filterValue }, false);

      /* UX Enhancement: Smooth navigation back onto results catalog grids */
      window.scrollTo({ top: 800, behavior: "smooth" });
    },
    [handleSearch]
  );

  /**
   * Memoizes the complete master event collection localized into the currently active language.
   */
  const localizedAllEvents = useMemo(
    () => localizeEvents(allEvents, i18n.language),
    [allEvents, i18n.language]
  );

  /**
   * Memoizes the active presentational query matrices mapped into the target language.
   */
  const localizedFilteredEvents = useMemo(
    () => localizeEvents(filteredEvents, i18n.language),
    [filteredEvents, i18n.language]
  );

  /**
   * Memoized execution engines feeding autocomplete suggestion systems.
   */
  const suggestionProviders = useMemo(
    () => ({
      getTitle: (query) => getTitleSuggestions(localizedAllEvents, query),
      getCategory: (query) => getCategorySuggestions(localizedAllEvents, query),
      getLocation: (query) => getLocationSuggestions(localizedAllEvents, query),
    }),
    [localizedAllEvents]
  );

  /**
   * Compound Value Memoization Layer.
   * Guards against downstream structural reference invalidation loops across decoupled consumers.
   */
  const value = useMemo(
    () => ({
      events: localizedFilteredEvents,
      allEvents: localizedAllEvents,
      loading,
      error,
      handleSearch,
      handleCategorySelect,
      clearFilters,
      suggestions: suggestionProviders,
    }),
    [
      localizedFilteredEvents,
      localizedAllEvents,
      loading,
      error,
      handleSearch,
      handleCategorySelect,
      clearFilters,
      suggestionProviders,
    ]
  );

  return (
    <EventsContext.Provider value={value}>{children}</EventsContext.Provider>
  );
};

export default EventsProvider;
