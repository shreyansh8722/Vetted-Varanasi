import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  lazy,
  Suspense,
  useMemo,
  useContext,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  MapPin,
  X,
  Star,
  Moon,
  Sun,
  Coffee,
  Utensils,
  Landmark,
  ListFilter,
  PlayCircle,
  PauseCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { collection, getDocs, query } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../hooks/useAuth";
import { CategoryRow } from "../components/CategoryRow";
import { SkeletonCard } from "../components/SkeletonCard";
import { ThemeContext } from "../App";

// --- Category Data (for the pills) ---
const categoryPillsData = [
    { id: "all", name: "All", icon: <ListFilter size={18} /> },
    { id: "food", name: "Food", icon: <Utensils size={18} /> },
    { id: "heritage", name: "Heritage", icon: <Landmark size={18} /> },
    { id: "cafe", name: "Cafes", icon: <Coffee size={18} /> }, // Make sure 'cafe' is a real category ID in your DB
];

// Lazy-loaded components
const LoginPromptModal = lazy(() => import("../components/LoginPromptModal"));
const CitySelectorModal = lazy(() => import("../components/home/CitySheet").then(module => ({ default: module.CitySheet })));
const FilterSheet = lazy(() => import("../components/home/FilterModal").then(module => ({ default: module.FilterModal })));

/* ---------------------- Main Component ---------------------- */
export default function HomePageRedesign() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useContext(ThemeContext);

  // State
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(() => sessionStorage.getItem("selectedCity") || "Varanasi");
  const [loadingCities, setLoadingCities] = useState(true);
  const [toast, setToast] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);
  const [citySelectorOpen, setCitySelectorOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeCategoryPill, setActiveCategoryPill] = useState("All");

  // Hero State
  const [heroSrc, setHeroSrc] = useState("");
  const [heroSrcWebM, setHeroSrcWebM] = useState("");
  const [heroPoster, setHeroPoster] = useState("");
  const [heroIsVideo, setHeroIsVideo] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const heroRef = useRef(null);
  const [showVideoPlayButton, setShowVideoPlayButton] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);

  // Utility functions (Unchanged)
  const showToast = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(""), 2000); }, []);
  const showLoginPrompt = useCallback(() => setShowPrompt(true), []);
  const firstName = useMemo(() => (user?.displayName?.split(" ")[0] || "Guest").replace(/[^A-Za-z]/g, "") || "Guest", [user]);

  // Data Fetching (Unchanged)
  const fetchInitialMeta = useCallback(async () => {
    setLoadingCities(true);
    try {
      const [citySnap, catSnap] = await Promise.all([
        getDocs(collection(db, "cities")),
        getDocs(collection(db, "categories")),
      ]);
      const cs = citySnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const cats = catSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const findByKey = (arr, key) => arr.find((c) => (c.id && c.id.toLowerCase().includes(key)) || (c.name && c.name.toLowerCase().includes(key)));
      const preferred = [findByKey(cats, "food"), findByKey(cats, "heritage"), findByKey(cats, "artifact")].filter(Boolean);
      const remaining = cats.filter((c) => !preferred.some((p) => p.id === c.id));
      const orderedCats = preferred.concat(remaining);

      setCities(cs);
      setCategories(orderedCats.length ? orderedCats : cats); // These are used to render the CategoryRows

      setSelectedCity((current) => {
        const storedCity = sessionStorage.getItem("selectedCity");
        const isValidStoredCity = cs.some((city) => city.name === storedCity);
        if (isValidStoredCity) return storedCity;
        const varanasi = cs.find(c => c.name === "Varanasi");
        const defaultCityName = varanasi ? varanasi.name : (cs[0]?.name || "Varanasi");
        sessionStorage.setItem("selectedCity", defaultCityName);
        return defaultCityName;
      });
    } catch (err) { console.error("Failed to load cities/categories:", err);
    } finally { setLoadingCities(false); }
  }, []);

  useEffect(() => { fetchInitialMeta(); }, [fetchInitialMeta]);

  useEffect(() => {
    if (selectedCity && !loadingCities && cities.some((c) => c.name === selectedCity)) {
      sessionStorage.setItem("selectedCity", selectedCity);
    }
  }, [selectedCity, loadingCities, cities]);

  // Find selected city object (Unchanged)
  const selectedCityObj = useMemo(() => {
    return cities.find((c) => c.name === selectedCity);
  }, [cities, selectedCity]);

  // Set hero media (Unchanged)
  useEffect(() => {
    if (!selectedCity || !cities.length || !selectedCityObj) { setHeroReady(false); return; }
    const url_mp4 = selectedCityObj.heroVideoUrl || selectedCityObj.heroImageUrl || selectedCityObj.hero || "";
    const url_webm = selectedCityObj.heroWebMUrl || "";
    const url_poster = selectedCityObj.heroPosterUrl || "";
    const isVideo = /\.mp4|\.webm|\.ogg$/i.test(url_mp4);
    setHeroSrc(url_mp4); setHeroSrcWebM(url_webm); setHeroPoster(url_poster);
    setHeroIsVideo(isVideo); setHeroReady(true);
    if (isVideo) {
      setIsVideoPlaying(true); setShowVideoPlayButton(false);
      setTimeout(() => {
        if (heroRef.current) {
          const playPromise = heroRef.current.play();
          if (playPromise !== undefined) {
            playPromise.then(() => { setIsVideoPlaying(true); setShowVideoPlayButton(false); })
            .catch(error => { console.warn("Video autoplay prevented:", error); setIsVideoPlaying(false); setShowVideoPlayButton(true); });
          }
        }
      }, 100);
    }
  }, [selectedCity, cities, selectedCityObj]);

  // Video toggle function (Unchanged)
  const toggleVideoPlay = () => {
    if (heroRef.current) {
      if (heroRef.current.paused) { heroRef.current.play(); setIsVideoPlaying(true); }
      else { heroRef.current.pause(); setIsVideoPlaying(false); }
      setShowVideoPlayButton(true);
    }
  };
  
  // --- MODIFICATION: Handle pill click for filtering ONLY ---
  const handlePillClick = (pill) => {
    setActiveCategoryPill(pill.name); // Visually select the pill
    // --- Navigation logic removed ---
  };
  
  // --- This logic maps the pill name ("All") to an ID ("all") ---
  const getCategoryPillId = (name) => categoryPillsData.find(p => p.name === name)?.id || 'all';
  const activeCategoryId = useMemo(() => getCategoryPillId(activeCategoryPill), [activeCategoryPill]);


  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-32 relative font-inter dark:bg-gray-900 dark:text-gray-100">
      {/* --- Header (Unchanged) --- */}
      <header className="max-w-md mx-auto px-5 pt-6 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-500 dark:text-gray-400">Welcome back,</h2>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{firstName} 👋</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="flex items-center justify-center w-10 h-10 font-medium bg-white hover:bg-gray-100 rounded-full border border-gray-200 shadow-sm transition dark:bg-gray-800 dark:hover:bg-gray-700 dark:border-gray-700"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon size={16} className="text-gray-600 dark:text-gray-300" /> : <Sun size={16} className="text-yellow-500" />}
          </button>
          <button
            onClick={() => setCitySelectorOpen(true)}
            className="flex items-center gap-1.5 font-medium bg-white hover:bg-gray-100 px-3 py-2 rounded-full border border-gray-200 shadow-sm transition dark:bg-gray-800 dark:hover:bg-gray-700 dark:border-gray-700"
          >
            <MapPin size={16} className="text-blue-500" />
            <span className="text-sm dark:text-gray-200">{selectedCity || "Select City"}</span>
          </button>
        </div>
      </header>

      {/* --- Hero Section (Unchanged) --- */}
      <motion.section
        className="relative max-w-md mx-auto overflow-hidden rounded-3xl shadow-xl mt-4 h-[220px] px-5"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {(!heroReady || loadingCities) && ( <div className="w-full h-full bg-gray-200 dark:bg-gray-700 animate-pulse" /> )}
        {heroReady && !loadingCities && (
          heroIsVideo ? (
            <motion.video
              key={heroSrc} ref={heroRef} autoPlay muted loop playsInline poster={heroPoster}
              className="w-full h-full object-cover absolute top-0 left-0"
              initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}
              onPlay={() => setIsVideoPlaying(true)} onPause={() => setIsVideoPlaying(false)}
            >
              {heroSrcWebM && <source src={heroSrcWebM} type="video/webm" />}
              <source src={heroSrc} type="video/mp4" />
            </motion.video>
          ) : (
            <motion.img
              key={heroSrc} src={heroSrc} alt={selectedCityObj?.name || "city"}
              className="w-full h-full object-cover absolute top-0 left-0"
              initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}
            />
          )
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute bottom-6 left-6 text-white">
          <motion.h1
            key={selectedCity}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-3xl font-extrabold mb-1 tracking-tight drop-shadow-lg"
          >
            Explore {selectedCity || "..."}
          </motion.h1>
          <p className="text-sm text-gray-200 drop-shadow-md">
            {selectedCityObj?.subtitle || "Find your next adventure"}
          </p>
        </div>
        {heroIsVideo && showVideoPlayButton && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center z-10"
          >
            <button
              onClick={toggleVideoPlay}
              className="w-16 h-16 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center text-white shadow-lg"
              aria-label={isVideoPlaying ? "Pause video" : "Play video"}
            >
              {isVideoPlaying ? <PauseCircle size={32} /> : <PlayCircle size={32} />}
            </button>
          </motion.div>
        )}
      </motion.section>

      {/* --- Search Bar (Unchanged) --- */}
      <div className="max-w-md mx-auto mt-6 px-5">
        <div className="flex items-center bg-white rounded-full px-4 py-3 shadow-md border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
          <Search size={20} className="text-gray-400 dark:text-gray-500" />
          <input
            readOnly onClick={() => navigate("/search")}
            placeholder="Search destinations, cafes..."
            className="bg-transparent w-full text-sm ml-3 placeholder-gray-500 focus:outline-none text-gray-800 dark:text-white dark:placeholder-gray-400"
            aria-label="Search"
          />
          <button
            onClick={() => setFilterOpen(true)}
            className="ml-2 p-2 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
            aria-label="Open filters"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </div>

      {/* --- Category Pills (MODIFIED onClick) --- */}
      <div className="max-w-md mx-auto mt-6 pl-5">
        <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Categories</h3>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
          {categoryPillsData.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handlePillClick(cat)} // Use new filtering handler
              className={`flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all ${
                activeCategoryPill === cat.name
                  ? "bg-blue-600 text-white shadow-lg dark:bg-blue-500"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-700"
              }`}
            >
              {cat.icon}
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* --- Spots Section (MODIFIED) --- */}
      {/* This section now filters which CategoryRow to show based on the pill */}
      <div className="max-w-md mx-auto mt-8 px-5 space-y-8">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Top Spots in {selectedCity}</h3>
        {loadingCities ? (
          <div className="space-y-8">
            {[1, 2].map((i) => (
              <div key={i} className="mb-8">
                <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-3 animate-pulse"></div>
                <div className="flex gap-4 overflow-x-auto scrollbar-hide py-2">
                  {[1, 2, 3].map((j) => ( <SkeletonCard key={j} /> ))}
                </div>
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center text-gray-400 py-10">No categories found for spots.</div>
        ) : selectedCity ? (
          // --- FILTERING LOGIC RE-APPLIED ---
          // This renders ALL rows if 'all' is selected
          // or just the matching row if 'Food', 'Heritage', etc. is selected
          categories
            .filter(cat => activeCategoryId === 'all' || cat.id === activeCategoryId)
            .map((cat, index) => (
              <CategoryRow
                key={`${selectedCity}-${cat.id}`}
                category={cat}
                selectedCity={selectedCity}
                isPriorityRow={index === 0 && activeCategoryId === 'all'}
                navigate={navigate}
                user={user}
                showToast={showToast}
                showLoginPrompt={showLoginPrompt}
              />
            ))
        ) : (
          <div className="text-center text-gray-400 py-10">Please select a city to see spots.</div>
        )}
      </div>

      {/* --- Modals (Unchanged) --- */}
      <Suspense fallback={null}>
        <CitySelectorModal
          open={citySelectorOpen}
          onClose={() => setCitySelectorOpen(false)}
          cities={cities.map(c => ({ id: c.id, name: c.name, thumbnail: c.thumbnail, subtitle: c.subtitle, heroImageUrl: c.heroImageUrl, hero: c.hero }))}
          selectedCity={selectedCity}
          onCitySelect={(cityName) => {
            setSelectedCity(cityName);
            setCitySelectorOpen(false);
            showToast(`Now exploring ${cityName} 🏙️`);
          }}
        />
        <FilterSheet
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
        />
        <LoginPromptModal open={showPrompt} onClose={() => setShowPrompt(false)} />
      </Suspense>

      {/* --- Toast (Unchanged) --- */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-28 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-2.5 rounded-full text-sm shadow-xl flex items-center gap-2 z-50 dark:bg-gray-100 dark:text-gray-900"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}