/**
 * @file UserContext.jsx
 * @description Global state provider for user preferences and persistent data.
 * Implements a local-first synchronization strategy for saved events.
 * @module context/UserContext
 * @author Nico Paez
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useAuth } from "./AuthContext";
import { fetchSavedEventsIds, updateSavedEvent } from "../services/userService";

/**
 * @typedef {object} UserContextValue
 * @property {string[]} savedIds - Array of saved event IDs.
 * @property {(id: string|number) => Promise<void>} toggleSavedEvent - Async toggle handler.
 * @property {(id: string|number) => boolean} isSaved - Status checker.
 */

/**
 * localStorage key holding the local copy of the saved event ids.
 * @constant {string}
 */
const SAVED_EVENTS_KEY = "user_saved_events";

const UserContext = createContext(null);

/**
 * Persists the saved ids locally. Storage failures (quota, privacy mode) are logged, not thrown.
 *
 * @param {string[]} ids - Normalized saved event ids.
 * @returns {void}
 */
const persistSavedIds = (ids) => {
  try {
    localStorage.setItem(SAVED_EVENTS_KEY, JSON.stringify(ids));
  } catch (error) {
    console.error("[UserContext] Persist Error:", error);
  }
};

/**
 * Removes the local copy of the saved ids.
 *
 * @returns {void}
 */
const clearPersistedSavedIds = () => {
  try {
    localStorage.removeItem(SAVED_EVENTS_KEY);
  } catch (error) {
    console.error("[UserContext] Clear Error:", error);
  }
};

/**
 * UserProvider Component.
 *
 * Keeps the saved events of the authenticated user in sync with the API,
 * using a local copy for instant hydration. Pending requests are discarded
 * when the session changes or the provider unmounts.
 *
 * @component
 * @param {object} props - Component properties.
 * @param {import("react").ReactNode} props.children - Subtree granted access to the user context.
 * @returns {JSX.Element} The context provider.
 */
export const UserProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id;
  const token = user?.token;

  const [savedIds, setSavedIds] = useState(() => {
    try {
      const stored = localStorage.getItem(SAVED_EVENTS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error("[UserContext] Hydration Error:", error);
      return [];
    }
  });

  /** Latest authenticated user id, used to discard responses that arrive after a session change. */
  const userIdRef = useRef(userId);
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  // Synchronize local state with remote API
  useEffect(() => {
    if (!isAuthenticated) {
      setSavedIds([]);
      clearPersistedSavedIds();
      return undefined;
    }

    if (!userId || !token) return undefined;

    const controller = new AbortController();

    const synchronizeData = async () => {
      try {
        const ids = await fetchSavedEventsIds(userId, token, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        const normalizedIds = ids.map((id) => id.toString());
        setSavedIds(normalizedIds);
        persistSavedIds(normalizedIds);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("[UserContext] Sync Error:", err.message);
        }
      }
    };

    synchronizeData();

    return () => controller.abort();
  }, [isAuthenticated, userId, token]);

  const handleToggleEvent = useCallback(
    async (eventId) => {
      if (!isAuthenticated) return;
      try {
        const updatedIds = await updateSavedEvent(userId, eventId, token);

        // The session changed while the request was in flight: drop the stale response
        if (userIdRef.current !== userId) return;

        const normalizedIds = updatedIds.map((id) => id.toString());
        setSavedIds(normalizedIds);
        persistSavedIds(normalizedIds);
      } catch (err) {
        console.error("[UserContext] Toggle Error:", err);
        throw err;
      }
    },
    [isAuthenticated, userId, token]
  );

  const isSaved = useCallback(
    (id) => (id ? savedIds.includes(id.toString()) : false),
    [savedIds]
  );

  const value = useMemo(
    () => ({
      savedIds,
      toggleSavedEvent: handleToggleEvent,
      isSaved,
    }),
    [savedIds, handleToggleEvent, isSaved]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

/**
 * Hook to access the user preferences context.
 *
 * @returns {UserContextValue} Saved ids and the toggle / status helpers.
 * @throws {Error} If used outside of a UserProvider.
 */
export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within a UserProvider");
  return context;
};
