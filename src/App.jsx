// src/App.jsx
import React, { useState, useEffect, createContext, useContext } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { LocationProvider } from "./hooks/useLocation";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Bookmark, Plane, User } from "lucide-react";
import { useScrollDirection } from "./hooks/useScrollDirection";

// --- Theme Context ---
export const ThemeContext = createContext({ theme: "light", toggleTheme: () => {} });

// --- Animation Variants ---
const pageVariants = {
  initial: { opacity: 0 },
  in: { opacity: 1 },
  out: { opacity: 0 },
};
const pageTransition = { type: "tween", ease: "linear", duration: 0.15 };

// --- AppLayout Component ---
function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const scrollDirection = useScrollDirection(80);
  const hideNav = scrollDirection === "down";
  const [activePath, setActivePath] = useState(location.pathname);
  const { theme } = useContext(ThemeContext);

  useEffect(() => {
    setActivePath(location.pathname);
  }, [location.pathname]);

  const currentPath = location.pathname;
  const showNavPaths = ["/", "/favorites", "/trips", "/profile"];
  const shouldShowNav = showNavPaths.includes(currentPath);

  const handleNavClick = (path) => {
    if (path !== activePath) {
      setActivePath(path);
      navigate(path);
    }
  };

  const navItems = [
    { icon: Compass, label: "Discover", path: "/" },
    { icon: Bookmark, label: "Saved", path: "/favorites" },
    { icon: Plane, label: "Trips", path: "/trips" },
    { icon: User, label: "Profile", path: "/profile" },
  ];

  return (
    <>
      {/* --- Page Transition --- */}
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial="initial"
          animate="in"
          exit="out"
          variants={pageVariants}
          transition={pageTransition}
          className="min-h-screen transition-colors duration-300"
        >
          <Outlet />
        </motion.div>
      </AnimatePresence>

      {/* --- Floating Bottom Nav --- */}
      {shouldShowNav && (
        <motion.nav
          key="bottom-nav"
          initial={{ y: 100 }}
          animate={{ y: hideNav ? 100 : 16 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-lg shadow-xl border border-gray-100 rounded-full flex justify-between w-[90%] max-w-sm px-4 py-3 z-40 dark:bg-gray-900/80 dark:border-gray-700"
        >
          {navItems.map(({ icon: Icon, label, path }) => {
            const isActive = currentPath === path;
            return (
              <button
                key={label}
                onClick={() => handleNavClick(path)}
                className={`flex flex-col items-center justify-center w-16 h-12 rounded-full transition-all ${
                  isActive
                    ? "text-blue-600 dark:text-blue-500"
                    : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                }`}
                aria-label={label}
              >
                <div
                  className={`p-2 rounded-full ${
                    isActive ? "bg-blue-100 dark:bg-blue-900/50" : "bg-transparent"
                  }`}
                >
                  {label === "Profile" && user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt="Profile"
                      className={`w-[22px] h-[22px] rounded-full object-cover transition-all ${
                        isActive
                          ? "ring-1 ring-blue-500 ring-offset-1 ring-offset-blue-100 dark:ring-offset-blue-900/50"
                          : ""
                      }`}
                    />
                  ) : (
                    <Icon size={22} strokeWidth={isActive ? 2 : 1.8} />
                  )}
                </div>
                <span className="text-[10px] font-medium mt-1">{label}</span>
              </button>
            );
          })}
        </motion.nav>
      )}
    </>
  );
}

// --- Main App Component (Manages Theme) ---
export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  useEffect(() => {
    const root = document.documentElement;
    const metaTheme = document.querySelector('meta[name="theme-color"]');

    // ✅ Properly toggle .dark class instead of removing both
    if (theme === "dark") {
      root.classList.add("dark");
      metaTheme?.setAttribute("content", "#111827");
    } else {
      root.classList.remove("dark");
      metaTheme?.setAttribute("content", "#ffffff");
    }

    localStorage.setItem("theme", theme);
    console.log("✅ Applied theme:", theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <AuthProvider>
        <LocationProvider>
          <AppLayout />
        </LocationProvider>
      </AuthProvider>
    </ThemeContext.Provider>
  );
}
