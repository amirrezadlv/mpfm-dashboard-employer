import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MpfmRow } from "./types";
import {
  addOperationalEvent,
  computeWindowCumulatives,
  filterRowsByWindow,
  type TimeWindowMinutes,
  loadSavedEvents,
  loadSavedWellMeta,
  parseMonitorUrlParams,
  removeOperationalEvent,
  saveEvents,
  saveWellMeta,
  type OperationalEvent,
  type WellMetadata,
} from "./lib/employerConfig";
import {
  loadExcelFile,
  loadGoogleSheet,
  loadSampleDataset,
} from "./lib/ingest";
import { DEFAULT_LIVE_SHEET_ID } from "./lib/presets";
import type { UnitSystem } from "./lib/units";
import { MonitorHeader } from "./components/MonitorHeader";
import { ReadoutPanel } from "./components/ReadoutPanel";
import { HeroTrendChart } from "./components/HeroTrendChart";
import { EventsAndSummaryStrip } from "./components/EventsAndSummaryStrip";
import { SettingsModal } from "./components/SettingsModal";

const POLL_INTERVAL_MS = 30_000;

export function App() {
  const initialUrl = useMemo(
    () =>
      parseMonitorUrlParams(
        typeof window !== "undefined" ? window.location.search : ""
      ),
    []
  );

  const [wellMeta, setWellMeta] = useState<WellMetadata>(() =>
    initialUrl.kioskLocked
      ? initialUrl.wellMeta
      : loadSavedWellMeta(initialUrl.wellMeta)
  );
  const [sheetId, setSheetId] = useState<string>(initialUrl.sheetId || DEFAULT_LIVE_SHEET_ID);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(initialUrl.unitSystem);
  const [timeWindow, setTimeWindow] = useState<TimeWindowMinutes>(null);
  const [darkMode, setDarkMode] = useState<boolean>(initialUrl.darkMode);
  const [showGvf, setShowGvf] = useState<boolean>(initialUrl.showGvf);
  const [showEventsStrip, setShowEventsStrip] = useState<boolean>(true);
  const [events, setEvents] = useState<OperationalEvent[]>(() => loadSavedEvents());
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const [rows, setRows] = useState<MpfmRow[]>([]);
  const [sourceLabel, setSourceLabel] = useState<string>("Connecting to Live Telemetry…");
  const [isLiveSheet, setIsLiveSheet] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const rowsRef = useRef<MpfmRow[]>(rows);
  rowsRef.current = rows;

  // Apply Tailwind dark class cleanly
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const fetchLiveSheet = useCallback(async (targetUrlOrId: string, silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await loadGoogleSheet(targetUrlOrId);
      if (res.rows.length > 0) {
        setRows(res.rows);
        setSourceLabel(res.meta.label);
        setIsLiveSheet(true);
        setIsReconnecting(false);
        setLastUpdated(new Date());
      }
    } catch {
      // Never wipe a live wall monitor on transient offshore network hiccups
      if (rowsRef.current.length === 0) {
        const sample = loadSampleDataset();
        setRows(sample.rows);
        setSourceLabel("Internal Sample Dataset (offline fallback)");
        setIsLiveSheet(false);
        setIsReconnecting(false);
        setLastUpdated(new Date());
      } else {
        setIsReconnecting(true);
      }
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  }, []);

  // Initial load on mount
  useEffect(() => {
    void fetchLiveSheet(sheetId, false);
  }, [fetchLiveSheet, sheetId]);

  // Resilient 30-second live auto-refresh
  useEffect(() => {
    if (!isLiveSheet) return;
    const id = window.setInterval(() => {
      void fetchLiveSheet(sheetId, true);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [fetchLiveSheet, isLiveSheet, sheetId]);

  const handleSaveWellMeta = (next: WellMetadata) => {
    setWellMeta(next);
    saveWellMeta(next);
  };

  const handleConnectSheet = (urlOrId: string) => {
    const clean = urlOrId.trim();
    if (!clean) return;
    setSheetId(clean);
    setIsLiveSheet(true);
    void fetchLiveSheet(clean, false);
  };

  const handleLoadSample = () => {
    const sample = loadSampleDataset();
    setRows(sample.rows);
    setSourceLabel(sample.meta.label);
    setIsLiveSheet(false);
    setIsReconnecting(false);
    setLastUpdated(new Date());
  };

  const handleUploadFile = async (file: File) => {
    try {
      const res = await loadExcelFile(file);
      if (res.rows.length > 0) {
        setRows(res.rows);
        setSourceLabel(res.meta.label);
        setIsLiveSheet(false);
        setIsReconnecting(false);
        setLastUpdated(new Date());
      }
    } catch {
      // Keep current display intact on invalid file
    }
  };

  const handleAddEvent = (ev: Omit<OperationalEvent, "id">) => {
    const next = addOperationalEvent(events, ev);
    setEvents(next);
    saveEvents(next);
  };

  const handleRemoveEvent = (id: string) => {
    const next = removeOperationalEvent(events, id);
    setEvents(next);
    saveEvents(next);
  };

  const filteredRows = useMemo(
    () => filterRowsByWindow(rows, timeWindow),
    [rows, timeWindow]
  );

  const cumulatives = useMemo(
    () => computeWindowCumulatives(filteredRows, unitSystem),
    [filteredRows, unitSystem]
  );

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#e4e7ec] dark:bg-[#181d23] text-[#102a43] dark:text-slate-100">
      <MonitorHeader
        wellMeta={wellMeta}
        sourceLabel={sourceLabel}
        isLiveSheet={isLiveSheet}
        isReconnecting={isReconnecting}
        lastUpdated={lastUpdated}
        unitSystem={unitSystem}
        onUnitSystemChange={setUnitSystem}
        timeWindow={timeWindow}
        onTimeWindowChange={setTimeWindow}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        kioskLocked={initialUrl.kioskLocked}
        onOpenSettings={() => setSettingsOpen(true)}
        onManualRefresh={() => void fetchLiveSheet(sheetId, false)}
        isRefreshing={isRefreshing}
      />

      {/* Main Zero-Scroll Projection Workspace */}
      <main className="flex-1 min-h-0 p-2.5 flex flex-col gap-2.5 overflow-hidden">
        <div className="flex-1 min-h-0 grid grid-cols-12 gap-2.5">
          {/* Left: High-Contrast Live Readouts (~28-30% width) */}
          <div className="col-span-12 md:col-span-4 lg:col-span-3 min-h-0">
            <ReadoutPanel
              rows={filteredRows}
              unitSystem={unitSystem}
              wellMeta={wellMeta}
              showGvf={showGvf}
            />
          </div>

          {/* Right: Hero Multi-Axis Trend Chart (~70-72% width) */}
          <div className="col-span-12 md:col-span-8 lg:col-span-9 min-h-0">
            <HeroTrendChart
              rows={filteredRows}
              unitSystem={unitSystem}
              darkMode={darkMode}
              wellTitle={`${wellMeta.field} · ${wellMeta.well}`}
            />
          </div>
        </div>

        {/* Bottom Compact Cumulative & Operational Events Strip */}
        {showEventsStrip && (
          <EventsAndSummaryStrip cumulatives={cumulatives} events={events} />
        )}
      </main>

      {!initialUrl.kioskLocked && (
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          wellMeta={wellMeta}
          onSaveWellMeta={handleSaveWellMeta}
          sheetId={sheetId}
          onConnectSheet={handleConnectSheet}
          onLoadSample={handleLoadSample}
          onUploadFile={(f) => void handleUploadFile(f)}
          showGvf={showGvf}
          onToggleShowGvf={() => setShowGvf((v) => !v)}
          showEventsStrip={showEventsStrip}
          onToggleEventsStrip={() => setShowEventsStrip((v) => !v)}
          events={events}
          onAddEvent={handleAddEvent}
          onRemoveEvent={handleRemoveEvent}
          unitSystem={unitSystem}
          darkMode={darkMode}
        />
      )}
    </div>
  );
}

export default App;
