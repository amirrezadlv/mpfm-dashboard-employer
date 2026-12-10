import React from "react";
import { Clock } from "lucide-react";
import type { CumulativeSummary } from "../lib/employerConfig";

interface CumulativeSummaryStripProps {
  cumulatives: CumulativeSummary;
}

function fmt(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return "-";
  return v.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * Compact single-row executive cumulative summary bar (v2.0).
 * Replaces the taller Events & Choke Log footer so the client monitor
 * stays focused on production totals while giving the main chart more vertical room.
 */
export const CumulativeSummaryStrip: React.FC<CumulativeSummaryStripProps> = ({
  cumulatives,
}) => {
  return (
    <footer className="shrink-0 bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#334155] rounded overflow-hidden">
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-[#e4e7ec] dark:divide-[#2d3748]">
        <div className="px-4 py-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1b7f4c]">
            Cum. Oil
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[19px] xl:text-[21px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
              {fmt(cumulatives.oil.value, 1)}
            </span>
            <span className="text-[12px] font-semibold text-[#52606d] dark:text-slate-300">
              {cumulatives.oil.unit}
            </span>
          </div>
        </div>

        <div className="px-4 py-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#c83232]">
            Cum. Gas
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[19px] xl:text-[21px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
              {fmt(cumulatives.gas.value, 2)}
            </span>
            <span className="text-[12px] font-semibold text-[#52606d] dark:text-slate-300">
              {cumulatives.gas.unit}
            </span>
          </div>
        </div>

        <div className="px-4 py-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1d5fa7]">
            Cum. Water
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[19px] xl:text-[21px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
              {fmt(cumulatives.water.value, 1)}
            </span>
            <span className="text-[12px] font-semibold text-[#52606d] dark:text-slate-300">
              {cumulatives.water.unit}
            </span>
          </div>
        </div>

        <div className="px-4 py-2 flex items-center justify-between gap-2 bg-[#f8fafc] dark:bg-[#252e3a]/60">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#334e68] dark:text-slate-300">
            <Clock className="w-3.5 h-3.5" />
            Window Span
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-[19px] xl:text-[21px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
              {fmt(cumulatives.durationHours, 1)}
            </span>
            <span className="text-[12px] font-semibold text-[#52606d] dark:text-slate-300">
              hrs
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
