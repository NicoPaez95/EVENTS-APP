/**
 * @file WeatherWidget.jsx
 * @description Presentational UI component that displays aggregated weather statistics in a compact grid card.
 * Designed to adapt visually within sidebars or dynamic contextual event detail panels.
 * @module features/events/components/WeatherWidget
 * @author Nico Paez
 */

import PropTypes from "prop-types";

/**
 * Valid OpenWeatherMap icon codes: condition group (01-04, 09-11, 13, 50)
 * followed by a day (d) or night (n) flag.
 * @constant {RegExp}
 */
const ICON_CODE_PATTERN = /^(01|02|03|04|09|10|11|13|50)[dn]$/;

/**
 * WeatherWidget Component.
 *
 * Presentational shell painting telemetry data metrics. Relies exclusively on static incoming properties
 * containing fully-formed primitives and pre-translated descriptive strings.
 * The icon is decorative (the condition is already rendered as text) and is only
 * requested when its code matches the OpenWeatherMap format.
 *
 * @component
 * @category Components/Events
 * @param {Object} props - Component properties.
 * @param {number} props.temp - Current resolved temperature in Celsius metrics.
 * @param {string} props.condition - Already localized main weather condition status string.
 * @param {string} props.city - Name string of the targeted physical city location.
 * @param {string} [props.icon] - OpenWeatherMap alpha-numeric asset code (e.g. "10d"). Ignored if invalid.
 * @returns {JSX.Element} A stationary styled article viewport hosting layout weather assets.
 */
const WeatherWidget = ({ temp, city, icon, condition }) => {
  /**
   * Builds the remote asset URL only for well-formed icon codes,
   * preventing broken images and arbitrary strings in the request path.
   */
  const hasValidIcon = typeof icon === "string" && ICON_CODE_PATTERN.test(icon);
  const iconUrl = hasValidIcon
    ? `https://openweathermap.org/img/wn/${icon}@2x.png`
    : null;

  return (
    <article className="bg-gradient-to-br from-accent-dark to-accent p-5 rounded-2xl shadow-lg text-inverse animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-xs font-medium opacity-80 uppercase tracking-wider">
            {city}
          </p>
          <h3 className="text-4xl font-bold mt-1">{temp}°C</h3>
          <p className="text-sm font-medium capitalize mt-1">{condition}</p>
        </div>

        {iconUrl && (
          <div className="bg-inverse/20 rounded-full p-2">
            <img src={iconUrl} alt="" className="w-16 h-16 object-contain" />
          </div>
        )}
      </div>
    </article>
  );
};

WeatherWidget.propTypes = {
  temp: PropTypes.number.isRequired,
  condition: PropTypes.string.isRequired,
  city: PropTypes.string.isRequired,
  icon: PropTypes.string,
};

export default WeatherWidget;
