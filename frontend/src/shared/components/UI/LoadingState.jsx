/**
 * @file LoadingState.jsx
 * @description Reusable atomic loading component. Standardizes loading states within the Shared UI Layer.
 * @module shared/components/UI/LoadingState
 * @author Nico Paez
 */

/**
 * LoadingState Component (Presentational/Atom).
 *
 * A generic, lightweight UI component used to provide immediate visual feedback
 * while asynchronous data fetching or background processes are active.
 * It uses a subtle pulse animation (`animate-pulse`) to signify ongoing
 * activity without being visually overwhelming. The visible message is announced
 * to assistive technology through `role="status"`.
 *
 * @component
 * @category Components/Shared
 * @param {object} props - Component properties.
 * @param {string} [props.message] - The (already localized) status message shown while waiting.
 * @returns {JSX.Element} A centered container with an animated text message and appropriate ARIA roles.
 */
const LoadingState = ({ message = "Loading..." }) => (
  <div className="text-center py-10" role="status" aria-live="polite">
    <p className="text-lg text-secondary animate-pulse font-medium">
      {message}
    </p>
  </div>
);

export default LoadingState;
