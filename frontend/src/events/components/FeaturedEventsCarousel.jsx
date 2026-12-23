/**
 * @file FeaturedEventsCarousel.jsx
 * @description Presentational component for displaying featured events using an interactive sliding carousel.
 * @module src/events/components/FeaturedEventsCarousel
 * @author Nico Paez
 */
import React from "react";
import PropTypes from "prop-types";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { Link } from "react-router-dom";
import { getSafeImageUrl, applyImageFallback } from "shared/utils/urlHelpers";
import "swiper/css";
import "swiper/css/pagination";

/**
 * @typedef {object} FeaturedEvent
 * @property {string|number} id - Unique identifier for the event.
 * @property {string|object} title - The display name of the event.
 * @property {string} image - The URL of the promotional cover image.
 * @property {string|object} category - The event classification (e.g., Music, Tech).
 */

/**
 * FeaturedEventsCarousel Component (Presentational).
 *
 * This component provides a high-impact visual slider for top-tier events.
 * It strictly handles Swiper.js configuration and UI layout transitions,
 * remaining decoupled from the global state logic.
 *
 * Features:
 * - Responsive image scaling on hover.
 * - Dynamic loop enabling based on item count.
 * - Image URLs validated (http/https or relative) with a local fallback.
 * - Link name comes from its visible, already localized text.
 *
 * @component
 * @category Components
 * @param {object} props - Component properties.
 * @param {FeaturedEvent[]} props.featuredEvents - An array of event objects to be rendered in the carousel.
 * @param {string} props.clickToSeeDetails - Localized action text overlay helper for user interaction cues.
 * @returns {React.JSX.Element} A full-width interactive slider with auto-playing capabilities.
 */
const FeaturedEventsCarousel = ({ featuredEvents = [], clickToSeeDetails }) => {
  return (
    <div className="w-full">
      <Swiper
        modules={[Autoplay, Pagination]}
        spaceBetween={20}
        slidesPerView={1}
        autoplay={{ delay: 3500, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        loop={featuredEvents.length > 1}
        className="rounded-2xl shadow-lg overflow-hidden"
      >
        {featuredEvents.map((event) => (
          <SwiperSlide key={event.id}>
            {/* The Link wrapper ensures the entire slide area is navigable,
              improving UX on mobile and touch devices.
            */}
            <Link
              to={`/events/${event.id}`}
              className="relative block group h-64 md:h-80 w-full"
            >
              <img
                src={getSafeImageUrl(event.image)}
                alt=""
                onError={applyImageFallback}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />

              {/* UI Overlay: Visual hierarchy for event metadata */}
              <div className="absolute inset-0 bg-gradient-to-t from-accent-dark/80 via-transparent to-transparent flex flex-col justify-end p-6">
                <span className="text-xs font-bold text-accent-light uppercase tracking-widest mb-2">
                  {event.category}
                </span>
                <h3 className="text-inverse text-2xl md:text-3xl font-bold font-display">
                  {event.title}
                </h3>
                <p className="text-inverse/80 text-sm mt-1">
                  {clickToSeeDetails}
                </p>
              </div>
            </Link>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

FeaturedEventsCarousel.propTypes = {
  featuredEvents: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      title: PropTypes.string.isRequired,
      image: PropTypes.string.isRequired,
      category: PropTypes.string.isRequired,
    })
  ),
  clickToSeeDetails: PropTypes.string.isRequired,
};

export default FeaturedEventsCarousel;
