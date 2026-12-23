/**
 * @file mapHelpers.js
 * @description Pure functions for geographical data transformation.
 * @module events/utils/mapHelpers
 * @author Nico Paez
 */

/**
 * Generates a Google Maps URL for external navigation, pointing at the exact coordinates.
 * The domain is fixed and the values are numeric, so the URL cannot be altered by event data.
 *
 * @function getExternalMapUrl
 * @param {number} lat - Latitude (-90 to 90).
 * @param {number} lng - Longitude (-180 to 180).
 * @returns {string|null} The map URL, or null when the coordinates are not valid.
 */
export const getExternalMapUrl = (lat, lng) => {
  const latitude = Number(lat);
  const longitude = Number(lng);

  const isValid =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;

  if (!isValid) return null;

  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
};