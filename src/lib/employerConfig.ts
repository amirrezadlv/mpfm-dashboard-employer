/**
 * Configuration, URL-driven kiosk lock, and window cumulative helpers
 * for the Asmary Field Services Live Well-Test Monitor (Employer Edition v2.0).
 *
 * Created by Amirreza Dalvand | Asmary Field Services
 */
import type { MpfmRow } from "../types";
import { integrateDailyRate } from "./kpi";
import { DEFAULT_LIVE_SHEET_ID } from "./presets";
import type { UnitSystem } from "./units";

export interface WellMetadata {
  client: string;
  field: string;
  well: string;
  zone: string;
  testType: string;
  chokeSize: string;
}

export type EventCategory = "CHOKE" | "SAMPLE" | "FLOW" | "NOTE";

export interface OperationalEvent {
  id: string;
  timestamp: string;
  type: EventCategory;
  choke: string;
  remark: string;
}

export interface MonitorUrlConfig {
  sheetId: string;
  wellMeta: WellMetadata;
  kioskLocked: boolean;
  unitSystem: UnitSystem;
  darkMode: boolean;
  showGvf: boolean;
}

export interface CumulativeSummary {
  oil: { value: number; unit: string };
  gas: { value: number; unit: string };
  water: { value: number; unit: string };
  durationHours: number;
}

export const DEFAULT_WELL_META: WellMetadata = {
  client: "Client Operations",
  field: "Offshore Field",
  well: "WELL-01",
  zone: "Main Reservoir",
  testType: "Production Well Test",
  chokeSize: "56/64",
};

const WELL_META_STORAGE_KEY = "asmary_employer_well_meta_v1";
const EVENTS_STORAGE_KEY = "asmary_employer_events_v1";

export function parseMonitorUrlParams(search: string): MonitorUrlConfig {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const rawUnits = (params.get("units") || "").toLowerCase();
  const unitSystem: UnitSystem =
    rawUnits === "si" ? "si" : rawUnits === "mixed" ? "mixed" : "oilfield";

  return {
    sheetId: (params.get("sheet") || "").trim() || DEFAULT_LIVE_SHEET_ID,
    wellMeta: {
      client: params.get("client")?.trim() || DEFAULT_WELL_META.client,
      field: params.get("field")?.trim() || DEFAULT_WELL_META.field,
      well: params.get("well")?.trim() || DEFAULT_WELL_META.well,
      zone: params.get("zone")?.trim() || DEFAULT_WELL_META.zone,
      testType: params.get("testType")?.trim() || DEFAULT_WELL_META.testType,
      chokeSize: params.get("choke")?.trim() || DEFAULT_WELL_META.chokeSize,
    },
    kioskLocked: params.get("lock") === "1" || params.get("lock") === "true",
    unitSystem,
    darkMode: params.get("theme") === "dark",
    showGvf: params.get("gvf") === "1" || params.get("gvf") === "true",
  };
}

export function buildMonitorUrl(baseUrl: string, cfg: MonitorUrlConfig): string {
  const cleanBase = baseUrl.split("?")[0];
  const params = new URLSearchParams();
  if (cfg.sheetId && cfg.sheetId !== DEFAULT_LIVE_SHEET_ID) {
    params.set("sheet", cfg.sheetId);
  }
  if (cfg.wellMeta.client) params.set("client", cfg.wellMeta.client);
  if (cfg.wellMeta.field) params.set("field", cfg.wellMeta.field);
  if (cfg.wellMeta.well) params.set("well", cfg.wellMeta.well);
  if (cfg.wellMeta.zone) params.set("zone", cfg.wellMeta.zone);
  if (cfg.wellMeta.testType) params.set("testType", cfg.wellMeta.testType);
  if (cfg.wellMeta.chokeSize) params.set("choke", cfg.wellMeta.chokeSize);
  if (cfg.unitSystem !== "oilfield") params.set("units", cfg.unitSystem);
  if (cfg.darkMode) params.set("theme", "dark");
  if (cfg.showGvf) params.set("gvf", "1");
  if (cfg.kioskLocked) params.set("lock", "1");
  const qs = params.toString();
  return qs ? `${cleanBase}?${qs}` : cleanBase;
}

export function loadSavedWellMeta(fallback: WellMetadata): WellMetadata {
  try {
    if (typeof window === "undefined" || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(WELL_META_STORAGE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<WellMetadata>) };
  } catch {
    return fallback;
  }
}

export function saveWellMeta(meta: WellMetadata): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(WELL_META_STORAGE_KEY, JSON.stringify(meta));
    }
  } catch {
    // Ignore storage quota errors in restricted kiosk browsers
  }
}

export function loadSavedEvents(): OperationalEvent[] {
  try {
    if (typeof window === "undefined" || !window.localStorage) return [];
    const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OperationalEvent[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEvents(events: OperationalEvent[]): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
    }
  } catch {
    // Ignore storage errors
  }
}

export function addOperationalEvent(
  existing: OperationalEvent[],
  input: Omit<OperationalEvent, "id">
): OperationalEvent[] {
  const next: OperationalEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...input,
  };
  return [next, ...existing].slice(0, 50);
}

export function removeOperationalEvent(
  existing: OperationalEvent[],
  id: string
): OperationalEvent[] {
  return existing.filter((e) => e.id !== id);
}

const BBL_TO_M3 = 0.158987294928;
const SCF_TO_SM3 = 0.028316846592;

export function computeWindowCumulatives(
  rows: MpfmRow[],
  unitSystem: UnitSystem
): CumulativeSummary {
  const oilSbbl = integrateDailyRate(rows, (r) => r.stdOil);
  const waterSbbl = integrateDailyRate(rows, (r) => r.stdWater);
  const gasScf = integrateDailyRate(rows, (r) => r.stdGas);
  const durationHours =
    rows.length >= 2
      ? Math.max(0, (rows[rows.length - 1].minutesFromStart - rows[0].minutesFromStart) / 60)
      : 0;

  if (unitSystem === "si") {
    return {
      oil: { value: oilSbbl * BBL_TO_M3, unit: "Sm³" },
      water: { value: waterSbbl * BBL_TO_M3, unit: "Sm³" },
      gas: { value: (gasScf * SCF_TO_SM3) / 1000, unit: "kSm³" },
      durationHours,
    };
  }
  return {
    oil: { value: oilSbbl, unit: "SBBL" },
    water: { value: waterSbbl, unit: "SBBL" },
    gas: { value: gasScf / 1000, unit: "MSCF" },
    durationHours,
  };
}

export type TimeWindowMinutes = number | null;

export function filterRowsByWindow(
  rows: MpfmRow[],
  windowMinutes: TimeWindowMinutes
): MpfmRow[] {
  if (!windowMinutes || rows.length === 0) return rows;
  const maxMin = rows[rows.length - 1].minutesFromStart;
  const cutoff = maxMin - windowMinutes;
  const filtered = rows.filter((r) => r.minutesFromStart >= cutoff);
  return filtered.length > 0 ? filtered : rows;
}
