import React, { useState } from "react";
import {
  Check,
  Copy,
  Database,
  Link2,
  Lock,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  buildMonitorUrl,
  type EventCategory,
  type OperationalEvent,
  type WellMetadata,
} from "../lib/employerConfig";
import { DEFAULT_LIVE_SHEET_ID } from "../lib/presets";
import type { UnitSystem } from "../lib/units";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  wellMeta: WellMetadata;
  onSaveWellMeta: (m: WellMetadata) => void;
  sheetId: string;
  onConnectSheet: (urlOrId: string) => void;
  onLoadSample: () => void;
  onUploadFile: (file: File) => void;
  showGvf: boolean;
  onToggleShowGvf: () => void;
  showEventsStrip: boolean;
  onToggleEventsStrip: () => void;
  events: OperationalEvent[];
  onAddEvent: (ev: Omit<OperationalEvent, "id">) => void;
  onRemoveEvent: (id: string) => void;
  unitSystem: UnitSystem;
  darkMode: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  wellMeta,
  onSaveWellMeta,
  sheetId,
  onConnectSheet,
  onLoadSample,
  onUploadFile,
  showGvf,
  onToggleShowGvf,
  showEventsStrip,
  onToggleEventsStrip,
  events,
  onAddEvent,
  onRemoveEvent,
  unitSystem,
  darkMode,
}) => {
  const [draftMeta, setDraftMeta] = useState<WellMetadata>(wellMeta);
  const [sheetInput, setSheetInput] = useState<string>(sheetId);
  const [eventType, setEventType] = useState<EventCategory>("CHOKE");
  const [eventChoke, setEventChoke] = useState<string>(wellMeta.chokeSize);
  const [eventRemark, setEventRemark] = useState<string>("");
  const [copiedKiosk, setCopiedKiosk] = useState(false);

  if (!open) return null;

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveWellMeta(draftMeta);
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventRemark.trim()) return;
    const now = new Date();
    const ts = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 8)}`;
    onAddEvent({
      timestamp: ts,
      type: eventType,
      choke: eventChoke.trim(),
      remark: eventRemark.trim(),
    });
    setEventRemark("");
  };

  const handleCopyKioskUrl = () => {
    const base = `${window.location.origin}${window.location.pathname}`;
    const url = buildMonitorUrl(base, {
      sheetId,
      wellMeta: draftMeta,
      kioskLocked: true,
      unitSystem,
      darkMode,
      showGvf,
    });
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedKiosk(true);
    window.setTimeout(() => setCopiedKiosk(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#475569] rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="shrink-0 px-4 py-3 bg-[#2b3440] text-white flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Operator Monitor Setup & Client Kiosk Controls
            </h2>
            <p className="text-[11px] text-slate-300">
              Configure well metadata, telemetry source, operational events, or generate a locked wall-monitor link.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[#3e4c59] text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-[12px]">
          {/* Section 1: Well Identification */}
          <form onSubmit={handleSaveMeta} className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#334e68] dark:text-slate-200 border-b border-[#e4e7ec] dark:border-[#334155] pb-1">
              1. Well & Test Header Metadata
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(
                [
                  ["client", "Client / Employer"],
                  ["field", "Field Name"],
                  ["well", "Well Name"],
                  ["zone", "Zone / Formation"],
                  ["testType", "Test Type"],
                  ["chokeSize", "Choke Size (in)"],
                ] as const
              ).map(([fieldKey, label]) => (
                <label key={fieldKey} className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-[#52606d] dark:text-slate-300">
                    {label}
                  </span>
                  <input
                    type="text"
                    value={draftMeta[fieldKey]}
                    onChange={(e) =>
                      setDraftMeta((prev) => ({
                        ...prev,
                        [fieldKey]: e.target.value,
                      }))
                    }
                    className="px-2.5 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#181d23] text-[#102a43] dark:text-white focus:outline-none focus:border-[#334e68]"
                  />
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-[#102a43] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={showGvf}
                    onChange={onToggleShowGvf}
                    className="rounded"
                  />
                  <span>Show GVF (%) in readout panel</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-[#102a43] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={showEventsStrip}
                    onChange={onToggleEventsStrip}
                    className="rounded"
                  />
                  <span>Show bottom summary & events strip</span>
                </label>
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded bg-[#1b7f4c] hover:bg-[#16653c] text-white font-semibold"
              >
                Apply Header Changes
              </button>
            </div>
          </form>

          {/* Section 2: Telemetry Data Source */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#334e68] dark:text-slate-200 border-b border-[#e4e7ec] dark:border-[#334155] pb-1">
              2. Live Telemetry Data Source
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={sheetInput}
                onChange={(e) => setSheetInput(e.target.value)}
                placeholder="Paste Google Sheet URL or Sheet ID…"
                className="flex-1 min-w-[220px] px-2.5 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#181d23] text-[#102a43] dark:text-white font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={() => onConnectSheet(sheetInput)}
                className="px-3 py-1.5 rounded bg-[#2b3440] hover:bg-[#1f2731] text-white font-semibold flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                Connect Sheet
              </button>
              <button
                type="button"
                onClick={() => {
                  setSheetInput(DEFAULT_LIVE_SHEET_ID);
                  onConnectSheet(DEFAULT_LIVE_SHEET_ID);
                }}
                className="px-3 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] text-[#102a43] dark:text-slate-200 hover:bg-[#f4f6f9] dark:hover:bg-[#252e3a] font-medium"
              >
                Default Live Sheet
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onLoadSample}
                className="px-3 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] text-[#102a43] dark:text-slate-200 hover:bg-[#f4f6f9] dark:hover:bg-[#252e3a] font-medium flex items-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                Load Internal Sample
              </button>
              <label className="px-3 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] text-[#102a43] dark:text-slate-200 hover:bg-[#f4f6f9] dark:hover:bg-[#252e3a] font-medium flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Excel / CSV
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadFile(f);
                  }}
                />
              </label>
            </div>
          </div>

          {/* Section 3: Operational Event Log Entry */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#334e68] dark:text-slate-200 border-b border-[#e4e7ec] dark:border-[#334155] pb-1">
              3. Operational Events & Choke Log
            </div>
            <form onSubmit={handleAddEvent} className="flex flex-wrap gap-2">
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventCategory)}
                className="px-2 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#181d23] text-[#102a43] dark:text-white"
              >
                <option value="CHOKE">CHOKE</option>
                <option value="SAMPLE">SAMPLE</option>
                <option value="FLOW">FLOW</option>
                <option value="NOTE">NOTE</option>
              </select>
              <input
                type="text"
                value={eventChoke}
                onChange={(e) => setEventChoke(e.target.value)}
                placeholder="Choke (e.g. 56/64)"
                className="w-28 px-2 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#181d23] text-[#102a43] dark:text-white"
              />
              <input
                type="text"
                value={eventRemark}
                onChange={(e) => setEventRemark(e.target.value)}
                placeholder="Event description (e.g. Increased adjustable choke gradually to 56/64)"
                className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded border border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#181d23] text-[#102a43] dark:text-white"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-[#1d5fa7] hover:bg-[#174c87] text-white font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Event
              </button>
            </form>

            {events.length > 0 && (
              <div className="max-h-28 overflow-y-auto border border-[#e4e7ec] dark:border-[#334155] rounded divide-y divide-[#e4e7ec] dark:divide-[#334155]">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="truncate">
                      <span className="font-mono text-[#52606d] dark:text-slate-400 mr-2">
                        {ev.timestamp}
                      </span>
                      <span className="font-bold mr-2">[{ev.type}]</span>
                      <span className="text-[#102a43] dark:text-slate-100">
                        {ev.remark}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveEvent(ev.id)}
                      className="text-slate-400 hover:text-red-500 p-0.5 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: Kiosk Lock Link */}
          <div className="p-3 rounded bg-[#f4f6f9] dark:bg-[#252e3a] border border-[#cbd2d9] dark:border-[#475569] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2 max-w-xl">
              <Lock className="w-4 h-4 text-[#334e68] dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#102a43] dark:text-white">
                  Read-Only Client Wall-Monitor Link (?lock=1)
                </div>
                <div className="text-[11px] text-[#52606d] dark:text-slate-300">
                  Copies a pre-configured URL with your Well Header, Sheet ID, and Settings hidden for unattended client projection.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyKioskUrl}
              className="px-3.5 py-1.5 rounded bg-[#2b3440] hover:bg-[#1f2731] text-white font-semibold flex items-center gap-1.5 shrink-0"
            >
              {copiedKiosk ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied Locked Link
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Locked Kiosk Link
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
