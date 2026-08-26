/**
 * @file ScrollToTop.jsx
 * @description Utility listener component that automatically resets top viewport offset
 * upon active route or sub-path transitions across the global router boundary.
 * @module shared/components/UI/ScrollToTop
 * @author Nico Paez
 */

import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * ScrollToTop Component.
 *
 * Invisible helper component that listens to URL path mutations
 * and forces hardware layout scroll positions to top-left boundary (0,0).
 *
 * @component
 * @category Shared/UI
 * @returns {null} Renders no visual markup.
 */
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // Force manual scroll restoration to prevent browser popstate overrides
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
};

export default ScrollToTop;
