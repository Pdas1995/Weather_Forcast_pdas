import { useState, useEffect, useRef } from "react";
import { 
  Search, 
  MapPin, 
  Wind, 
  CloudRain, 
  Thermometer, 
  Navigation, 
  Sparkles, 
  Shirt, 
  Compass, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  RefreshCw, 
  Sun, 
  Cloud, 
  CloudSun, 
  CloudDrizzle, 
  CloudSnow, 
  CloudLightning, 
  Snowflake, 
  Gauge, 
  Eye, 
  Calendar, 
  TrendingUp,
  X,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Types for Geocoding and Weather
interface CitySuggestion {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
  country_code?: string;
}

interface WeatherData {
  current_weather: {
    temperature: number;
    windspeed: number;
    winddirection: number;
    weathercode: number;
    time: string;
  };
  daily: {
    time: string[];
    weathercode: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    apparent_temperature_max: number[];
    apparent_temperature_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    windspeed_10m_max: number[];
  };
}

interface AIIntelligence {
  summary: string;
  clothing: {
    today: string;
    keyItems: string[];
  };
  activities: {
    name: string;
    status: "Highly Recommended" | "Possible" | "Not Recommended" | string;
    reason: string;
  }[];
  travelHazards: string[];
  smartTip: string;
}

// Popular preset cities with unique climates for instant playground testing
const PRESET_CITIES: CitySuggestion[] = [
  { id: 1, name: "San Francisco", latitude: 37.7749, longitude: -122.4194, country: "United States", country_code: "US", admin1: "California" },
  { id: 2, name: "Tokyo", latitude: 35.6762, longitude: 139.6503, country: "Japan", country_code: "JP" },
  { id: 3, name: "London", latitude: 51.5074, longitude: -0.1278, country: "United Kingdom", country_code: "GB" },
  { id: 4, name: "Cairo", latitude: 30.0444, longitude: 31.2357, country: "Egypt", country_code: "EG" },
  { id: 5, name: "Reykjavik", latitude: 64.1466, longitude: -21.9426, country: "Iceland", country_code: "IS" },
  { id: 6, name: "Sydney", latitude: -33.8688, longitude: 151.2093, country: "Australia", country_code: "AU", admin1: "New South Wales" }
];

export default function App() {
  // Application State
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [selectedCity, setSelectedCity] = useState<CitySuggestion>(PRESET_CITIES[0]);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [intelligence, setIntelligence] = useState<AIIntelligence | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiStep, setAiStep] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);
  const [forecastView, setForecastView] = useState<"list" | "chart">("list");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const autocompleteRef = useRef<HTMLDivElement>(null);

  // Close search suggestions on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch Suggestions as user types (with debounce-ish trigger on key input)
  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.results) {
            setSuggestions(data.results);
          } else {
            setSuggestions([]);
          }
        }
      } catch (err) {
        console.error("Autocomplete fetch error:", err);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  // Load weather & intelligence when city changes
  useEffect(() => {
    if (selectedCity) {
      fetchWeatherAndIntelligence(selectedCity);
    }
  }, [selectedCity]);

  // Combined fetch logic
  const fetchWeatherAndIntelligence = async (city: CitySuggestion) => {
    setLoadingWeather(true);
    setLoadingAI(true);
    setErrorMessage(null);
    setIntelligence(null);
    setAiStep(0);

    try {
      // 1. Fetch live Open-Meteo weather
      const weatherRes = await fetch(`/api/weather?latitude=${city.latitude}&longitude=${city.longitude}`);
      if (!weatherRes.ok) {
        throw new Error("Failed to retrieve live forecast from meteorological systems.");
      }
      const wData: WeatherData = await weatherRes.json();
      setWeatherData(wData);
      setLoadingWeather(false);

      // 2. Fetch AI Intelligence report in staged visual steps
      setAiStep(1); // Stage 1: Digesting coordinates and variables
      const stepTimer1 = setTimeout(() => setAiStep(2), 800); // Stage 2: Simulating Gemini core logic
      const stepTimer2 = setTimeout(() => setAiStep(3), 1600); // Stage 3: Structuring actionable plans

      const aiRes = await fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weatherData: wData,
          locationName: `${city.name}, ${city.country}`
        })
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);

      if (!aiRes.ok) {
        const errorData = await aiRes.json().catch(() => ({}));
        throw new Error(errorData.error || "The Intelligence Engine encountered an error parsing model responses.");
      }

      const aiData: AIIntelligence = await aiRes.json();
      setIntelligence(aiData);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An unexpected error occurred during meteorological computations.");
    } finally {
      setLoadingWeather(false);
      setLoadingAI(false);
      setAiStep(0);
    }
  };

  // Weather code metadata mapping (WMO)
  const getWeatherMeta = (code: number) => {
    const defaultMeta = {
      label: "Unknown Conditions",
      icon: Cloud,
      bgColor: "bg-slate-50",
      textColor: "text-slate-600",
      borderColor: "border-slate-200",
      accentGlow: "shadow-slate-100",
      illustration: "from-slate-400 to-slate-500"
    };

    const mappings: Record<number, typeof defaultMeta> = {
      0: {
        label: "Clear Sky",
        icon: Sun,
        bgColor: "bg-amber-50/70",
        textColor: "text-amber-700",
        borderColor: "border-amber-200",
        accentGlow: "shadow-amber-100",
        illustration: "from-amber-400 via-orange-400 to-amber-500"
      },
      1: {
        label: "Mainly Clear",
        icon: CloudSun,
        bgColor: "bg-orange-50/50",
        textColor: "text-orange-700",
        borderColor: "border-orange-200",
        accentGlow: "shadow-orange-100",
        illustration: "from-amber-300 via-sky-300 to-sky-400"
      },
      2: {
        label: "Partly Cloudy",
        icon: CloudSun,
        bgColor: "bg-sky-50/70",
        textColor: "text-sky-700",
        borderColor: "border-sky-200",
        accentGlow: "shadow-sky-100",
        illustration: "from-sky-300 via-blue-300 to-blue-400"
      },
      3: {
        label: "Overcast",
        icon: Cloud,
        bgColor: "bg-slate-100/70",
        textColor: "text-slate-700",
        borderColor: "border-slate-300",
        accentGlow: "shadow-slate-200",
        illustration: "from-slate-300 via-slate-400 to-slate-500"
      },
      45: {
        label: "Foggy Weather",
        icon: Cloud,
        bgColor: "bg-slate-100/50",
        textColor: "text-slate-600",
        borderColor: "border-slate-200",
        accentGlow: "shadow-slate-100",
        illustration: "from-zinc-300 via-zinc-400 to-slate-400"
      },
      48: {
        label: "Foggy Rime",
        icon: Cloud,
        bgColor: "bg-slate-100/50",
        textColor: "text-slate-600",
        borderColor: "border-slate-200",
        accentGlow: "shadow-slate-100",
        illustration: "from-zinc-300 to-slate-400"
      },
      51: {
        label: "Light Drizzle",
        icon: CloudDrizzle,
        bgColor: "bg-teal-50/70",
        textColor: "text-teal-700",
        borderColor: "border-teal-200",
        accentGlow: "shadow-teal-100",
        illustration: "from-teal-300 via-sky-300 to-teal-400"
      },
      53: {
        label: "Moderate Drizzle",
        icon: CloudDrizzle,
        bgColor: "bg-teal-50/70",
        textColor: "text-teal-700",
        borderColor: "border-teal-200",
        accentGlow: "shadow-teal-100",
        illustration: "from-teal-300 via-sky-300 to-teal-400"
      },
      55: {
        label: "Dense Drizzle",
        icon: CloudDrizzle,
        bgColor: "bg-teal-100/70",
        textColor: "text-teal-800",
        borderColor: "border-teal-300",
        accentGlow: "shadow-teal-100",
        illustration: "from-teal-400 to-cyan-500"
      },
      61: {
        label: "Slight Rain",
        icon: CloudRain,
        bgColor: "bg-blue-50/70",
        textColor: "text-blue-700",
        borderColor: "border-blue-200",
        accentGlow: "shadow-blue-100",
        illustration: "from-sky-400 via-blue-400 to-blue-500"
      },
      63: {
        label: "Moderate Rain",
        icon: CloudRain,
        bgColor: "bg-blue-50/70",
        textColor: "text-blue-700",
        borderColor: "border-blue-200",
        accentGlow: "shadow-blue-100",
        illustration: "from-sky-400 via-blue-400 to-blue-500"
      },
      65: {
        label: "Heavy Rain",
        icon: CloudRain,
        bgColor: "bg-blue-100/80",
        textColor: "text-blue-900",
        borderColor: "border-blue-300",
        accentGlow: "shadow-blue-200",
        illustration: "from-blue-500 via-indigo-500 to-slate-700"
      },
      80: {
        label: "Rain Showers",
        icon: CloudRain,
        bgColor: "bg-blue-50/80",
        textColor: "text-blue-800",
        borderColor: "border-blue-200",
        accentGlow: "shadow-blue-100",
        illustration: "from-sky-400 to-indigo-500"
      },
      81: {
        label: "Heavy Showers",
        icon: CloudRain,
        bgColor: "bg-blue-100/80",
        textColor: "text-blue-900",
        borderColor: "border-blue-300",
        accentGlow: "shadow-blue-200",
        illustration: "from-blue-500 to-indigo-700"
      },
      95: {
        label: "Thunderstorm",
        icon: CloudLightning,
        bgColor: "bg-purple-50/70",
        textColor: "text-purple-700",
        borderColor: "border-purple-200",
        accentGlow: "shadow-purple-100",
        illustration: "from-purple-500 via-slate-700 to-indigo-950"
      },
      96: {
        label: "Thunderstorm & Hail",
        icon: CloudLightning,
        bgColor: "bg-purple-100/70",
        textColor: "text-purple-800",
        borderColor: "border-purple-300",
        accentGlow: "shadow-purple-200",
        illustration: "from-purple-600 via-slate-800 to-zinc-950"
      },
      71: {
        label: "Light Snow",
        icon: CloudSnow,
        bgColor: "bg-cyan-50/70",
        textColor: "text-cyan-700",
        borderColor: "border-cyan-200",
        accentGlow: "shadow-cyan-100",
        illustration: "from-cyan-200 via-sky-300 to-indigo-400"
      },
      73: {
        label: "Moderate Snow",
        icon: CloudSnow,
        bgColor: "bg-cyan-50/70",
        textColor: "text-cyan-700",
        borderColor: "border-cyan-200",
        accentGlow: "shadow-cyan-100",
        illustration: "from-cyan-200 via-sky-300 to-indigo-400"
      },
      75: {
        label: "Heavy Snow",
        icon: Snowflake,
        bgColor: "bg-indigo-50/70",
        textColor: "text-indigo-800",
        borderColor: "border-indigo-200",
        accentGlow: "shadow-indigo-100",
        illustration: "from-blue-300 via-indigo-300 to-indigo-600"
      }
    };

    return mappings[code] || defaultMeta;
  };

  // Render visual min-max range bar ( Apple Weather inspired )
  const renderMinMaxBar = (min: number, max: number, absoluteMin: number, absoluteMax: number) => {
    const totalRange = absoluteMax - absoluteMin || 1;
    const leftPercent = ((min - absoluteMin) / totalRange) * 100;
    const widthPercent = ((max - min) / totalRange) * 100;

    return (
      <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div 
          className="absolute h-full bg-gradient-to-r from-blue-400 via-amber-400 to-orange-400 rounded-full"
          style={{ left: `${leftPercent}%`, width: `${Math.max(widthPercent, 8)}%` }}
        />
      </div>
    );
  };

  // Render SVG Forecast Line Graph (bespoke look, lightweight and 100% stable)
  const renderSVGChart = () => {
    if (!weatherData) return null;

    const tempsMax = weatherData.daily.temperature_2m_max;
    const tempsMin = weatherData.daily.temperature_2m_min;
    const times = weatherData.daily.time;

    const absMax = Math.max(...tempsMax);
    const absMin = Math.min(...tempsMin);
    const tempRange = absMax - absMin || 1;

    // Dimensions
    const width = 600;
    const height = 180;
    const paddingX = 40;
    const paddingY = 30;

    const getX = (index: number) => paddingX + (index * (width - 2 * paddingX)) / 6;
    const getY = (temp: number) => {
      const scale = (height - 2 * paddingY) / tempRange;
      return height - paddingY - (temp - absMin) * scale;
    };

    // Construct path segments
    let maxPath = "";
    let minPath = "";
    for (let i = 0; i < 7; i++) {
      const x = getX(i);
      const yMax = getY(tempsMax[i]);
      const yMin = getY(tempsMin[i]);

      if (i === 0) {
        maxPath = `M ${x} ${yMax}`;
        minPath = `M ${x} ${yMin}`;
      } else {
        maxPath += ` L ${x} ${yMax}`;
        minPath += ` L ${x} ${yMin}`;
      }
    }

    const formatDayLabel = (dateStr: string) => {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", { weekday: "short" });
    };

    return (
      <div className="w-full overflow-x-auto py-2">
        <div className="min-w-[500px] h-[220px] relative">
          <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
            <defs>
              <linearGradient id="maxGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="minGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Gridlines */}
            <line x1={paddingX} y1={getY(absMax)} x2={width - paddingX} y2={getY(absMax)} stroke="#f1f5f9" strokeDasharray="3,3" />
            <line x1={paddingX} y1={getY(absMin)} x2={width - paddingX} y2={getY(absMin)} stroke="#f1f5f9" strokeDasharray="3,3" />

            {/* Area under Max curve */}
            <path
              d={`${maxPath} L ${getX(6)} ${height - paddingY} L ${getX(0)} ${height - paddingY} Z`}
              fill="url(#maxGradient)"
            />

            {/* Area under Min curve */}
            <path
              d={`${minPath} L ${getX(6)} ${height - paddingY} L ${getX(0)} ${height - paddingY} Z`}
              fill="url(#minGradient)"
            />

            {/* Max Temp Line */}
            <path d={maxPath} fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

            {/* Min Temp Line */}
            <path d={minPath} fill="none" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />

            {/* Max / Min Dots and Labels */}
            {times.map((_, i) => {
              const x = getX(i);
              const yMax = getY(tempsMax[i]);
              const yMin = getY(tempsMin[i]);

              return (
                <g key={i}>
                  {/* Vertical separator line */}
                  <line x1={x} y1={paddingY - 10} x2={x} y2={height - paddingY + 5} stroke="#f8fafc" strokeWidth="1" />

                  {/* Max marker */}
                  <circle cx={x} cy={yMax} r="4" fill="#fff" stroke="#f59e0b" strokeWidth="2.5" />
                  <text x={x} y={yMax - 10} textAnchor="middle" className="text-[10px] font-mono font-bold fill-slate-600">
                    {Math.round(tempsMax[i])}°
                  </text>

                  {/* Min marker */}
                  <circle cx={x} cy={yMin} r="4" fill="#fff" stroke="#3b82f6" strokeWidth="2.5" />
                  <text x={x} y={yMin + 16} textAnchor="middle" className="text-[10px] font-mono font-semibold fill-slate-500">
                    {Math.round(tempsMin[i])}°
                  </text>

                  {/* Bottom Weekday Label */}
                  <text x={x} y={height - 5} textAnchor="middle" className="text-[11px] font-bold fill-slate-400 uppercase tracking-wider">
                    {formatDayLabel(times[i])}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  // Helper variables
  const currentMeta = weatherData ? getWeatherMeta(weatherData.current_weather.weathercode) : null;
  const CurrentIcon = currentMeta ? currentMeta.icon : Cloud;

  // Render Loading Phase messages for AI Intelligence report
  const renderAiLoaderMessage = () => {
    switch (aiStep) {
      case 1:
        return "Compiling regional variables and pressure coefficients...";
      case 2:
        return "Gemini analyzing temperature gradients and travel models...";
      case 3:
        return "Structuring personalized clothing & active-planning directives...";
      default:
        return "Synthesizing localized weather intelligence...";
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-800 font-sans flex flex-col antialiased">
      {/* Bento Styled Header */}
      <header className="px-6 py-6 max-w-7xl w-full mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Logo Brand Block */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.5 19a3.5 3.5 0 0 0 0-7c-.3 0-.6 0-.9.1a5 5 0 0 0-9.6 1.9 4 4 0 1 0-.5 7.9c.2 0 .4 0 .6-.1"></path>
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-display">
                Aether<span className="text-indigo-600">Intel</span>
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Weather Intelligence Feed
              </p>
            </div>
          </div>

          {/* Search Bar Bento Field */}
          <div className="relative w-full md:max-w-md" ref={autocompleteRef}>
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                placeholder="Search city (e.g. San Francisco, Tokyo)..."
                className="w-full bg-white border-2 border-slate-200/80 rounded-2xl py-3 pl-12 pr-10 focus:outline-none focus:border-indigo-400 transition-colors shadow-sm text-sm font-medium"
              />
              <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
              {query && (
                <button 
                  onClick={() => { setQuery(""); setSuggestions([]); }}
                  className="absolute right-3.5 top-3.5 p-0.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Suggestions dropdown */}
            <AnimatePresence>
              {searchFocused && (suggestions.length > 0 || query.trim().length >= 2) && (
                <motion.div 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 rounded-2xl shadow-xl overflow-hidden z-30"
                >
                  {suggestions.length > 0 ? (
                    <div className="py-1.5 divide-y divide-slate-50">
                      {suggestions.map((city) => (
                        <button
                          key={city.id}
                          onClick={() => {
                            setSelectedCity(city);
                            setQuery("");
                            setSuggestions([]);
                            setSearchFocused(false);
                          }}
                          className="w-full text-left px-5 py-3 hover:bg-slate-50 text-xs flex items-center justify-between group transition-colors"
                        >
                          <div className="flex items-center space-x-2.5">
                            <MapPin className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                            <div>
                              <p className="font-bold text-slate-800">{city.name}</p>
                              <p className="text-[10px] text-slate-400">
                                {city.admin1 ? `${city.admin1}, ` : ""}{city.country}
                              </p>
                            </div>
                          </div>
                          {city.country_code && (
                            <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 bg-slate-100 rounded text-slate-500">
                              {city.country_code}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="px-5 py-5 text-center text-xs font-medium text-slate-400">
                      Searching coordinates for "{query}"...
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Time indicator pill */}
          <div className="hidden lg:flex items-center gap-3 text-xs font-semibold text-slate-500">
            <span>Live Feed Stable</span>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        </div>
      </header>

      {/* Main Grid Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 pb-12 space-y-6">

        {/* Climate Presets Selector Panel */}
        <div className="bg-white border border-slate-100 rounded-[1.5rem] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <Compass className="w-4 h-4 text-indigo-500" />
            <span>Select Climate Preset:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_CITIES.map((city) => {
              const isActive = selectedCity?.name === city.name;
              return (
                <button
                  key={city.id}
                  onClick={() => setSelectedCity(city)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-100" 
                      : "bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-100"
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Error Alert */}
        {errorMessage && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-[1.5rem] p-5 flex items-start space-x-4">
            <AlertTriangle className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-bold text-sm">Meteorological Pipeline Error</h4>
              <p className="text-xs text-rose-600 mt-1 leading-relaxed">{errorMessage}</p>
              {errorMessage.includes("GEMINI_API_KEY") && (
                <div className="mt-3 bg-white/60 p-3 rounded-xl text-xs text-slate-700 border border-rose-100">
                  <span className="font-bold block mb-1">Secret Key Required:</span>
                  Please add your <code>GEMINI_API_KEY</code> via <strong>Settings &gt; Secrets</strong> in AI Studio and restart the server.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

          {/* BENTO CARD 1: Current Weather Hero Card (Spans 2 columns, 2 rows equivalent) */}
          <div className="md:col-span-2 bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between relative overflow-hidden min-h-[340px] group transition-all duration-300 hover:shadow-md">
            {/* Decorative Atmosphere Gradient blur */}
            <div className={`absolute top-[-40px] right-[-40px] w-72 h-72 bg-gradient-to-br ${currentMeta?.illustration || "from-indigo-50 to-blue-50"} rounded-full opacity-35 blur-3xl group-hover:scale-105 transition-transform duration-500`} />

            {loadingWeather ? (
              <div className="flex-1 flex flex-col justify-center items-center space-y-3 py-12">
                <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Acquiring Orbital Feed...</span>
              </div>
            ) : weatherData ? (
              <>
                {/* Condition Indicator Pill */}
                <div className="z-10">
                  <div className={`inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider mb-4`}>
                    <span className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse"></span> 
                    {currentMeta?.label || "Live Weather"}
                  </div>
                  <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 font-display">
                    {selectedCity.name}
                  </h2>
                  <p className="text-slate-400 mt-1.5 font-bold text-xs uppercase tracking-wider">
                    {selectedCity.admin1 ? `${selectedCity.admin1}, ` : ""}{selectedCity.country}
                  </p>
                </div>

                {/* Big Temperature Display block */}
                <div className="flex items-end justify-between mt-8 z-10">
                  <div className="flex items-baseline">
                    <span className="text-8xl font-black text-slate-900 tracking-tighter leading-none">
                      {Math.round(weatherData.current_weather.temperature)}
                    </span>
                    <span className="text-3xl font-bold text-slate-400 ml-1">°C</span>
                  </div>

                  <div className="text-right flex flex-col items-end gap-2">
                    <p className="text-sm font-bold text-slate-400">
                      Feels like ~{Math.round(weatherData.daily.apparent_temperature_max[0])}°C
                    </p>
                    <div className="flex gap-2">
                      <span className={`px-2.5 py-1 text-[10px] font-bold rounded uppercase tracking-wider border ${currentMeta?.bgColor} ${currentMeta?.textColor} ${currentMeta?.borderColor}`}>
                        {currentMeta?.label}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs">No weather data loaded.</div>
            )}
          </div>

          {/* BENTO CARD 2: AI Weather Intelligence Summary (Spans 2 columns, dark contrast theme) */}
          <div className="md:col-span-2 bg-slate-900 text-white rounded-[2rem] p-8 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[340px]">
            {/* Deep glow backdrop */}
            <div className="absolute -top-12 -right-12 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Header / Title */}
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-white/10 rounded-2xl text-indigo-300">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">Intelligence Forecast</h3>
                    <p className="text-[9px] text-indigo-300 font-bold uppercase tracking-widest mt-0.5">Gemini Recommended</p>
                  </div>
                </div>

                {weatherData && (
                  <button
                    onClick={() => fetchWeatherAndIntelligence(selectedCity)}
                    disabled={loadingAI}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-bold text-slate-300 hover:text-white transition-all cursor-pointer border border-white/5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAI ? "animate-spin" : ""}`} />
                    <span>Recalculate</span>
                  </button>
                )}
              </div>

              {/* Loader or Content */}
              <div className="py-2">
                <AnimatePresence mode="wait">
                  {loadingAI ? (
                    <motion.div 
                      key="ai-loader-details"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-4 py-4"
                    >
                      <div className="flex items-center space-x-3">
                        <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
                        <p className="text-xs text-indigo-200/80 font-bold tracking-wide">
                          {renderAiLoaderMessage()}
                        </p>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500 transition-all duration-300" 
                          style={{ width: `${(aiStep / 3) * 100}%` }}
                        />
                      </div>
                    </motion.div>
                  ) : intelligence ? (
                    <motion.div 
                      key="ai-content-details"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-4"
                    >
                      <p className="text-slate-300 text-sm leading-relaxed font-medium">
                        {intelligence.summary}
                      </p>
                      
                      {/* Smart Hack Accent Bar */}
                      <div className="p-3.5 bg-white/5 border border-white/10 rounded-xl flex items-start gap-3">
                        <div className="p-1.5 bg-amber-500/20 text-amber-300 rounded-lg shrink-0">
                          <Sun className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider">Smart Tip</p>
                          <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{intelligence.smartTip}</p>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <p className="text-slate-400 text-xs py-6">
                      Select a coordinate set above to trigger the Gemini Meteorological Intelligence system.
                    </p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Custom Footer of Bento Card */}
            <div className="border-t border-white/10 pt-4 flex items-center justify-between text-[10px] font-mono font-bold text-slate-500">
              <span>Model: gemini-3.5-flash</span>
              <span>Status: OK</span>
            </div>
          </div>

          {/* BENTO CARD 3: Windspeed Parameter Block (Spans 1 column) */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-all">
            <div className="text-slate-400">
              <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                <Wind className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-6">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">Wind Velocity</p>
              {weatherData ? (
                <p className="text-3xl font-black text-slate-800">
                  {weatherData.current_weather.windspeed} <span className="text-sm font-bold text-slate-400 uppercase">km/h</span>
                </p>
              ) : (
                <p className="text-slate-300 text-sm font-medium">--</p>
              )}
            </div>
          </div>

          {/* BENTO CARD 4: Precipitation Probability Block (Spans 1 column) */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-all">
            <div className="text-teal-500">
              <div className="w-10 h-10 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
                <CloudRain className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-6">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">Precip Probability</p>
              {weatherData ? (
                <p className="text-3xl font-black text-slate-800">
                  {weatherData.daily.precipitation_probability_max[0]}<span className="text-sm font-bold text-teal-500">%</span>
                </p>
              ) : (
                <p className="text-slate-300 text-sm font-medium">--</p>
              )}
            </div>
          </div>

          {/* BENTO CARD 5: Clothing Suggestions Block (Spans 1 column or layout helper) */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-all">
            <div className="text-slate-400">
              <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                <Shirt className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Recommended Attire</p>
              {intelligence ? (
                <p className="text-xs font-semibold text-slate-600 leading-relaxed line-clamp-4">
                  {intelligence.clothing.today}
                </p>
              ) : (
                <p className="text-slate-300 text-xs font-medium">Waiting for Intelligence report...</p>
              )}
            </div>
          </div>

          {/* BENTO CARD 6: Clothing Gear Accessories (Spans 1 column) */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-all">
            <div className="text-slate-400">
              <div className="w-10 h-10 bg-slate-50 text-slate-600 rounded-2xl flex items-center justify-center">
                <Gauge className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Essential Gear</p>
              {intelligence ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {intelligence.clothing.keyItems.map((item, i) => (
                    <span key={i} className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg uppercase tracking-wide border border-slate-200/50">
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-300 text-xs font-medium">Waiting for Intelligence report...</p>
              )}
            </div>
          </div>

          {/* BENTO CARD 7: Activity Suitability List (Spans 2 Columns on lg) */}
          <div className="md:col-span-2 bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-all">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-indigo-500" />
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  Daily Activity Optimization
                </h4>
              </div>

              {intelligence ? (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden text-xs">
                  {intelligence.activities.map((activity, i) => {
                    const isRec = activity.status.toLowerCase().includes("highly");
                    const isNo = activity.status.toLowerCase().includes("not");
                    
                    let statBg = "bg-emerald-50 text-emerald-700 border-emerald-100";
                    let StatIcon = CheckCircle;
                    if (isNo) {
                      statBg = "bg-red-50 text-red-700 border-red-100";
                      StatIcon = XCircle;
                    } else if (!isRec) {
                      statBg = "bg-amber-50 text-amber-700 border-amber-100";
                      StatIcon = Info;
                    }

                    return (
                      <div key={i} className="p-3 bg-white flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-800">{activity.name}</p>
                          <p className="text-[10px] text-slate-500 leading-relaxed">{activity.reason}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold border shrink-0 flex items-center space-x-1 ${statBg}`}>
                          <StatIcon className="w-3 h-3" />
                          <span>{activity.status}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-slate-300 text-xs font-medium py-6">Select location above to view smart schedule items.</p>
              )}
            </div>
            
            {/* Travel Warnings block */}
            {intelligence?.travelHazards && intelligence.travelHazards.length > 0 && (
              <div className="mt-4 p-3.5 bg-rose-50/50 border border-rose-100 rounded-xl">
                <div className="flex items-center space-x-1.5 text-rose-800 text-[10px] font-bold uppercase tracking-wider mb-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                  <span>Travel Warnings</span>
                </div>
                <ul className="list-disc list-inside text-[10px] text-slate-600 space-y-0.5 leading-relaxed">
                  {intelligence.travelHazards.map((hazard, i) => (
                    <li key={i}>{hazard}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* BENTO CARD 8: 7-Day Forecast & Trend (Full row span, 4 columns wide) */}
          <div className="md:col-span-2 lg:col-span-4 bg-white rounded-[2rem] p-6 sm:p-8 shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-50">
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">
                  7-Day Forecast & Trends
                </h3>
              </div>

              {/* View Selector Toggle */}
              <div className="bg-slate-100 p-0.5 rounded-lg flex space-x-1 border border-slate-200/50">
                <button
                  onClick={() => setForecastView("list")}
                  className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                    forecastView === "list" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  Bento List
                </button>
                <button
                  onClick={() => setForecastView("chart")}
                  className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                    forecastView === "chart" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  Trend Line
                </button>
              </div>
            </div>

            {/* Forecast container */}
            {weatherData ? (
              <div>
                {forecastView === "list" ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
                    {weatherData.daily.time.map((timeStr, idx) => {
                      const date = new Date(timeStr);
                      const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
                      const min = weatherData.daily.temperature_2m_min[idx];
                      const max = weatherData.daily.temperature_2m_max[idx];
                      const code = weatherData.daily.weathercode[idx];
                      const meta = getWeatherMeta(code);
                      const DayIcon = meta.icon;

                      const isFirst = idx === 0;

                      return (
                        <div 
                          key={timeStr} 
                          className={`p-4 rounded-2xl flex flex-col items-center justify-between gap-3 text-center transition-all ${
                            isFirst ? "bg-indigo-600 text-white shadow-md shadow-indigo-100" : "bg-slate-50 text-slate-600"
                          }`}
                        >
                          <span className={`text-xs font-bold tracking-wider ${isFirst ? "text-indigo-200" : "text-slate-400"}`}>
                            {isFirst ? "TODAY" : weekday}
                          </span>
                          
                          <div className={`p-2.5 rounded-xl ${isFirst ? "bg-white/10" : "bg-white border border-slate-100 shadow-xs"}`}>
                            <DayIcon className={`w-5 h-5 ${isFirst ? "text-white" : meta.textColor}`} />
                          </div>

                          <div className="space-y-0.5">
                            <p className="text-base font-black leading-none">
                              {Math.round(max)}°
                            </p>
                            <p className={`text-[10px] font-bold ${isFirst ? "text-indigo-200" : "text-slate-400"}`}>
                              {Math.round(min)}°
                            </p>
                          </div>

                          <span className={`text-[9px] font-bold uppercase truncate max-w-full tracking-wide ${isFirst ? "text-white/80" : "text-slate-400"}`}>
                            {meta.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  renderSVGChart()
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400 text-xs">
                Acquiring forecast trends...
              </div>
            )}
          </div>

        </div>

      </main>

      {/* Footer System Bar */}
      <footer className="mt-auto bg-white border-t border-slate-100 py-6 px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
        <div className="flex gap-6">
          <span>© 2026 AetherIntel Corp.</span>
          <span>Terms of Service</span>
          <span>Privacy Engine</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
          <span>Connected to Open-Meteo API (Stable)</span>
        </div>
      </footer>
    </div>
  );
}
