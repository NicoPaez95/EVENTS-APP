import {
  createContext,
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
} from "react";

/**
 * @typedef {('error'|'success'|'info')} ToastType
 */

/**
 * @typedef {object} ToastState
 * @property {string} message - The textual content of the alert.
 * @property {ToastType} type - The visual theme/severity of the notification.
 */

/**
 * @typedef {object} NotificationContextValue
 * @property {function(string, ToastType=): void} showToast - Function to trigger a global UI notification.
 */

/**
 * Internal Notification Context.
 *
 * This context manages the display state of global UI toasts.
 * It is kept internal to encourage usage via the 'useNotification' hook.
 *
 * @type {React.Context<NotificationContextValue|null>}
 */
export const NotificationContext = createContext(null);

/**
 * Auto-dismissal delay for toasts, in milliseconds.
 * @constant {number}
 */
const TOAST_DURATION_MS = 4000;

/**
 * NotificationProvider Component.
 *
 * Acts as a centralized portal for global UI feedback.
 * It manages a single-toast queue with automatic dismissal logic and
 * provides a consistent visual style using Tailwind CSS.
 * The dismissal timer is tracked in a ref so a new toast resets it and
 * unmounting cancels it.
 *
 * @component
 * @category Context
 * @param {object} props - Component properties.
 * @param {import("react").ReactNode} props.children - The application tree to be wrapped.
 * @returns {JSX.Element} The NotificationProvider with the injected UI portal.
 */
export const NotificationProvider = ({ children }) => {
  /** @type {[ToastState|null, function]} */
  const [toast, setToast] = useState(null);

  /** Pending auto-dismissal timer id. */
  const timerRef = useRef(null);

  /**
   * Cancels the pending auto-dismissal timer, if any.
   */
  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  /**
   * Closes the current toast immediately and cancels its timer.
   */
  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  /**
   * Triggers a new toast notification.
   *
   * It updates the state to show the UI and (re)starts a timer to
   * automatically clear the message after 4 seconds.
   *
   * @param {string} message - The message to display.
   * @param {ToastType} [type] - The notification style (defaults to 'error').
   */
  const showToast = useCallback(
    (message, type = "error") => {
      clearTimer();
      setToast({ message, type });
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, TOAST_DURATION_MS);
    },
    [clearTimer]
  );

  // Cancel any pending timer when the provider unmounts
  useEffect(() => clearTimer, [clearTimer]);

  /**
   * Memoized Context Value:
   * Prevents unnecessary re-renders of the provider's children
   * by maintaining a stable function reference for showToast.
   */
  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <NotificationContext.Provider value={value}>
      {children}

      {/* Toast UI Portal - Strategically placed at the end of the provider */}
      {toast && (
        <div
          role="alert"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border animate-in fade-in slide-in-from-bottom-10 duration-500 ${
            toast.type === "error"
              ? "bg-red-50 border-red-100 text-red-800"
              : "bg-emerald-50 border-emerald-100 text-emerald-800"
          }`}
        >
          {/* Status Indicator Dot */}
          <div
            aria-hidden="true"
            className={`w-2.5 h-2.5 rounded-full animate-pulse ${
              toast.type === "error" ? "bg-red-500" : "bg-emerald-500"
            }`}
          />

          <p className="text-sm font-bold tracking-tight">{toast.message}</p>

          <button
            type="button"
            onClick={dismissToast}
            className="ml-4 p-1 rounded-md opacity-30 hover:opacity-100 hover:bg-black/5 transition-all"
            aria-label="Close notification"
          >
            ✕
          </button>
        </div>
      )}
    </NotificationContext.Provider>
  );
};
