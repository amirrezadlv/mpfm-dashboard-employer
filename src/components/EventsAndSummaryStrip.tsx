import React from "react";
import { ClipboardList } from "lucide-react";
import type { CumulativeSummary, OperationalEvent } from "../lib/employerConfig";

interface EventsAndSummaryStripProps {
  cumulatives: CumulativeSummary;
  events: OperationalEvent[];
}

function fmt(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return "—";
  return v.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const EventsAndSummaryStrip: React.FC<EventsAndSummaryStripProps> = ({
  cumulatives,
  events,
}) => {
  const visibleEvents = events.slice(0, 3);

  return (
    <footer className="shrink-0 grid grid-cols-12 gap-2.5 h-[118px]">
      {/* Left: Window Cumulative Production Summary */}
      <div className="col-span-12 md:col-span-4 lg:col-span-4 bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#334155] rounded overflow-hidden flex flex-col">
        <div className="shrink-0 px-3.5 py-1.5 bg-[#f4f6f9] dark:bg-[#252e3a] border-b border-[#cbd2d9] dark:border-[#334155] text-[11px] font-bold uppercase tracking-wider text-[#334e68] dark:text-slate-200">
          Window Cumulative Production
        </div>
        <div className="flex-1 grid grid-cols-3 divide-x divide-[#e4e7ec] dark:divide-[#2d3748]">
          <div className="px-3 flex flex-col justify-center">
            <span className="text-[11px] font-bold uppercase text-[#1b7f4c]">
              Cum. Oil
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-[19px] xl:text-[21px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
                {fmt(cumulatives.oil.value, 1)}
              </span>
              <span className="text-[12px] font-semibold text-[#334e68] dark:text-slate-300">
                {cumulatives.oil.unit}
              </span>
            </div>
          </div>

          <div className="px-3 flex flex-col justify-center">
            <span className="text-[11px] font-bold uppercase text-[#c83232]">
              Cum. Gas
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-[19px] xl:text-[21px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
                {fmt(cumulatives.gas.value, 2)}
              </span>
              <span className="text-[12px] font-semibold text-[#334e68] dark:text-slate-300">
                {cumulatives.gas.unit}
              </span>
            </div>
          </div>

          <div className="px-3 flex flex-col justify-center">
            <span className="text-[11px] font-bold uppercase text-[#1d5fa7]">
              Cum. Water
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-[19px] xl:text-[21px] font-bold font-mono tabular-nums text-[#102a43] dark:text-white leading-none">
                {fmt(cumulatives.water.value, 1)}
              </span>
              <span className="text-[12px] font-semibold text-[#334e68] dark:text-slate-300">
                {cumulatives.water.unit}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Operational Events Log */}
      <div className="col-span-12 md:col-span-8 lg:col-span-8 bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#334155] rounded overflow-hidden flex flex-col">
        <div className="shrink-0 px-3.5 py-1.5 bg-[#f4f6f9] dark:bg-[#252e3a] border-b border-[#cbd2d9] dark:border-[#334155] flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#334e68] dark:text-slate-200">
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Operational Events & Choke Log</span>
          </div>
          <span className="text-[11px] font-medium text-[#52606d] dark:text-slate-400">
            {events.length} logged
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          {visibleEvents.length === 0 ? (
            <div className="h-full px-3.5 flex items-center text-[12px] text-[#52606d] dark:text-slate-400">
              No operational events recorded yet. Operators can log choke changes or sampling notes from the Settings panel.
            </div>
          ) : (
            <table className="w-full text-[12px] text-left">
              <tbody className="divide-y divide-[#e4e7ec] dark:divide-[#2d3748]">
                {visibleEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#f8fafc] dark:hover:bg-[#252e3a]/50">
                    <td className="px-3.5 py-1 font-mono tabular-nums text-[#52606d] dark:text-slate-300 whitespace-nowrap w-[155px]">
                      {ev.timestamp}
                    </td>
                    <td className="px-2 py-1 whitespace-nowrap w-[74px]">
                      <span className="px-1.5 py-0.5 rounded bg-[#e4e7ec] dark:bg-[#334155] text-[#102a43] dark:text-slate-100 font-semibold text-[11px]">
                        {ev.type}
                      </span>
                    </td>
                    <td className="px-2 py-1 font-mono tabular-nums font-semibold text-[#334e68] dark:text-emerald-300 whitespace-nowrap w-[74px]">
                      {ev.choke || "—"}
                    </td>
                    <td className="px-3 py-1 text-[#102a43] dark:text-slate-100 truncate">
                      {ev.remark}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </footer>
  );
};
