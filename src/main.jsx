// src/main.jsx

// --- Apply saved theme before React mounts (prevents flicker) ---
const savedTheme = localStorage.getItem("theme") || "light";
if (savedTheme === "dark") {
  document.documentElement.classList.add("dark");
} else {
  document.documentElement.classList.remove("dark");
}

import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";

// Lazy imports
const LazyApp = lazy(() => import("./App.jsx"));
const HomePage = lazy(() => import("./pages/HomePage.jsx"));
const SpotDetailsPage = lazy(() => import("./pages/SpotDetailsPage.jsx"));
const AmbassadorProfilePage = lazy(() => import("./pages/AmbassadorProfilePage.jsx"));
const SearchPage = lazy(() => import("./pages/SearchPage.jsx"));
const LoginPage = lazy(() => import("./pages/LoginPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));
const FavoritesPage = lazy(() => import("./pages/FavoritesPage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));
const SpotReviewsPage = lazy(() => import("./pages/SpotReviewsPage.jsx"));
const CategoryPage = lazy(() => import("./pages/CategoryPage.jsx"));

import ProtectedRoute from "./components/ProtectedRoute.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <LazyApp />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/spot/:spotId", element: <SpotDetailsPage /> },
      { path: "/spot/:spotId/reviews", element: <SpotReviewsPage /> },
      { path: "/ambassador/:ambassadorId", element: <AmbassadorProfilePage /> },
      { path: "/category/:categoryId", element: <CategoryPage /> },
      { path: "/search", element: <SearchPage /> },
      { path: "/login", element: <LoginPage /> },
      {
        path: "/profile",
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/favorites",
        element: (
          <ProtectedRoute>
            <FavoritesPage />
          </ProtectedRoute>
        ),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <RouterProvider router={router} />
    </Suspense>
  </React.StrictMode>
);
