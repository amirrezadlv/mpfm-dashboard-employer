import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MpfmRow } from "../types";
import { downsample, formatTimeLabelForSpan } from "../lib/downsample";
import { baraToPsig, celsiusToF, type UnitSystem } from "../lib/units";

interface HeroTrendChartProps {
  rows: MpfmRow[];
  unitSystem: UnitSystem;
  darkMode: boolean;
  wellTitle: string;
}

type PlotView = "production" | "process";
type RenderMode = "points" | "lines";

const BBL_TO_M3 = 0.158987294928;
const SCF_TO_SM3 = 0.028316846592;
const SYNC_ID = "employer-mpfm-sync";

interface ChartPoint {
  timeLabel: string;
  oil: number;
  gas: number;
  water: number;
  pressure: number;
  temp: number;
  wc: number;
  gor: number;
}

interface AxisHeaderLabelProps {
  viewBox?: { x?: number; y?: number; width?: number; height?: number };
  text: string;
  color: string;
  align: "left" | "right";
}

const AxisUnitHeader: React.FC<AxisHeaderLabelProps> = ({
  viewBox,
  text,
  color,
  align,
}) => {
  if (!viewBox || viewBox.x == null || viewBox.y == null || viewBox.width == null) {
    return null;
  }
  const anchorX =
    align === "left" ? viewBox.x + viewBox.width - 2 : viewBox.x + 2;
  const textAnchor = align === "left" ? "end" : "start";

  return (
    <text
      x={anchorX}
      y={viewBox.y - 10}
      fill={color}
      textAnchor={textAnchor}
      fontSize={12}
      fontWeight={700}
      letterSpacing="0.02em"
    >
      {text}
    </text>
  );
};

interface CustomTooltipPayloadItem {
  dataKey?: string | number;
  name?: string;
  value?: number | string;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  darkMode: boolean;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  darkMode,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="rounded border px-3 py-2 shadow-md text-[12px]"
      style={{
        backgroundColor: darkMode ? "#1f2731" : "#ffffff",
        borderColor: darkMode ? "#475569" : "#cbd2d9",
        color: darkMode ? "#f1f5f9" : "#102a43",
      }}
    >
      <div className="font-mono tabular-nums font-bold text-[12px] pb-1 mb-1 border-b border-[#e4e7ec] dark:border-[#334155]">
        {label}
      </div>
      <div className="flex flex-col gap-1">
        {payload.map((entry) => {
          const val =
            typeof entry.value === "number"
              ? entry.value.toLocaleString("en-US", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 2,
                })
              : entry.value;
          return (
            <div
              key={String(entry.dataKey)}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono tabular-nums font-bold">{val}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SeriesSpec {
  key: keyof Omit<ChartPoint, "timeLabel">;
  label: string;
  color: string;
  yAxisId: "left" | "right";
}

/**
 * Synchronized 2-Track Hero Trend Chart (v2.0):
 * - Eliminates 3-axis spaghetti clutter by splitting Production Rates (upper)
 *   and Wellhead Pressure (lower) into synchronized tracks (max 2 Y-axes per track).
 * - Defaults to crisp MPFM scatter Points (with a 1-click Points | Lines toggle)
 *   so multiphase slugging clusters and stabilized rates read clearly from 3-5 m.
 */
export const HeroTrendChart: React.FC<HeroTrendChartProps> = ({
  rows,
  unitSystem,
  darkMode,
  wellTitle,
}) => {
  const [plotView, setPlotView] = useState<PlotView>("production");
  const [renderMode, setRenderMode] = useState<RenderMode>("points");
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({});

  const toggleSeries = (key: string) => {
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const units = useMemo(() => {
    if (unitSystem === "si") {
      return {
        liquid: "Sm³/d",
        gas: "kSm³/d",
        pressure: "bar(a)",
        temp: "°C",
        gor: "Sm³/Sm³",
      };
    }
    if (unitSystem === "mixed") {
      return {
        liquid: "SBPD",
        gas: "MSCFD",
        pressure: "bar(a)",
        temp: "°C",
        gor: "scf/bbl",
      };
    }
    return {
      liquid: "SBPD",
      gas: "MSCFD",
      pressure: "psig",
      temp: "°F",
      gor: "scf/bbl",
    };
  }, [unitSystem]);

  // 180 points keeps discrete MPFM scatter dots crisp and uncrowded while preserving latest live sample
  const chartData = useMemo<ChartPoint[]>(() => {
    const sampled = downsample(rows, 180);
    const spanMin =
      rows.length > 1
        ? rows[rows.length - 1].minutesFromStart - rows[0].minutesFromStart
        : 0;
    return sampled.map((r) => {
      const oil = unitSystem === "si" ? r.stdOil * BBL_TO_M3 : r.stdOil;
      const water = unitSystem === "si" ? r.stdWater * BBL_TO_M3 : r.stdWater;
      const gas =
        unitSystem === "si"
          ? (r.stdGas * SCF_TO_SM3) / 1000
          : r.stdGas / 1000;
      const pressure =
        unitSystem === "oilfield" ? baraToPsig(r.pressureBara) : r.pressureBara;
      const temp =
        unitSystem === "oilfield" ? celsiusToF(r.temperatureC) : r.temperatureC;
      const gor =
        r.stdOil > 1e-3
          ? unitSystem === "si"
            ? (r.stdGas * SCF_TO_SM3) / (r.stdOil * BBL_TO_M3)
            : r.stdGas / r.stdOil
          : 0;
      return {
        timeLabel: formatTimeLabelForSpan(r.timestamp, spanMin),
        oil: Number(oil.toFixed(2)),
        gas: Number(gas.toFixed(2)),
        water: Number(water.toFixed(2)),
        pressure: Number(pressure.toFixed(2)),
        temp: Number(temp.toFixed(2)),
        wc: Number(r.stdWatercut.toFixed(2)),
        gor: Number(gor.toFixed(2)),
      };
    });
  }, [rows, unitSystem]);

  const pressureAxisColor = darkMode ? "#94a3b8" : "#334e68";

  const upperSeries: SeriesSpec[] =
    plotView === "production"
      ? [
          { key: "oil", label: `Net Oil (${units.liquid})`, color: "#1b7f4c", yAxisId: "left" },
          { key: "water", label: `Water (${units.liquid})`, color: "#1d5fa7", yAxisId: "left" },
          { key: "gas", label: `Gas (${units.gas})`, color: "#c83232", yAxisId: "right" },
        ]
      : [
          { key: "pressure", label: `Pressure (${units.pressure})`, color: pressureAxisColor, yAxisId: "left" },
          { key: "temp", label: `Temperature (${units.temp})`, color: "#b45309", yAxisId: "right" },
        ];

  const lowerSeries: SeriesSpec[] =
    plotView === "production"
      ? [
          { key: "pressure", label: `Pressure (${units.pressure})`, color: pressureAxisColor, yAxisId: "left" },
        ]
      : [
          { key: "wc", label: "Water Cut (%)", color: "#1d5fa7", yAxisId: "left" },
          { key: "gor", label: `GOR (${units.gor})`, color: "#c83232", yAxisId: "right" },
        ];

  const allActiveSeries = [...upperSeries, ...lowerSeries];
  const gridStroke = darkMode ? "#2d3748" : "#dce2e8";
  const tickColor = darkMode ? "#cbd5e1" : "#334e68";
  const dotStroke = darkMode ? "#1e252e" : "#ffffff";

  const renderSeriesLine = (s: SeriesSpec) => {
    if (hiddenSeries[s.key]) return null;
    if (renderMode === "points") {
      return (
        <Line
          key={s.key}
          type="monotone"
          dataKey={s.key}
          name={s.label}
          yAxisId={s.yAxisId}
          stroke={s.color}
          strokeWidth={0}
          dot={{ r: 3, fill: s.color, fillOpacity: 0.88, strokeWidth: 0 }}
          activeDot={{ r: 5.5, fill: s.color, stroke: dotStroke, strokeWidth: 1.5 }}
          isAnimationActive={false}
        />
      );
    }
    return (
      <Line
        key={s.key}
        type="monotone"
        dataKey={s.key}
        name={s.label}
        yAxisId={s.yAxisId}
        stroke={s.color}
        strokeWidth={2}
        dot={false}
        activeDot={{ r: 4.5, fill: s.color, stroke: dotStroke, strokeWidth: 1.5 }}
        isAnimationActive={false}
      />
    );
  };

  return (
    <section className="h-full flex flex-col bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#334155] rounded overflow-hidden shadow-xs">
      {/* Chart Header + Clickable Curve Chips + Points/Lines Toggle */}
      <div className="shrink-0 px-3.5 py-2 bg-[#f4f6f9] dark:bg-[#252e3a] border-b border-[#cbd2d9] dark:border-[#334155] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-bold uppercase tracking-wider text-[#102a43] dark:text-white">
            {plotView === "production"
              ? `${wellTitle} · Production Rates & Wellhead Pressure`
              : `${wellTitle} · Process Conditions & Fluid Ratios`}
          </span>
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          {allActiveSeries.map((s) => {
            const isHidden = Boolean(hiddenSeries[s.key]);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSeries(s.key)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11.5px] font-semibold transition-opacity ${
                  isHidden
                    ? "opacity-40 border-slate-300 dark:border-slate-600 text-slate-500"
                    : "border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#1e252e] text-[#102a43] dark:text-slate-100"
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 shrink-0 ${renderMode === "points" ? "rounded-full" : "rounded-xs"}`}
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label}</span>
              </button>
            );
          })}

          {/* Points vs Lines Mode Switch */}
          <div className="ml-1 flex items-center rounded bg-[#e4e7ec] dark:bg-[#181d23] border border-[#cbd2d9] dark:border-[#475569] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setRenderMode("points")}
              className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                renderMode === "points"
                  ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                  : "text-[#52606d] dark:text-slate-400 hover:text-[#102a43] dark:hover:text-slate-200"
              }`}
            >
              Points
            </button>
            <button
              type="button"
              onClick={() => setRenderMode("lines")}
              className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                renderMode === "lines"
                  ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                  : "text-[#52606d] dark:text-slate-400 hover:text-[#102a43] dark:hover:text-slate-200"
              }`}
            >
              Lines
            </button>
          </div>
        </div>
      </div>

      {/* Synchronized Dual-Track Chart Body */}
      <div className="flex-1 min-h-0 flex flex-col px-2 pt-1.5 pb-1 gap-1">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-[#52606d] dark:text-slate-400">
            Waiting for live well-test telemetry…
          </div>
        ) : (
          <>
            {/* Upper Track (~60% height): Flow Rates (Plot 1) or P & T (Plot 2) */}
            <div className="flex-[1.45] min-h-0 flex flex-col">
              <div className="px-2 text-[10.5px] font-bold uppercase tracking-wider text-[#52606d] dark:text-slate-400">
                {plotView === "production"
                  ? "Standard Flow Rates (Oil · Water · Gas)"
                  : "Wellhead Pressure & Temperature"}
              </div>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    syncId={SYNC_ID}
                    margin={{ top: 22, right: 14, bottom: 2, left: 8 }}
                  >
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" strokeOpacity={0.65} vertical={false} />
                    <XAxis
                      dataKey="timeLabel"
                      hide
                    />
                    <YAxis
                      yAxisId="left"
                      orientation="left"
                      tick={{ fontSize: 11.5, fontWeight: 600, fill: plotView === "production" ? "#1b7f4c" : pressureAxisColor }}
                      tickMargin={5}
                      stroke={plotView === "production" ? "#1b7f4c" : pressureAxisColor}
                      width={64}
                      domain={["auto", "auto"]}
                      label={
                        <AxisUnitHeader
                          text={plotView === "production" ? units.liquid : units.pressure}
                          color={plotView === "production" ? "#1b7f4c" : pressureAxisColor}
                          align="left"
                        />
                      }
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11.5, fontWeight: 600, fill: plotView === "production" ? "#c83232" : "#b45309" }}
                      tickMargin={5}
                      stroke={plotView === "production" ? "#c83232" : "#b45309"}
                      width={64}
                      domain={["auto", "auto"]}
                      label={
                        <AxisUnitHeader
                          text={plotView === "production" ? units.gas : units.temp}
                          color={plotView === "production" ? "#c83232" : "#b45309"}
                          align="right"
                        />
                      }
                    />
                    <Tooltip content={<ChartTooltip darkMode={darkMode} />} />
                    {upperSeries.map(renderSeriesLine)}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Subtle Track Divider */}
            <div className="shrink-0 h-px bg-[#e4e7ec] dark:bg-[#2d3748] mx-2" />

            {/* Lower Track (~40% height): Dedicated Pressure (Plot 1) or Water Cut & GOR (Plot 2) */}
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="px-2 text-[10.5px] font-bold uppercase tracking-wider text-[#52606d] dark:text-slate-400">
                {plotView === "production"
                  ? `Wellhead / Line Pressure (${units.pressure})`
                  : `Water Cut (%) & Gas-Oil Ratio (${units.gor})`}
              </div>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    syncId={SYNC_ID}
                    margin={{ top: 20, right: 14, bottom: 4, left: 8 }}
                  >
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" strokeOpacity={0.65} vertical={false} />
                    <XAxis
                      dataKey="timeLabel"
                      tick={{ fontSize: 11.5, fontWeight: 500, fill: tickColor }}
                      tickMargin={5}
                      minTickGap={42}
                      stroke={gridStroke}
                    />
                    <YAxis
                      yAxisId="left"
                      orientation="left"
                      domain={plotView === "process" ? [0, 100] : ["auto", "auto"]}
                      tick={{ fontSize: 11.5, fontWeight: 600, fill: plotView === "production" ? pressureAxisColor : "#1d5fa7" }}
                      tickMargin={5}
                      stroke={plotView === "production" ? pressureAxisColor : "#1d5fa7"}
                      width={64}
                      label={
                        <AxisUnitHeader
                          text={plotView === "production" ? units.pressure : "WC %"}
                          color={plotView === "production" ? pressureAxisColor : "#1d5fa7"}
                          align="left"
                        />
                      }
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={plotView === "production" ? false : { fontSize: 11.5, fontWeight: 600, fill: "#c83232" }}
                      axisLine={plotView !== "production"}
                      tickLine={plotView !== "production"}
                      tickMargin={5}
                      stroke="#c83232"
                      width={64}
                      domain={["auto", "auto"]}
                      label={
                        plotView === "process" ? (
                          <AxisUnitHeader
                            text={units.gor}
                            color="#c83232"
                            align="right"
                          />
                        ) : undefined
                      }
                    />
                    <Tooltip content={<ChartTooltip darkMode={darkMode} />} />
                    {lowerSeries.map(renderSeriesLine)}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Plot View Switcher */}
      <div className="shrink-0 px-3 py-1.5 bg-[#f4f6f9] dark:bg-[#252e3a] border-t border-[#cbd2d9] dark:border-[#334155] flex items-center justify-between text-[12px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlotView("production")}
            className={`px-3.5 py-1 rounded font-semibold transition-colors ${
              plotView === "production"
                ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                : "text-[#52606d] dark:text-slate-300 hover:bg-[#e4e7ec] dark:hover:bg-[#334155]"
            }`}
          >
            Plot 1 · Rates &amp; Pressure
          </button>
          <button
            type="button"
            onClick={() => setPlotView("process")}
            className={`px-3.5 py-1 rounded font-semibold transition-colors ${
              plotView === "process"
                ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                : "text-[#52606d] dark:text-slate-300 hover:bg-[#e4e7ec] dark:hover:bg-[#334155]"
            }`}
          >
            Plot 2 · P, T, Water Cut &amp; GOR
          </button>
        </div>

        <span className="text-[#52606d] dark:text-slate-400 font-mono tabular-nums font-medium hidden sm:inline">
          {chartData.length} plotted / {rows.length.toLocaleString("en-US")} samples
        </span>
      </div>
    </section>
  );
};
