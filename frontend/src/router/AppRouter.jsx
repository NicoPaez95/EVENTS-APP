/**
 * @file AppRouter.jsx
 * @description Centralized routing architecture mapping browser paths to domain views.
 * Controls layout configuration wrapping and embeds top-level navigation dependent overlays.
 * Pages are code-split with React.lazy and resolved under a single Suspense boundary.
 * @module router/AppRouter
 * @author Nico Paez
 */

import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ProtectedRoute from "../shared/components/guards/ProtectedRoute";
import MainLayout from "../shared/components/Layout/MainLayout";
import AuthModalContainer from "../shared/components/UI/AuthModalContainer";
import FloatingCartWidget from "../shared/components/UI/FloatingCartWidget";
import ScrollToTop from "../shared/components/UI/ScrollToTop";
import LoadingState from "../shared/components/UI/LoadingState";

// Route-level code splitting: each page becomes its own chunk, loaded on first visit
const Home = lazy(() => import("../pages/events/HomePage"));
const EventDetailPage = lazy(() => import("../pages/events/EventDetailPage"));
const UpcomingEventsPage = lazy(
  () => import("../pages/events/UpcomingEventsPage")
);
const SavedEventsPage = lazy(() => import("../pages/user/SavedEventsPage"));
const CartPage = lazy(() => import("../pages/cart/CartPage"));
const Auth = lazy(() => import("../pages/user/AuthPage"));
const Profile = lazy(() => import("../pages/user/ProfilePage"));

/**
 * AppRouter Component (Root Navigation Orchestrator).
 *
 * Maps active path entities to declarative visual components while anchoring layout hierarchies.
 * Takes no props, so it declares no PropTypes.
 *
 * Architectural Strategy:
 * - Nested Routing: Wraps standard paths within `MainLayout` to provide a unified shell structure.
 * - Guarded Boundaries: Encapsulates user scopes under `ProtectedRoute` HOC parameters.
 * - Global Portal Injection: Places `AuthModalContainer` directly under BrowserRouter to inherit
 * navigation context metrics safely without throwing runtime instantiation exceptions.
 * - Lazy Loading: Pages are loaded on demand; `Suspense` shows a localized loading state meanwhile.
 *
 * @component
 * @category Router
 * @returns {JSX.Element} The configuration tree wrapper initialized with browser connection contexts.
 */
const AppRouter = () => {
  const { t } = useTranslation("shared");

  return (
    <BrowserRouter>
      {/* Global layout view reset trigger on location mutation */}
      <ScrollToTop />

      {/* Centralized UI portal container for unauthenticated guest interception alerts */}
      <AuthModalContainer />

      {/* Ambient notification layer tracking global transaction entities in real-time */}
      <FloatingCartWidget />

      <Suspense
        fallback={<LoadingState message={t("loading", "Loading...")} />}
      >
        <Routes>
          {/* --- Primary UI Shell Layer (Standard View with Sidebar) --- */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/events/upcoming" element={<UpcomingEventsPage />} />
            <Route path="/cart" element={<CartPage />} />

            {/* Protected User Domain */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/user/saved-events"
              element={
                <ProtectedRoute>
                  <SavedEventsPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* --- Focused Content Layer (Full-width View, No Sidebar) --- */}
          <Route
            path="/events/:id"
            element={
              <MainLayout showSidebar={false}>
                <EventDetailPage />
              </MainLayout>
            }
          />

          {/* --- Independent Layer (Minimalist View, No Layout) --- */}
          <Route path="/login" element={<Auth />} />
          <Route path="/register" element={<Auth />} />

          {/* --- Global Fallback Layer --- */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default AppRouter;
