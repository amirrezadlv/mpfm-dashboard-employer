import React from "react";
import type { MpfmRow } from "../types";
import { computeKpis } from "../lib/kpi";
import { formatTimeLabel } from "../lib/downsample";
import type { UnitSystem } from "../lib/units";
import type { WellMetadata } from "../lib/employerConfig";

interface ReadoutPanelProps {
  rows: MpfmRow[];
  unitSystem: UnitSystem;
  wellMeta: WellMetadata;
  showGvf: boolean;
}

interface ReadoutRow {
  key: string;
  label: string;
  shortTag: string;
  value: string;
  unit: string;
  subLabel?: string;
  accentColor: string;
}

function fmt(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return "—";
  return v.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const ReadoutPanel: React.FC<ReadoutPanelProps> = ({
  rows,
  unitSystem,
  wellMeta,
  showGvf,
}) => {
  const kpis = computeKpis(rows, unitSystem);
  const byId = new Map(kpis.map((k) => [k.key, k]));
  const latest = rows.length > 0 ? rows[rows.length - 1] : null;
  const sampleTime = latest ? formatTimeLabel(latest.timestamp) : "—";

  const oil = byId.get("oil");
  const gas = byId.get("gas");
  const water = byId.get("water");
  const wc = byId.get("watercut");
  const gor = byId.get("gor");
  const gvf = byId.get("gvf");
  const pressure = byId.get("pressure");
  const temp = byId.get("temperature");

  const items: ReadoutRow[] = [
    {
      key: "choke",
      label: "Choke Size",
      shortTag: "CHK",
      value: wellMeta.chokeSize || "—",
      unit: "in",
      subLabel: wellMeta.testType,
      accentColor: "#334e68",
    },
    {
      key: "pressure",
      label: "Wellhead / Line Pressure",
      shortTag: "WHP",
      value: pressure ? fmt(pressure.current, 1) : "—",
      unit: pressure?.unit || "psig",
      subLabel: pressure ? `Avg ${fmt(pressure.total, 1)}` : undefined,
      accentColor: "#334e68",
    },
    {
      key: "temp",
      label: "Wellhead / Line Temp",
      shortTag: "WHT",
      value: temp ? fmt(temp.current, 1) : "—",
      unit: temp?.unit || "°F",
      subLabel: temp ? `Avg ${fmt(temp.total, 1)}` : undefined,
      accentColor: "#b45309",
    },
    {
      key: "oil",
      label: "Net Oil Rate (Std.)",
      shortTag: "QO",
      value: oil ? fmt(oil.current, 1) : "—",
      unit: oil?.unit || "SBPD",
      subLabel: oil ? `Avg ${fmt(oil.total, 1)}` : undefined,
      accentColor: "#1b7f4c",
    },
    {
      key: "gas",
      label: "Gas Rate (Std.)",
      shortTag: "QG",
      value: gas ? fmt(gas.current, 2) : "—",
      unit: gas?.unit || "MSCFD",
      subLabel: gas ? `Avg ${fmt(gas.total, 2)}` : undefined,
      accentColor: "#c83232",
    },
    {
      key: "water",
      label: "Water Rate (Std.)",
      shortTag: "QW",
      value: water ? fmt(water.current, 1) : "—",
      unit: water?.unit || "SBPD",
      subLabel: water ? `Avg ${fmt(water.total, 1)}` : undefined,
      accentColor: "#1d5fa7",
    },
    {
      key: "wc",
      label: "Water Cut / BS&W",
      shortTag: "WC",
      value: wc ? fmt(wc.current, 1) : "—",
      unit: "%",
      subLabel: wc ? `Flow-Wtd Avg ${fmt(wc.total, 1)}%` : undefined,
      accentColor: "#1d5fa7",
    },
    {
      key: "gor",
      label: "Gas-Oil Ratio",
      shortTag: "GOR",
      value: gor ? fmt(gor.current, 1) : "—",
      unit: gor?.unit || "scf/bbl",
      subLabel: gor ? `Flow-Wtd Avg ${fmt(gor.total, 1)}` : undefined,
      accentColor: "#c83232",
    },
  ];

  if (showGvf) {
    items.push({
      key: "gvf",
      label: "Gas Volume Fraction",
      shortTag: "GVF",
      value: gvf ? fmt(gvf.current, 1) : "—",
      unit: "%",
      subLabel: gvf ? `Flow-Wtd Avg ${fmt(gvf.total, 1)}%` : undefined,
      accentColor: "#b45309",
    });
  }

  return (
    <aside className="h-full flex flex-col bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#334155] rounded overflow-hidden shadow-xs">
      {/* Table Header */}
      <div className="shrink-0 px-3.5 py-2 bg-[#f4f6f9] dark:bg-[#252e3a] border-b border-[#cbd2d9] dark:border-[#334155] flex items-center justify-between">
        <span className="text-[12px] font-bold uppercase tracking-wider text-[#334e68] dark:text-slate-200">
          Live Wellhead & Phase Readouts
        </span>
        <span className="text-[12px] font-mono tabular-nums font-semibold text-[#52606d] dark:text-slate-300">
          {sampleTime}
        </span>
      </div>

      {/* High-Contrast Rows filling available height cleanly */}
      <div className="flex-1 min-h-0 flex flex-col divide-y divide-[#e4e7ec] dark:divide-[#2d3748]">
        {items.map((item) => (
          <div
            key={item.key}
            className="flex-1 min-h-0 px-3.5 py-1 flex items-center justify-between gap-2 hover:bg-[#f8fafc] dark:hover:bg-[#252e3a]/60 transition-colors"
            style={{ borderLeft: `4px solid ${item.accentColor}` }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="text-[11px] font-bold font-mono px-1.5 py-0.5 rounded text-white shrink-0 min-w-[38px] text-center leading-none"
                  style={{ backgroundColor: item.accentColor }}
                >
                  {item.shortTag}
                </span>
                <span className="text-[13px] font-semibold text-[#102a43] dark:text-slate-100 truncate">
                  {item.label}
                </span>
              </div>
              {item.subLabel && (
                <div className="text-[11px] text-[#52606d] dark:text-slate-400 mt-0.5 truncate font-mono tabular-nums">
                  {item.subLabel}
                </div>
              )}
            </div>

            <div className="text-right shrink-0 flex items-baseline gap-1.5">
              <span className="text-[21px] xl:text-[24px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
                {item.value}
              </span>
              <span className="text-[13px] font-semibold text-[#334e68] dark:text-slate-300 min-w-[46px] text-left">
                {item.unit}
              </span>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};
