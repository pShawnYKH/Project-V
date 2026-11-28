/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import {
  Flame,
  TreePine,
  Compass,
  Map as MapIcon,
  ArrowLeft,
  BookOpen,
  Shield,
  Cloud,
  Sparkles,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Volume2,
  Swords,
  HelpCircle,
  RefreshCw,
  AlertCircle,
  Menu,
  X,
  ChevronRight,
  Info,
  Crown,
  Crosshair,
} from "lucide-react";
import { motion } from "motion/react";
import {
  REGIONS,
  EMBERS_VALE_MAP,
  Region,
  Landmark,
  Champion,
  VELMOHR_HISTORY,
  EMBERS_VALE_HISTORY,
} from "./data";
import { Map3DCanvas, Map3DCameraHandle } from "./Map3DCanvas";

export default function App() {
  const [currentMap, setCurrentMap] = useState<"velmohr" | "embers_vale">("velmohr");
  const cameraHandleRef = useRef<Map3DCameraHandle | null>(null);

  // Selected & hover state
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<Landmark | null>(null);
  const [selectedChampion, setSelectedChampion] = useState<Champion | null>(null);
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [hoveredLandmark, setHoveredLandmark] = useState<Landmark | null>(null);

  // Border tracing helper state
  const [traceMode, setTraceMode] = useState<boolean>(false);
  const [tracedPoints, setTracedPoints] = useState<[number, number][]>([]);

  // Sidebar tab state
  const [sidebarTab, setSidebarTab] = useState<"overview" | "champions" | "bard">("overview");

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<{
    regions: Region[];
    landmarks: Landmark[];
    champions: { champion: Champion; region: Region }[];
  }>({ regions: [], landmarks: [], champions: [] });

  // Bard prompt state
  const [bardPrompt, setBardPrompt] = useState<string>("");
  const [bardTheme, setBardTheme] = useState<string>("Glory and Myth");
  const [bardStory, setBardStory] = useState<string>("");
  const [isBardLoading, setIsBardLoading] = useState<boolean>(false);

  // Audio synth state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // UI visibility state
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [showCoordinates, setShowCoordinates] = useState<boolean>(true);
  const [isSidebarMenuOpen, setIsSidebarMenuOpen] = useState<boolean>(false);
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [isMapLoaded, setIsMapLoaded] = useState<boolean>(false);
  const [showMapMissing, setShowMapMissing] = useState<boolean>(false);
  const [isEnteringMap, setIsEnteringMap] = useState<boolean>(false);
  const [mouseCoords, setMouseCoords] = useState<{ x: number; z: number }>({ x: 0, z: 0 });

  const activeRegions = currentMap === "velmohr" ? REGIONS : EMBERS_VALE_MAP;

  useEffect(() => {
    setIsMapLoaded(false);
    setShowMapMissing(false);
    const timer = setTimeout(() => {
      setShowMapMissing(true);
    }, 10000);
    return () => clearTimeout(timer);
  }, [currentMap]);

  // Search logic
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults({ regions: [], landmarks: [], champions: [] });
      return;
    }

    const query = searchQuery.toLowerCase();

    const matchedRegions = activeRegions.filter(
      (r) => r.name.toLowerCase().includes(query) || r.title.toLowerCase().includes(query)
    );

    const matchedLandmarks: Landmark[] = [];
    activeRegions.forEach((r) => {
      r.landmarks.forEach((l) => {
        if (l.name.toLowerCase().includes(query) || l.shortDesc.toLowerCase().includes(query)) {
          matchedLandmarks.push(l);
        }
      });
    });

    const matchedChampions: { champion: Champion; region: Region }[] = [];
    activeRegions.forEach((r) => {
      r.champions.forEach((c) => {
        if (
          c.name.toLowerCase().includes(query) ||
          c.title.toLowerCase().includes(query) ||
          c.role.toLowerCase().includes(query)
        ) {
          matchedChampions.push({ champion: c, region: r });
        }
      });
    });

    setSearchResults({
      regions: matchedRegions,
      landmarks: matchedLandmarks,
      champions: matchedChampions,
    });
  }, [searchQuery, activeRegions]);

  // Audio Context synth helpers
  const playSound = (type: "hover" | "click" | "zoom" | "success" | "epic") => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === "hover") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(200, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(350, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } else if (type === "click") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === "zoom") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === "success") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === "epic") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(80, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(210, ctx.currentTime + 0.8);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(120, ctx.currentTime);
        osc2.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.8);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        gain2.gain.setValueAtTime(0.1, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);

        osc.start();
        osc2.start();
        osc.stop(ctx.currentTime + 0.9);
        osc2.stop(ctx.currentTime + 0.8);
      }
    } catch (e) {
      console.warn("AudioContext failed to start or play", e);
    }
  };

  // Camera action wrappers
  const zoomIn = () => {
    playSound("zoom");
    cameraHandleRef.current?.zoomIn();
  };

  const zoomOut = () => {
    playSound("zoom");
    cameraHandleRef.current?.zoomOut();
  };

  const resetZoom = () => {
    playSound("click");
    cameraHandleRef.current?.resetView();
    setSelectedRegion(null);
    setSelectedLandmark(null);
    setSelectedChampion(null);
  };

  // Handle ESC key to close sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen]);

  // Scroll to selected landmark in the sidebar
  useEffect(() => {
    if (isSidebarOpen && selectedLandmark && sidebarTab === "overview") {
      setTimeout(() => {
        const el = document.getElementById(`landmark-${selectedLandmark.id}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 450);
    }
  }, [selectedLandmark, isSidebarOpen, sidebarTab]);

  // Reset scrollbar when changing maps or regions
  useEffect(() => {
    const scrollContainer = document.getElementById("sidebar-scroll-container");
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentMap, selectedRegion]);

  const focusOnRegion = (region: Region) => {
    playSound("epic");
    setSelectedRegion(region);
    setSelectedLandmark(null);
    setSelectedChampion(region.champions[0] || null);
    setSidebarTab("overview");
    setIsSidebarOpen(true);

    if (region.labelCoords) {
      cameraHandleRef.current?.flyToPercent(region.labelCoords.x, region.labelCoords.y, 1.9);
    } else if (region.landmarks.length > 0) {
      const avgX = region.landmarks.reduce((sum, l) => sum + l.coords.x, 0) / region.landmarks.length;
      const avgY = region.landmarks.reduce((sum, l) => sum + l.coords.y, 0) / region.landmarks.length;
      cameraHandleRef.current?.flyToPercent(avgX, avgY, 1.9);
    }
  };

  const focusOnLandmark = (landmark: Landmark, region: Region) => {
    playSound("click");
    setSelectedRegion(region);
    setSelectedLandmark(landmark);
    setSelectedChampion(region.champions[0] || null);
    setSidebarTab("overview");
    setIsSidebarOpen(true);
    cameraHandleRef.current?.flyToPercent(landmark.coords.x, landmark.coords.y, 2.8);
  };

  const quickJumpToRegion = (regionId: string) => {
    playSound("click");
    const region = activeRegions.find((r) => r.id === regionId);
    if (!region || region.landmarks.length === 0) return;

    const avgX = region.landmarks.reduce((sum, l) => sum + l.coords.x, 0) / region.landmarks.length;
    const avgY = region.landmarks.reduce((sum, l) => sum + l.coords.y, 0) / region.landmarks.length;
    const isMajorRegion = ["sunrock", "almeria", "ohryen", "westfell"].includes(regionId);

    cameraHandleRef.current?.flyToPercent(avgX, avgY, isMajorRegion ? 1.85 : 2.6);
    setSelectedRegion(region);
    setSelectedLandmark(null);
    setSelectedChampion(region.champions[0] || null);
    setSidebarTab("overview");
    setIsSidebarOpen(true);
  };

  const askTheLoreBard = async () => {
    if (!selectedRegion) return;
    setIsBardLoading(true);
    setBardStory("");
    playSound("click");

    try {
      const response = await fetch("/api/lore-bard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regionName: selectedRegion.name,
          landmarkName: selectedLandmark ? selectedLandmark.name : undefined,
          prompt: bardPrompt,
          theme: bardTheme,
        }),
      });
      const data = await response.json();

      if (response.ok) {
        setBardStory(data.story);
        playSound("success");
      } else {
        setBardStory(`The chronicle scroll is scorched: ${data.details || data.error}`);
      }
    } catch (err: any) {
      console.error(err);
      setBardStory(`The messenger pigeon has fallen. The Bard could not be reached: ${err.message || err}`);
    } finally {
      setIsBardLoading(false);
    }
  };

  const enterCityMap = (land: Landmark) => {
    playSound("epic");
    if (land.id === "embers_vale") {
      setIsEnteringMap(true);
      cameraHandleRef.current?.flyToPercent(land.coords.x, land.coords.y, 6.5);

      setTimeout(() => {
        setCurrentMap("embers_vale");
        setIsEnteringMap(false);
        setIsSidebarOpen(false);
        setSelectedRegion(null);
        setSelectedLandmark(null);
      }, 1300);
    }
  };

  return (
    <div
      className="flex flex-col md:flex-row-reverse h-[100dvh] w-screen bg-stone-950 font-sans text-stone-200 overflow-hidden relative"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* HEADER BAR */}
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-stone-900 to-stone-950/90 border-b border-amber-500/40 px-3 md:px-6 flex items-center justify-between z-50 backdrop-blur-sm"
      >
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          <div className="w-8 h-8 md:w-10 md:h-10 shrink-0 border border-amber-500/50 rounded-full flex items-center justify-center bg-stone-950/60 shadow-lg shadow-amber-950/20">
            <Compass
              className="w-5 h-5 md:w-6 md:h-6 text-amber-500 animate-[spin_50s_linear_infinite]"
              id="app-compass"
            />
          </div>
          <div className="shrink-0 flex items-center gap-4">
            <div>
              <h1 className="text-sm border-0 whitespace-nowrap sm:text-xl font-serif text-amber-400 tracking-wider uppercase font-semibold flex items-center gap-3">
                <span className="hidden sm:inline">
                  {currentMap === "velmohr" ? "Map of Velmohr" : "Map of Ember's Vale"}
                </span>
                <span className="sm:hidden">
                  {currentMap === "velmohr" ? "Velmohr" : "Ember's Vale"}
                </span>
                {currentMap === "embers_vale" && (
                  <button
                    onClick={() => {
                      playSound("click");
                      setCurrentMap("velmohr");
                      setSelectedRegion(null);
                      setSelectedLandmark(null);
                    }}
                    className="flex items-center justify-center gap-1 px-3 py-1 text-[9px] font-mono font-bold uppercase text-stone-300 bg-stone-800/60 hover:bg-stone-700 hover:text-amber-400 border border-stone-600/50 hover:border-amber-500/50 rounded-full transition-all tracking-wider shadow-sm"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back
                  </button>
                )}
              </h1>
              <p className="text-[10px] sm:text-xs text-stone-400 font-mono hidden sm:block">
                {currentMap === "velmohr"
                  ? "Where Ancient Echoes Meet the Sundered Realms"
                  : "The Steel Heart of the Coast"}
              </p>
            </div>
          </div>
        </div>

        {/* CONTROLS AREA */}
        <div className="flex items-center gap-2 sm:gap-4 shrink w-full justify-end ml-4 md:ml-8">
          <div className="relative group shrink w-full max-w-[150px] sm:max-w-[224px] lg:max-w-[288px]">
            <div className="absolute inset-y-0 left-0 pl-2 sm:pl-3 flex items-center pointer-events-none">
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-400 group-focus-within:text-amber-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-7 sm:pl-9 pr-6 sm:pr-8 py-1.5 sm:py-2 w-full bg-stone-900/80 border border-amber-500/30 rounded-md text-[10px] sm:text-xs placeholder-stone-500 text-stone-200 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition-all font-mono leading-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 pr-1 sm:pr-2 flex items-center justify-center text-stone-400 hover:text-stone-100 transition-colors"
                title="Clear Search"
              >
                <div className="w-5 h-5 flex items-center justify-center hover:bg-stone-800 rounded-sm">
                  <X className="w-3.5 h-3.5" />
                </div>
              </button>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setIsSidebarMenuOpen(!isSidebarMenuOpen)}
              id="sidebar-toggle-btn"
              className="p-2.5 bg-stone-900/60 border border-amber-500/30 rounded-md text-amber-500 hover:text-amber-400 hover:bg-stone-800"
            >
              <Menu className="w-5 h-5" />
            </button>

            {isSidebarMenuOpen && (
              <div className="absolute top-12 right-0 w-52 bg-stone-900 border border-amber-500/40 rounded-md shadow-2xl py-1 z-50 flex flex-col font-mono text-xs">
                <button
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (next) {
                      audioCtxRef.current = new (window.AudioContext ||
                        (window as any).webkitAudioContext)();
                      setTimeout(() => playSound("success"), 100);
                    }
                    setIsSidebarMenuOpen(false);
                  }}
                  className="px-4 py-3 text-left flex items-center justify-between hover:bg-stone-800 text-stone-300 hover:text-amber-400 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4" /> Audio
                  </span>
                  <span
                    className={`text-[10px] tracking-widest font-bold ${
                      soundEnabled ? "text-green-500" : "text-stone-500"
                    }`}
                  >
                    {soundEnabled ? "ON" : "OFF"}
                  </span>
                </button>
                <div className="h-px bg-amber-500/10 mx-2"></div>
                <button
                  onClick={() => {
                    setShowCoordinates(!showCoordinates);
                    playSound("click");
                    setIsSidebarMenuOpen(false);
                  }}
                  className="px-4 py-3 text-left flex items-center justify-between hover:bg-stone-800 text-stone-300 hover:text-amber-400 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Crosshair className="w-4 h-4" /> Coordinates
                  </span>
                  <span
                    className={`text-[10px] tracking-widest font-bold ${
                      showCoordinates ? "text-green-500" : "text-stone-500"
                    }`}
                  >
                    {showCoordinates ? "ON" : "OFF"}
                  </span>
                </button>
                <div className="h-px bg-amber-500/10 mx-2"></div>
                <button
                  onClick={() => {
                    setTraceMode(!traceMode);
                    setTracedPoints([]);
                    playSound("click");
                    setIsSidebarMenuOpen(false);
                  }}
                  className="px-4 py-3 text-left flex items-center justify-between hover:bg-stone-800 text-stone-300 hover:text-amber-400 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <MapIcon className="w-4 h-4" /> Trace Borders
                  </span>
                  <span
                    className={`text-[10px] tracking-widest font-bold ${
                      traceMode ? "text-green-500" : "text-stone-500"
                    }`}
                  >
                    {traceMode ? "ON" : "OFF"}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* SEARCH RESULTS DROPDOWN */}
      {searchQuery && (
        <div className="absolute top-16 left-0 right-0 sm:left-auto sm:right-[14rem] sm:w-[22rem] max-h-[80vh] bg-stone-950/95 border-b sm:border-x border-amber-500/80 overflow-y-auto shadow-2xl shadow-stone-950/90 z-50 p-4 backdrop-blur-md flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
            <span className="text-[10px] font-mono text-amber-500 uppercase tracking-widest flex items-center gap-1">
              <Search className="w-3 h-3" /> Chronicles Search Results
            </span>
            <button
              onClick={() => setSearchQuery("")}
              className="text-stone-400 hover:text-stone-100 text-xs uppercase font-mono"
            >
              Clear
            </button>
          </div>

          {searchResults.regions.length === 0 &&
          searchResults.landmarks.length === 0 &&
          searchResults.champions.length === 0 ? (
            <div className="text-center py-6 text-stone-500 text-xs">
              <AlertCircle className="w-5 h-5 mx-auto mb-2 text-stone-600" />
              The bards have no records of "{searchQuery}" in their libraries.
            </div>
          ) : (
            <div className="flex flex-col gap-4 text-xs font-serif">
              {searchResults.regions.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-mono uppercase tracking-wider text-amber-600 mb-1 border-l-2 border-amber-600 pl-1.5">
                    Regions
                  </h4>
                  <div className="flex flex-col gap-1.5">
                    {searchResults.regions.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setSearchQuery("");
                          focusOnRegion(r);
                        }}
                        className="w-full text-left p-2 rounded bg-stone-900/50 hover:bg-amber-500/10 border border-amber-500/20 flex items-center justify-between group transition-colors"
                      >
                        <div>
                          <span className="font-serif font-semibold text-stone-200 group-hover:text-amber-400">
                            {r.name}
                          </span>
                          <p className="text-[10px] font-sans text-stone-400">{r.title}</p>
                        </div>
                        <ChevronRight className="w-4.5 h-4.5 text-stone-600 group-hover:text-amber-500 transform group-hover:translate-x-0.5 transition" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.landmarks.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-mono uppercase tracking-wider text-cyan-600 mb-1 border-l-2 border-cyan-800 pl-1.5">
                    Settlements & Landmarks
                  </h4>
                  <div className="flex flex-col gap-1.5 font-serif">
                    {searchResults.landmarks.map((l) => {
                      const region = activeRegions.find((reg) =>
                        reg.landmarks.some((land) => land.id === l.id)
                      );
                      return (
                        <button
                          key={l.id}
                          onClick={() => {
                            setSearchQuery("");
                            if (region) focusOnLandmark(l, region);
                          }}
                          className="w-full text-left p-2 rounded bg-stone-900/50 hover:bg-cyan-950/10 border border-cyan-950/20 flex items-center justify-between group transition-colors"
                        >
                          <div>
                            <span className="font-serif font-semibold text-stone-200 group-hover:text-cyan-400">
                              {l.name}
                            </span>
                            <span className="text-[9px] font-sans text-cyan-500 ml-2 border border-cyan-500/20 px-1 py-0.2 rounded uppercase">
                              {l.type}
                            </span>
                            <p className="text-[10px] font-sans text-stone-400 mt-0.5">
                              {l.shortDesc}
                            </p>
                          </div>
                          <ChevronRight className="w-5 h-5 text-stone-600 group-hover:text-cyan-500 transform group-hover:translate-x-0.5 transition" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {searchResults.champions.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-mono uppercase tracking-wider text-purple-600 mb-1 border-l-2 border-purple-800 pl-1.5 font-serif">
                    Legendary Champions
                  </h4>
                  <div className="flex flex-col gap-1.5">
                    {searchResults.champions.map(({ champion, region }) => (
                      <button
                        key={champion.name}
                        onClick={() => {
                          setSearchQuery("");
                          focusOnRegion(region);
                          setSidebarTab("champions");
                          setSelectedChampion(champion);
                        }}
                        className="w-full text-left p-2 rounded bg-stone-900/50 hover:bg-purple-950/10 border border-purple-950/20 flex items-center justify-between group transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={champion.avatarUrl || "https://picsum.photos/seed/champ/60/60"}
                            alt={champion.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full border border-purple-950 object-cover"
                          />
                          <div>
                            <span className="font-serif font-semibold text-stone-200 group-hover:text-purple-400">
                              {champion.name}
                            </span>
                            <span className="text-[9px] font-mono text-purple-400 ml-2 uppercase">
                              ({champion.role})
                            </span>
                            <p className="text-[10px] font-sans text-stone-400">
                              {champion.title}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-stone-600 group-hover:text-purple-500 transform group-hover:translate-x-0.5 transition" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3D MAP STAGE AREA */}
      <div className="flex-grow h-[calc(100dvh-4rem)] mt-16 relative overflow-hidden flex items-center justify-center">
        {/* LOADING FALLBACK */}
        {!isMapLoaded && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-stone-500 font-mono text-sm bg-stone-950/90 pointer-events-none">
            {!showMapMissing ? (
              <div className="flex flex-col items-center">
                <RefreshCw className="w-10 h-10 mb-4 opacity-70 animate-spin text-amber-500" />
                <p className="text-amber-500/80 animate-pulse tracking-widest uppercase text-xs mt-2">
                  Sculpting 3D Terrain...
                </p>
              </div>
            ) : (
              <>
                <Compass className="w-16 h-16 mb-4 opacity-50" />
                <p>Cartographer's Records Unavailable</p>
                <p className="opacity-60 text-xs mt-2 text-center max-w-md">
                  Make sure velmohr-map.jpg and embers-vale-citadel-map.jpg are inside the public/
                  folder.
                </p>
              </>
            )}
          </div>
        )}

        {/* MAP ACTION CONTROLS */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
          className="absolute top-4 left-4 z-30 flex flex-col gap-2 bg-stone-950/80 border border-amber-500/40 p-1.5 rounded-lg shadow-2xl backdrop-blur-md"
        >
          <button
            onClick={() => setShowTutorial(true)}
            className="w-9 h-9 flex items-center justify-center hover:bg-stone-800 text-amber-500 hover:text-amber-400 rounded-md transition-colors border-b border-amber-500/20"
            title="Map Tutorial"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          <button
            onClick={zoomIn}
            className="w-9 h-9 flex items-center justify-center hover:bg-stone-800 text-amber-500 hover:text-amber-400 rounded-md transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            onClick={zoomOut}
            className="w-9 h-9 flex items-center justify-center hover:bg-stone-800 text-amber-500 hover:text-amber-400 rounded-md transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <button
            onClick={resetZoom}
            className="w-9 h-9 flex items-center justify-center hover:bg-stone-800 text-amber-500 hover:text-amber-400 rounded-md transition-colors border-t border-amber-500/20"
            title="Reset Camera"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </motion.div>

        {/* BORDER TRACER TOOLBAR */}
        {traceMode && (
          <div className="absolute top-4 left-16 z-40 bg-stone-950/95 border border-emerald-500/60 px-4 py-2.5 rounded-lg shadow-2xl flex items-center gap-3 font-mono text-xs backdrop-blur-md">
            <span className="text-emerald-400">Tracing ({tracedPoints.length} pts)</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(tracedPoints));
                playSound("success");
              }}
              className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 rounded"
            >
              Copy Points
            </button>
            <button
              onClick={() => setTracedPoints((prev) => prev.slice(0, -1))}
              className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded"
            >
              Undo
            </button>
            <button
              onClick={() => setTracedPoints([])}
              className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded"
            >
              Clear
            </button>
            <button
              onClick={() => {
                setTraceMode(false);
                setTracedPoints([]);
              }}
              className="text-stone-400 hover:text-red-400 ml-1"
              title="Exit Trace Mode"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* BOTTOM-LEFT BANNER / POI HOVER CARD */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
          className="absolute bottom-4 left-4 z-30 hidden sm:flex bg-stone-950/80 border border-amber-500/40 rounded-md shadow-2xl backdrop-blur-md overflow-hidden transition-all duration-300 pointer-events-none"
        >
          {hoveredLandmark ? (
            <div className="w-80 p-4 relative">
              <div className="flex justify-between items-start border-b border-amber-500/30 pb-2 mb-2">
                <div>
                  <span className="text-[9px] font-mono uppercase text-amber-500 tracking-wider font-bold mb-0.5 block">
                    {hoveredLandmark.type} Ledger
                  </span>
                  <h4 className="text-base font-serif font-bold text-amber-400">
                    {hoveredLandmark.name}
                  </h4>
                </div>
                <span
                  className={`text-[9px] font-mono px-2 py-0.5 rounded border ${
                    hoveredLandmark.threatLevel === "Extreme"
                      ? "bg-red-950/40 border-red-500/80 text-red-400"
                      : hoveredLandmark.threatLevel === "High"
                      ? "bg-orange-950/40 border-orange-500/50 text-orange-400"
                      : hoveredLandmark.threatLevel === "Medium"
                      ? "bg-cyan-950/40 border-cyan-500/50 text-cyan-400"
                      : "bg-emerald-950/40 border-emerald-500/50 text-emerald-400"
                  }`}
                >
                  {hoveredLandmark.threatLevel} Threat
                </span>
              </div>
              <p className="text-sm text-stone-300 leading-relaxed font-serif italic mb-3">
                "{hoveredLandmark.shortDesc}"
              </p>
              <div className="grid grid-cols-2 gap-x-2 gap-y-3 text-[10px] font-mono text-stone-400 pt-3 border-t border-amber-500/20">
                {hoveredLandmark.population && (
                  <div>
                    <span className="text-stone-500 uppercase tracking-wider block mb-0.5">
                      Population
                    </span>
                    <p className="text-stone-300">{hoveredLandmark.population}</p>
                  </div>
                )}
                {hoveredLandmark.ruler && (
                  <div className="col-span-2">
                    <span className="text-stone-500 uppercase tracking-wider block mb-0.5">
                      Ruler/Chief
                    </span>
                    <p className="text-amber-500/90">{hoveredLandmark.ruler}</p>
                  </div>
                )}
              </div>
              <div className="text-[9px] text-stone-500 text-center uppercase font-mono tracking-widest mt-4 pt-2 border-t border-stone-800">
                Click Pin to Read Chronicles
              </div>
            </div>
          ) : (
            <div className="px-5 py-3 flex items-center gap-4">
              <div className="flex flex-col border border-amber-500/40 px-4 py-1.5 rounded relative bg-gradient-to-r from-stone-950 via-stone-900 to-stone-950">
                <div className="absolute top-0 bottom-0 left-0 w-1 bg-amber-500" />
                <div className="absolute top-0 bottom-0 right-0 w-1 bg-amber-500" />
                <span className="font-serif text-amber-400 font-bold tracking-[0.45em] uppercase text-lg select-none">
                  Velmohr
                </span>
              </div>
              <div className="w-14 h-14 relative rounded-full border border-amber-600/30 flex items-center justify-center bg-stone-900 shadow-inner">
                <div className="absolute inset-1 rounded-full border border-dashed border-amber-500/10" />
                <div className="absolute w-1.5 h-1.5 bg-amber-500 rounded-full z-10 shadow shadow-amber-900" />
                <Compass className="w-10 h-10 text-amber-500/80" />
                <span className="absolute -top-3 text-[9px] font-mono font-bold text-amber-500/60 tracking-wider select-none">
                  N
                </span>
                <span className="absolute -bottom-3 text-[9px] font-mono font-bold text-amber-500/60 tracking-wider select-none">
                  S
                </span>
              </div>
            </div>
          )}
        </motion.div>

        {/* 3D THREE.JS TERRAIN CANVAS */}
        <Map3DCanvas
          currentMap={currentMap}
          activeRegions={activeRegions}
          selectedRegion={selectedRegion}
          selectedLandmark={selectedLandmark}
          hoveredRegionId={hoveredRegionId}
          isEnteringMap={isEnteringMap}
          traceMode={traceMode}
          tracedPoints={tracedPoints}
          onAddTracePoint={(pt) => setTracedPoints((prev) => [...prev, pt])}
          onSelectRegion={focusOnRegion}
          onSelectLandmark={focusOnLandmark}
          onHoverRegion={setHoveredRegionId}
          onHoverLandmark={setHoveredLandmark}
          onMouseCoordsChange={setMouseCoords}
          onMapLoadStateChange={setIsMapLoaded}
          playSound={playSound}
          cameraHandleRef={cameraHandleRef}
        />

        {/* MOUSE COORDINATES (BOTTOM RIGHT) */}
        {showCoordinates && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
            className="absolute justify-center bottom-6 md:bottom-4 right-4 z-30 bg-stone-950/90 border border-amber-500/40 px-4 py-2 rounded-md shadow-2xl backdrop-blur-md flex items-center gap-4 font-mono text-xs text-stone-400 pointer-events-none select-none"
          >
            <div className="flex flex-col items-center min-w-[36px]">
              <span className="text-amber-500/70 text-[9px] uppercase tracking-[0.2em] mb-0.5">
                X
              </span>
              <span className="text-amber-100">{mouseCoords.x}</span>
            </div>
            <div className="h-5 w-px bg-amber-500/30"></div>
            <div className="flex flex-col items-center min-w-[36px]">
              <span className="text-amber-500/70 text-[9px] uppercase tracking-[0.2em] mb-0.5">
                Z
              </span>
              <span className="text-amber-100">{mouseCoords.z}</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* DETAILED CHRONICLES & BARD SIDEBAR PANEL */}
      <div
        className={`w-full md:w-[26rem] xl:w-[30rem] h-[65dvh] md:h-[100dvh] bg-stone-950 border-t md:border-t-0 md:border-l border-amber-500/60 flex flex-col z-30 shadow-2xl transition-all duration-300 absolute bottom-0 md:right-0 md:top-0 ${
          isSidebarOpen
            ? "translate-y-0 md:translate-x-0"
            : "translate-y-full md:translate-y-0 md:translate-x-full md:opacity-0"
        }`}
      >
        <div
          id="sidebar-scroll-container"
          className="flex-grow overflow-y-auto flex flex-col scrollbar-thin relative pb-8 md:pb-0 mt-0 md:mt-16"
        >
          <div className="sticky top-0 left-0 right-0 h-11 border-b border-amber-500/20 px-4 md:px-6 flex items-center justify-between text-[11px] font-mono text-stone-400 bg-stone-950/90 backdrop-blur-md z-40 transition-all shrink-0">
            <span className="tracking-widest uppercase flex items-center gap-1.5 text-xs select-none">
              <MapIcon className="w-3.5 h-3.5 text-amber-500" /> Archives Bar
            </span>
            <button
              onClick={() => {
                setIsSidebarOpen(false);
                playSound("click");
              }}
              className="w-8 h-8 flex items-center justify-center hover:bg-stone-800/80 hover:text-red-400 rounded transition-colors"
              title="Close Sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 md:p-6 pb-24 md:pb-6 flex flex-col gap-6">
            {selectedRegion ? (
              <div className="flex flex-col gap-5">
                <button
                  onClick={() => {
                    setSelectedRegion(null);
                    setSelectedLandmark(null);
                    playSound("click");
                  }}
                  className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest uppercase text-stone-400 hover:text-amber-500 transition-colors w-fit group mb-2"
                >
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />{" "}
                  {currentMap === "velmohr" ? "Back to Continent" : "Back to City Overview"}
                </button>

                <div className="relative p-5 rounded-lg border border-amber-500/30 overflow-hidden bg-stone-900 shadow-2xl">
                  <div
                    className={`absolute inset-0 opacity-20 bg-gradient-to-r ${selectedRegion.colors.bgGradient}`}
                  />
                  <div className="relative z-10 flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-mono tracking-widest uppercase text-amber-500">
                        Faction Territory
                      </span>
                      <span className="text-[9px] font-sans font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded">
                        {selectedRegion.faction}
                      </span>
                    </div>
                    <h2 className="text-2xl font-serif text-stone-100 font-bold tracking-wide mt-2">
                      {selectedRegion.name}
                    </h2>
                    <p className="text-xs text-amber-400/80 font-mono italic">
                      {selectedRegion.title}
                    </p>
                  </div>
                </div>

                <div className="flex border-b border-amber-500/30 text-xs font-serif">
                  <button
                    onClick={() => {
                      setSidebarTab("overview");
                      playSound("click");
                    }}
                    className={`flex-1 py-2 text-center border-b-2 font-medium tracking-wide transition-colors ${
                      sidebarTab === "overview"
                        ? "border-amber-500 text-amber-400"
                        : "border-transparent text-stone-400 hover:text-stone-200"
                    }`}
                  >
                    History & Places
                  </button>
                  <button
                    onClick={() => {
                      setSidebarTab("champions");
                      playSound("click");
                    }}
                    className={`flex-1 py-2 text-center border-b-2 font-medium tracking-wide transition-colors ${
                      sidebarTab === "champions"
                        ? "border-amber-500 text-amber-400"
                        : "border-transparent text-stone-400 hover:text-stone-200"
                    }`}
                  >
                    Champions ({selectedRegion.champions.length})
                  </button>
                  <button
                    onClick={() => {
                      setSidebarTab("bard");
                      playSound("click");
                    }}
                    className={`flex-1 py-2 text-center border-b-2 font-medium tracking-wide transition-colors ${
                      sidebarTab === "bard"
                        ? "border-amber-500 text-amber-400"
                        : "border-transparent text-stone-400 hover:text-stone-200"
                    }`}
                  >
                    Lore Bard AI
                  </button>
                </div>

                {sidebarTab === "overview" && (
                  <div className="flex flex-col gap-5 font-serif">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-amber-500 mb-2 font-serif">
                        Geographical Annals
                      </h3>
                      <p className="text-xs text-stone-300 leading-relaxed text-justify indent-4">
                        {selectedRegion.detailedLore}
                      </p>
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-500 mb-3 border-b border-amber-500/10 pb-1.5 font-serif">
                        Points of Interest
                      </h3>
                      <div className="flex flex-col gap-3">
                        {selectedRegion.landmarks.map((land) => (
                          <div
                            key={land.id}
                            id={`landmark-${land.id}`}
                            onClick={() => focusOnLandmark(land, selectedRegion)}
                            className={`p-3.5 rounded-lg border transition-all cursor-pointer ${
                              selectedLandmark?.id === land.id
                                ? "bg-amber-500/10 border-amber-500/60"
                                : "bg-stone-900/60 border-amber-500/10 hover:border-amber-500/40"
                            }`}
                          >
                            <div className="flex justify-between items-start mb-1.5">
                              <h4 className="text-xs font-bold text-stone-100 flex items-center gap-1.5">
                                {land.type === "city" && (
                                  <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
                                )}
                                {land.type === "natural" && (
                                  <TreePine className="w-3.5 h-3.5 text-emerald-500" />
                                )}
                                {land.type === "building" && (
                                  <Shield className="w-3.5 h-3.5 text-amber-500" />
                                )}
                                {land.type === "ruins" && (
                                  <Cloud className="w-3.5 h-3.5 text-purple-500" />
                                )}
                                {land.type === "kingdom" && (
                                  <Crown className="w-3.5 h-3.5 text-yellow-500" />
                                )}
                                {land.name}
                              </h4>
                              <span className="text-[8px] font-mono text-amber-500 uppercase border border-amber-500/20 px-1 py-0.2 rounded-sm bg-amber-500/10">
                                {land.type}
                              </span>
                            </div>

                            <p className="text-[11px] text-stone-300 mb-2 leading-relaxed">
                              {land.lore}
                            </p>

                            <div className="flex flex-col gap-1.5 border-t border-amber-500/10 pt-2 text-[10px] font-mono text-stone-400">
                              {land.population && (
                                <div className="flex justify-between">
                                  <span className="text-stone-500">POPULATION DENSITY:</span>
                                  <span>{land.population}</span>
                                </div>
                              )}
                              {land.ruler && (
                                <div className="flex justify-between">
                                  <span className="text-stone-500">SOVEREIGN RULER:</span>
                                  <span className="text-amber-500/80">{land.ruler}</span>
                                </div>
                              )}
                            </div>

                            {land.secrets && land.secrets.length > 0 && (
                              <div className="mt-3.5 bg-stone-950/50 p-2 border-l border-amber-500/40 rounded">
                                <span className="text-[9px] font-mono uppercase text-amber-500/80 flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 text-amber-500" /> Hidden Secrets &
                                  Rumors
                                </span>
                                <ul className="list-disc pl-3 text-[10px] text-stone-400 mt-1 leading-relaxed gap-1 flex flex-col">
                                  {land.secrets.map((sec, i) => (
                                    <li key={i}>{sec}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {land.id === "embers_vale" && currentMap === "velmohr" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  enterCityMap(land);
                                }}
                                className="w-full mt-3 flex items-center justify-center gap-2 py-2 px-3 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 rounded transition-colors text-[10px] font-mono uppercase tracking-wider text-amber-400 hover:text-amber-300"
                              >
                                <MapIcon className="w-4 h-4" /> Enter City Map
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-500 mb-3 font-serif">
                        Historical Timelines
                      </h3>
                      <div className="flex flex-col gap-2 font-serif">
                        {selectedRegion.history.map((hist, i) => (
                          <div
                            key={i}
                            className="flex gap-3 text-xs border-l border-amber-500/40 pl-3 pt-0.5 pb-2 relative"
                          >
                            <div className="absolute w-2 h-2 rounded-full bg-amber-600 -left-1 top-2" />
                            <span className="font-mono text-amber-500 font-bold tracking-wider select-none">
                              {hist.year}
                            </span>
                            <span className="text-stone-300 leading-relaxed text-[11px]">
                              {hist.event}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {sidebarTab === "champions" && (
                  <div className="flex flex-col gap-5">
                    {selectedRegion.champions.length === 0 ? (
                      <p className="text-stone-500 text-xs italic text-center py-6">
                        No records of heroic champions exist for this region.
                      </p>
                    ) : (
                      <>
                        <div className="flex gap-2 border-b border-amber-500/10 pb-3 h-16 overflow-x-auto overflow-y-hidden">
                          {selectedRegion.champions.map((champ) => (
                            <button
                              key={champ.name}
                              onClick={() => {
                                setSelectedChampion(champ);
                                playSound("click");
                              }}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-serif whitespace-nowrap transition-all ${
                                selectedChampion?.name === champ.name
                                  ? "bg-amber-500/10 border-amber-500 text-amber-400"
                                  : "bg-stone-900/50 border-amber-500/20 text-stone-400 hover:text-stone-200"
                              }`}
                            >
                              <img
                                src={champ.avatarUrl || "https://picsum.photos/seed/avatar/60/60"}
                                alt={champ.name}
                                referrerPolicy="no-referrer"
                                className="w-5 h-5 rounded-full object-cover border border-amber-500/30"
                              />
                              <span>{champ.name}</span>
                            </button>
                          ))}
                        </div>

                        {selectedChampion && (
                          <div className="p-4 bg-stone-900/40 border border-amber-500/20 rounded-lg flex flex-col gap-4">
                            <div className="flex items-center gap-3.5 pb-3 border-b border-amber-500/10">
                              <img
                                src={
                                  selectedChampion.avatarUrl ||
                                  "https://picsum.photos/seed/profile/80/80"
                                }
                                alt={selectedChampion.name}
                                referrerPolicy="no-referrer"
                                className="w-16 h-16 rounded-lg object-cover border border-amber-500/50 shadow-lg shadow-amber-950/20"
                              />
                              <div>
                                <span className="text-[10px] font-mono uppercase bg-purple-950/45 text-purple-400 border border-purple-800/20 px-1.5 py-0.5 rounded-md">
                                  {selectedChampion.role}
                                </span>
                                <h3 className="text-lg font-serif font-bold text-stone-100 mt-1">
                                  {selectedChampion.name}
                                </h3>
                                <p className="text-xs text-stone-400 font-serif italic">
                                  "{selectedChampion.title}"
                                </p>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-[10px] font-mono uppercase text-amber-500 tracking-wider mb-1">
                                Champion Background
                              </h4>
                              <p className="text-xs text-stone-300 leading-relaxed font-serif text-justify">
                                {selectedChampion.lore}
                              </p>
                            </div>

                            <div>
                              <h4 className="text-[10px] font-mono uppercase text-amber-500 tracking-wider mb-2">
                                Signature Abilities
                              </h4>
                              <div className="flex flex-col gap-3">
                                {selectedChampion.abilities.map((ab, i) => (
                                  <div
                                    key={i}
                                    className="p-2.5 bg-stone-950/60 rounded border border-amber-500/10 flex items-start gap-2"
                                  >
                                    <div className="w-7 h-7 shrink-0 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                                      {ab.icon === "Flame" && (
                                        <Flame className="w-4 h-4 text-red-500" />
                                      )}
                                      {ab.icon === "Music" && (
                                        <Volume2 className="w-4 h-4 text-amber-500" />
                                      )}
                                      {ab.icon === "ShieldAlert" && (
                                        <Shield className="w-4 h-4 text-orange-500" />
                                      )}
                                      {ab.icon === "Shield" && (
                                        <Shield className="w-4 h-4 text-blue-500" />
                                      )}
                                      {ab.icon === "Sparkles" && (
                                        <Sparkles className="w-4 h-4 text-purple-500" />
                                      )}
                                      {ab.icon === "Sun" && (
                                        <Sparkles className="w-4 h-4 text-yellow-500" />
                                      )}
                                      {ab.icon === "ArrowUpRight" && (
                                        <Swords className="w-4 h-4 text-emerald-500" />
                                      )}
                                      {ab.icon === "TreePine" && (
                                        <TreePine className="w-4 h-4 text-teal-400" />
                                      )}
                                      {ab.icon === "Ghost" && (
                                        <Sparkles className="w-4 h-4 text-stone-400" />
                                      )}
                                      {ab.icon === "Wind" && (
                                        <Compass className="w-4 h-4 text-sky-400" />
                                      )}
                                      {ab.icon === "Swords" && (
                                        <Swords className="w-4 h-4 text-amber-500" />
                                      )}
                                      {ab.icon === "Droplets" && (
                                        <Compass className="w-4 h-4 text-cyan-400" />
                                      )}
                                      {ab.icon === "Wrench" && (
                                        <Shield className="w-4 h-4 text-amber-600" />
                                      )}
                                      {ab.icon === "Bomb" && (
                                        <Flame className="w-4 h-4 text-red-600" />
                                      )}
                                      {ab.icon === "Zap" && (
                                        <Sparkles className="w-4 h-4 text-purple-400" />
                                      )}
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-sans font-bold text-stone-200">
                                        {ab.name}
                                      </span>
                                      <p className="text-[10px] text-stone-400 leading-relaxed font-sans mt-0.5">
                                        {ab.desc}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {sidebarTab === "bard" && (
                  <div className="flex flex-col gap-4 font-serif">
                    <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-md">
                      <h3 className="text-xs font-serif font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                        <Compass className="w-4 h-4" /> Summon the Lore Bard
                      </h3>
                      <p className="text-[11px] text-stone-400 font-sans mt-1 leading-relaxed">
                        Converse directly with a legendary bard of Velmohr. Request a saga,
                        tragedy, battle anthem, or local legend about{" "}
                        <strong>{selectedRegion.name}</strong> on the fly!
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 font-serif">
                      <div>
                        <label className="text-[10px] font-mono text-stone-500 block mb-1">
                          CHRONICLE THEME
                        </label>
                        <select
                          value={bardTheme}
                          onChange={(e) => setBardTheme(e.target.value)}
                          className="w-full bg-stone-900 border border-amber-500/30 text-xs px-3 py-2 rounded focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/20"
                        >
                          <option value="Glory and Myth">Glory and Myth</option>
                          <option value="Dark Tragedy">Dark Tragedy and Betrayal</option>
                          <option value="Ancient Magical Sagas">Ancient Magical Sagas</option>
                          <option value="Humorous Tavern Gests">Humorous Tavern Gests</option>
                          <option value="The Rise of a Champion">The Rise of a Champion</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-mono text-stone-500 block mb-1">
                          ASK THE BARD A SPECIFIC QUESTION (OPTIONAL)
                        </label>
                        <textarea
                          rows={3}
                          placeholder="e.g. Tell me how Mount Solmur was created, or ask about Seraphina's loom..."
                          value={bardPrompt}
                          onChange={(e) => setBardPrompt(e.target.value)}
                          className="w-full bg-stone-900 border border-amber-500/30 text-xs px-3 py-2 rounded focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/20 placeholder-stone-600 text-stone-200 mt-1 leading-relaxed"
                        />
                      </div>

                      <button
                        onClick={askTheLoreBard}
                        disabled={isBardLoading}
                        id="bard-summon-btn"
                        className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-stone-950 font-serif font-bold py-2.5 px-4 rounded shadow-lg text-sm tracking-wide disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-1.5"
                      >
                        {isBardLoading ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin text-stone-950" />
                            <span>Weaving Chronicle Sagas...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-stone-950" />
                            <span>Summon Chronicles</span>
                          </>
                        )}
                      </button>
                    </div>

                    {(isBardLoading || bardStory) && (
                      <div className="p-4 rounded-lg bg-stone-900 border border-amber-500/40 relative min-h-[10rem] flex items-center justify-center shadow-inner">
                        {isBardLoading ? (
                          <div className="text-center text-stone-500 text-xs py-10">
                            <Compass className="w-8 h-8 mx-auto mb-2 text-amber-500/40 animate-spin" />
                            <span>
                              "Gather close to the hearth, travelers... let the stars align for our
                              saga."
                            </span>
                          </div>
                        ) : (
                          <div className="font-serif leading-relaxed text-xs text-stone-300 relative text-justify pr-2 border-l-2 border-amber-500/30 pl-3">
                            {bardStory.split("\n\n").map((para, i) => (
                              <p key={i} className="mb-3">
                                {para}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                <div className="text-center py-4 border-b border-amber-500/40 pb-5">
                  <h3 className="font-serif text-amber-400 font-bold tracking-widest text-[11px] uppercase">
                    {currentMap === "velmohr" ? "Chronicle Archive Index" : "City Registry"}
                  </h3>
                  <h2 className="text-3xl font-serif font-bold text-stone-200 mt-2 select-none">
                    {currentMap === "velmohr" ? "Continent of Velmohr" : "City of Ember's Vale"}
                  </h2>
                  <p className="text-xs text-stone-400 mt-2 leading-relaxed">
                    {currentMap === "velmohr"
                      ? "Scroll to zoom in and tilt across the 3D peaks of Velmohr. Smaller territorial borders reveal themselves as you descend."
                      : "Explore the districts of Ember's Vale or select a pin to inspect local lore."}
                  </p>
                </div>

                <div className="p-4 bg-stone-900/40 border border-amber-500/10 rounded-lg">
                  <h3 className="text-xs font-serif font-bold text-amber-500 tracking-wider uppercase mb-3 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-amber-500" /> Quick Jump
                  </h3>

                  {currentMap === "velmohr" ? (
                    <>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-2 mt-2">
                        Regions
                      </h4>
                      <div className="flex flex-col gap-2 font-sans border-l border-amber-500/20 ml-1 pl-2 mb-4">
                        {activeRegions
                          .filter((r) => ["sunrock", "almeria", "ohryen", "westfell"].includes(r.id))
                          .map((r) => (
                            <button
                              key={r.id}
                              onClick={() => quickJumpToRegion(r.id)}
                              className="text-left py-2.5 px-3 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 rounded transition-all text-stone-300 hover:text-amber-400 group flex items-center justify-between shadow-sm shadow-black/20"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-1.5 h-1.5 rounded-full bg-amber-500/50 group-hover:scale-150 transition-transform"></div>
                                <span className="text-sm font-semibold tracking-wide uppercase font-serif text-stone-200 group-hover:text-amber-400">
                                  {r.name}
                                </span>
                              </div>
                            </button>
                          ))}
                      </div>

                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-2 mt-4">
                        Outlying Territories
                      </h4>
                      <div className="flex flex-col gap-2 font-sans border-l border-amber-500/20 ml-1 pl-2">
                        {activeRegions
                          .filter(
                            (r) => !["sunrock", "almeria", "ohryen", "westfell"].includes(r.id)
                          )
                          .map((r) => (
                            <button
                              key={r.id}
                              onClick={() => quickJumpToRegion(r.id)}
                              className="text-left py-2.5 px-3 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 rounded transition-all text-stone-300 hover:text-amber-400 group flex items-center justify-between shadow-sm shadow-black/20"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-1.5 h-1.5 rounded-full bg-cyan-500/50 group-hover:scale-150 transition-transform"></div>
                                <span className="text-sm font-semibold tracking-wide uppercase font-serif text-stone-200 group-hover:text-cyan-400">
                                  {r.name}
                                </span>
                              </div>
                            </button>
                          ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-2 mt-2">
                        Districts
                      </h4>
                      <div className="flex flex-col gap-2 font-sans border-l border-amber-500/20 ml-1 pl-2 mb-4">
                        {activeRegions.map((r) => (
                          <button
                            key={r.id}
                            onClick={() => quickJumpToRegion(r.id)}
                            className="text-left py-2.5 px-3 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 rounded transition-all text-stone-300 hover:text-amber-400 group flex items-center justify-between shadow-sm shadow-black/20"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-1.5 h-1.5 rounded-full bg-amber-500/50 group-hover:scale-150 transition-transform"></div>
                              <span className="text-sm font-semibold tracking-wide uppercase font-serif text-stone-200 group-hover:text-amber-400">
                                {r.name}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="p-4 bg-stone-900/40 border border-amber-500/10 rounded-lg">
                  <h3 className="text-xs font-serif font-bold text-amber-500 tracking-wider uppercase mb-3 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-amber-500" /> Chronicler Year-Annals
                  </h3>
                  <div className="flex flex-col gap-3 font-serif">
                    {(currentMap === "velmohr" ? VELMOHR_HISTORY : EMBERS_VALE_HISTORY).map(
                      (hist) => (
                        <div key={hist.year} className="flex gap-3 text-xs leading-relaxed">
                          <span className="font-mono text-amber-500 font-bold text-[10px] w-20 shrink-0 border-r border-amber-500/20 pr-2 select-none">
                            {hist.year}
                          </span>
                          <p className="text-stone-300 text-[11px]">{hist.event}</p>
                        </div>
                      )
                    )}
                  </div>
                </div>

                <div className="p-4 border border-amber-500/20 bg-amber-500/10 rounded-lg flex gap-3 text-xs leading-relaxed mt-2 items-center font-serif">
                  <Info className="w-5 h-5 text-amber-500 shrink-0" />
                  <p className="text-[11px] text-stone-400 leading-relaxed font-sans mt-0.5">
                    <strong>Chronicle Guide:</strong>{" "}
                    {currentMap === "velmohr"
                      ? "Regions on the left (Westfell, Almeria) hold volatile fire elementals and starry groves, while the south (Ohryen, Sunrock) are kingdoms of woodcraft alchemists and forged dreadnoughts."
                      : "Explore the districts of Ember's Vale and click any pin to inspect local lore."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FLOAT CONSOLE RE-OPEN BUTTON */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="absolute right-4 top-20 z-40 bg-stone-950 border border-amber-500/80 p-3 rounded-full hover:bg-stone-900 text-amber-500 hover:text-amber-400 shadow-2xl animate-bounce"
          title="Open Chronicles Archives Library"
        >
          <BookOpen className="w-6 h-6" />
        </button>
      )}

      {/* TUTORIAL MODAL */}
      {showTutorial && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-stone-950/80 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-stone-900 border border-amber-500/50 rounded-lg shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between p-4 border-b border-amber-500/20 bg-stone-950/50">
              <h3 className="font-serif text-lg text-amber-500 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-amber-500" />
                Navigator's Guide
              </h3>
              <button
                onClick={() => setShowTutorial(false)}
                className="text-stone-400 hover:text-amber-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 font-sans space-y-4 text-stone-300 text-sm">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 p-1.5 bg-stone-950 rounded text-amber-500 border border-amber-500/20">
                  <Crosshair className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-mono text-xs uppercase text-amber-600 tracking-widest mb-1">
                    3D Navigation
                  </h4>
                  <p className="opacity-80">
                    Click and drag anywhere on the terrain to pan. Scroll to zoom in and tilt the
                    camera over the mountains, revealing smaller regional and local borders as you
                    descend.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 p-1.5 bg-stone-950 rounded text-amber-500 border border-amber-500/20">
                  <Crown className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-mono text-xs uppercase text-amber-600 tracking-widest mb-1">
                    City Map Exploration
                  </h4>
                  <p className="opacity-80">
                    Ember's Vale has its own dedicated city map! Click the "Ember's Vale" pin on
                    the world map and select "Enter City Map" in the sidebar to dive in.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-amber-500/20 bg-stone-950/30 flex justify-end">
              <button
                onClick={() => setShowTutorial(false)}
                className="px-6 py-2 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border border-amber-500/50 rounded font-mono text-xs tracking-widest uppercase transition-colors"
              >
                Understood
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}