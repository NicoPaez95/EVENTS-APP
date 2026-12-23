/**
 * @file EventThumbnail.jsx
 * @description Atomic UI component that renders a consistent, scalable event preview image.
 * Supports a "fluid" mode for dynamic grid adaptation without fixed dimensions.
 * Image URLs are validated and a local placeholder replaces missing or broken images.
 * @module shared/components/UI/EventThumbnail
 * @author Nico Paez
 */

import React from "react";
import PropTypes from "prop-types";
import { getSafeImageUrl, applyImageFallback } from "shared/utils/urlHelpers";

/**
 * Structural size modifiers configuration map.
 * @type {Object<string, string>}
 */
const SIZE_CLASSES = {
  xs: "w-12 h-9",
  sm: "w-16 h-12",
  md: "w-24 h-16",
  lg: "w-32 h-24",
  fluid: "w-full",
};

/**
 * @typedef {object} EventThumbnailProps
 * @property {string} [src] - Remote or relative image path.
 * @property {string} alt - Plain text value describing the visual asset to assistive tech.
 * @property {"xs" | "sm" | "md" | "lg" | "fluid"} [size] - Scale identifier mapping to layout bounding boxes (defaults to "md").
 * @property {string} [className] - Optional layout helper overrides.
 */

/**
 * EventThumbnail Component.
 *
 * An atomic presentation element that isolates image formatting boundaries, maintaining uniform
 * aspect ratios and image containment techniques across media listings.
 *
 * @component
 * @category Shared/UI
 * @param {EventThumbnailProps} props - Component property payloads.
 * @returns {React.JSX.Element} The isolated bounding box element holding the rendered visual asset.
 */
const EventThumbnail = ({ src = "", alt, size = "md", className = "" }) => {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const safeSrc = getSafeImageUrl(src);

  return (
    <div
      className={`relative ${sizeClass} rounded-lg overflow-hidden bg-secondary-light flex-shrink-0 border border-secondary-border/50 ${className}`}
    >
      {/* key: remounts the <img> when the source changes so the one-time fallback flag resets */}
      <img
        key={safeSrc}
        src={safeSrc}
        alt={alt}
        loading="lazy"
        onError={applyImageFallback}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
};

EventThumbnail.propTypes = {
  src: PropTypes.string,
  alt: PropTypes.string.isRequired,
  size: PropTypes.oneOf(["xs", "sm", "md", "lg", "fluid"]),
  className: PropTypes.string,
};

export default EventThumbnail;
