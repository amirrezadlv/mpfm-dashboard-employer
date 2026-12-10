import React, { useEffect, useState } from "react";
import {
  Activity,
  Maximize2,
  Minimize2,
  Moon,
  RefreshCw,
  Settings,
  Sun,
} from "lucide-react";
import type { WellMetadata } from "../lib/employerConfig";
import type { TimeWindowMinutes } from "../lib/employerConfig";
import type { UnitSystem } from "../lib/units";

interface MonitorHeaderProps {
  wellMeta: WellMetadata;
  sourceLabel: string;
  isLiveSheet: boolean;
  isReconnecting: boolean;
  lastUpdated: Date | null;
  unitSystem: UnitSystem;
  onUnitSystemChange: (u: UnitSystem) => void;
  timeWindow: TimeWindowMinutes;
  onTimeWindowChange: (w: TimeWindowMinutes) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  kioskLocked: boolean;
  onOpenSettings: () => void;
  onManualRefresh: () => void;
  isRefreshing: boolean;
}

const WINDOWS: { label: string; value: TimeWindowMinutes }[] = [
  { label: "1h", value: 60 },
  { label: "6h", value: 360 },
  { label: "24h", value: 1440 },
  { label: "All", value: null },
];

const UNITS: { label: string; value: UnitSystem }[] = [
  { label: "Field", value: "oilfield" },
  { label: "Mixed", value: "mixed" },
  { label: "SI", value: "si" },
];

export const MonitorHeader: React.FC<MonitorHeaderProps> = ({
  wellMeta,
  sourceLabel,
  isLiveSheet,
  isReconnecting,
  lastUpdated,
  unitSystem,
  onUnitSystemChange,
  timeWindow,
  onTimeWindowChange,
  darkMode,
  onToggleDark,
  kioskLocked,
  onOpenSettings,
  onManualRefresh,
  isRefreshing,
}) => {
  const [nowClock, setNowClock] = useState<string>(() =>
    new Date().toLocaleTimeString("en-GB", { hour12: false })
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowClock(new Date().toLocaleTimeString("en-GB", { hour12: false }));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <header className="shrink-0 h-13 bg-[#2b3440] text-slate-100 border-b border-[#3e4c59] px-3.5 flex items-center justify-between gap-3 select-none">
      {/* Left: Brand & Well Identification */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded bg-[#1b7f4c] flex items-center justify-center shadow-sm">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-[12.5px] font-bold tracking-wide text-white uppercase">
              Asmary Field Services
            </div>
            <div className="text-[10.5px] text-slate-300 tracking-wider uppercase">
              Live Well-Test Monitor
            </div>
          </div>
        </div>

        <div className="h-6 w-px bg-[#475569] hidden sm:block" />

        {/* Well Metadata Badges */}
        <div className="hidden md:flex items-center gap-2 text-[12px] truncate">
          <span className="px-2 py-0.5 rounded bg-[#1f2731] border border-[#3e4c59] text-slate-100 font-semibold">
            {wellMeta.client}
          </span>
          <span className="text-slate-300">
            Field: <strong className="text-white">{wellMeta.field}</strong>
          </span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-300">
            Well: <strong className="text-emerald-300">{wellMeta.well}</strong>
          </span>
          <span className="text-slate-500 hidden lg:inline">·</span>
          <span className="text-slate-300 hidden lg:inline">
            Zone: <strong className="text-white">{wellMeta.zone}</strong>
          </span>
          <span className="text-slate-500 hidden xl:inline">·</span>
          <span className="text-slate-300 hidden xl:inline">
            {wellMeta.testType}
          </span>
        </div>
      </div>

      {/* Right: Live Pill, Window, Units, Clock, Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Status Indicator */}
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1f2731] border border-[#3e4c59] text-[12px]"
          title={sourceLabel}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isReconnecting
                ? "bg-amber-400 animate-pulse"
                : isLiveSheet
                  ? "bg-emerald-400 animate-pulse-slow"
                  : "bg-sky-400"
            }`}
          />
          <span className="font-semibold tracking-wide text-slate-100">
            {isReconnecting ? "RECONNECTING" : isLiveSheet ? "LIVE" : "SAMPLE"}
          </span>
          {lastUpdated && (
            <span className="text-slate-300 font-mono tabular-nums hidden xl:inline">
              · {lastUpdated.toLocaleTimeString("en-GB", { hour12: false })}
            </span>
          )}
        </div>

        {/* Time Window Selector */}
        <div className="hidden sm:flex items-center rounded bg-[#1f2731] border border-[#3e4c59] p-0.5 text-[12px]">
          {WINDOWS.map((w) => (
            <button
              key={w.label}
              onClick={() => onTimeWindowChange(w.value)}
              className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                timeWindow === w.value
                  ? "bg-[#3e4c59] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        {/* Unit System Selector */}
        <div className="flex items-center rounded bg-[#1f2731] border border-[#3e4c59] p-0.5 text-[12px]">
          {UNITS.map((u) => (
            <button
              key={u.value}
              onClick={() => onUnitSystemChange(u.value)}
              className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                unitSystem === u.value
                  ? "bg-[#3e4c59] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {u.label}
            </button>
          ))}
        </div>

        {/* Live Clock */}
        <div className="hidden lg:block font-mono tabular-nums text-[13px] font-semibold text-slate-100 px-2.5 py-0.5 rounded bg-[#1f2731] border border-[#3e4c59]">
          {nowClock}
        </div>

        {/* Manual Refresh */}
        {isLiveSheet && (
          <button
            onClick={onManualRefresh}
            title="Refresh live telemetry now"
            className="p-1.5 rounded bg-[#1f2731] border border-[#3e4c59] text-slate-300 hover:text-white hover:bg-[#3e4c59] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
        )}

        {/* Theme Toggle */}
        <button
          onClick={onToggleDark}
          title={darkMode ? "Switch to Light Precision Gray" : "Switch to Control-Room Charcoal"}
          className="p-1.5 rounded bg-[#1f2731] border border-[#3e4c59] text-slate-300 hover:text-white hover:bg-[#3e4c59] transition-colors"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        {/* Fullscreen Toggle */}
        <button
          onClick={toggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Wall Monitor"}
          className="p-1.5 rounded bg-[#1f2731] border border-[#3e4c59] text-slate-300 hover:text-white hover:bg-[#3e4c59] transition-colors"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Discreet Operator Settings Gear (Hidden in Kiosk Lock mode) */}
        {!kioskLocked && (
          <button
            onClick={onOpenSettings}
            title="Operator Monitor Setup & Kiosk Link"
            className="p-1.5 rounded bg-[#1f2731] border border-[#3e4c59] text-slate-300 hover:text-white hover:bg-[#3e4c59] transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </header>
  );
};
