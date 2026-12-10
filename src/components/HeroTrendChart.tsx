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

const BBL_TO_M3 = 0.158987294928;
const SCF_TO_SM3 = 0.028316846592;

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

/**
 * Renders a horizontal, non-rotated unit header cleanly above the Y-axis spine.
 * Eliminates all vertical rotated-text overlap between adjacent dual right Y-axes
 * and improves control-room wall-monitor legibility from 3-5 meters away.
 */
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
      y={viewBox.y - 12}
      fill={color}
      textAnchor={textAnchor}
      fontSize={12.5}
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
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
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

export const HeroTrendChart: React.FC<HeroTrendChartProps> = ({
  rows,
  unitSystem,
  darkMode,
  wellTitle,
}) => {
  const [plotView, setPlotView] = useState<PlotView>("production");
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

  const chartData = useMemo<ChartPoint[]>(() => {
    const sampled = downsample(rows, 260);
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

  const activeSeries =
    plotView === "production"
      ? [
          { key: "oil", label: `Net Oil (${units.liquid})`, color: "#1b7f4c", yAxisId: "left" },
          { key: "water", label: `Water (${units.liquid})`, color: "#1d5fa7", yAxisId: "left" },
          { key: "gas", label: `Gas (${units.gas})`, color: "#c83232", yAxisId: "right1" },
          { key: "pressure", label: `Pressure (${units.pressure})`, color: pressureAxisColor, yAxisId: "right2" },
        ]
      : [
          { key: "pressure", label: `Pressure (${units.pressure})`, color: pressureAxisColor, yAxisId: "left" },
          { key: "temp", label: `Temperature (${units.temp})`, color: "#b45309", yAxisId: "right1" },
          { key: "wc", label: "Water Cut (%)", color: "#1d5fa7", yAxisId: "right2" },
        ];

  const gridStroke = darkMode ? "#2d3748" : "#dce2e8";
  const tickColor = darkMode ? "#cbd5e1" : "#334e68";

  return (
    <section className="h-full flex flex-col bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#334155] rounded overflow-hidden shadow-xs">
      {/* Chart Header + Clickable Curve Visibility Chips */}
      <div className="shrink-0 px-3.5 py-2 bg-[#f4f6f9] dark:bg-[#252e3a] border-b border-[#cbd2d9] dark:border-[#334155] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-bold uppercase tracking-wider text-[#102a43] dark:text-white">
            {plotView === "production"
              ? `${wellTitle} — Real-Time Production & Pressure Trend`
              : `${wellTitle} — Pressure, Temperature & Water Cut Trend`}
          </span>
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          {activeSeries.map((s) => {
            const isHidden = Boolean(hiddenSeries[s.key]);
            return (
              <button
                key={s.key}
                onClick={() => toggleSeries(s.key)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[12px] font-semibold transition-opacity ${
                  isHidden
                    ? "opacity-40 border-slate-300 dark:border-slate-600 text-slate-500"
                    : "border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#1e252e] text-[#102a43] dark:text-slate-100"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-xs shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Responsive Multi-Axis Chart */}
      <div className="flex-1 min-h-0 px-2 pt-2 pb-1">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-[#52606d] dark:text-slate-400">
            Waiting for live well-test telemetry…
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 30, right: 16, bottom: 6, left: 10 }}
            >
              <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 12, fontWeight: 500, fill: tickColor }}
                tickMargin={6}
                minTickGap={42}
                stroke={gridStroke}
              />

              {plotView === "production" ? (
                <>
                  <YAxis
                    yAxisId="left"
                    orientation="left"
                    tick={{ fontSize: 12, fontWeight: 600, fill: "#1b7f4c" }}
                    tickMargin={6}
                    stroke="#1b7f4c"
                    width={66}
                    label={
                      <AxisUnitHeader
                        text={units.liquid}
                        color="#1b7f4c"
                        align="left"
                      />
                    }
                  />
                  <YAxis
                    yAxisId="right1"
                    orientation="right"
                    tick={{ fontSize: 12, fontWeight: 600, fill: "#c83232" }}
                    tickMargin={6}
                    stroke="#c83232"
                    width={68}
                    label={
                      <AxisUnitHeader
                        text={units.gas}
                        color="#c83232"
                        align="right"
                      />
                    }
                  />
                  <YAxis
                    yAxisId="right2"
                    orientation="right"
                    tick={{ fontSize: 12, fontWeight: 600, fill: pressureAxisColor }}
                    tickMargin={6}
                    stroke={pressureAxisColor}
                    width={68}
                    label={
                      <AxisUnitHeader
                        text={units.pressure}
                        color={pressureAxisColor}
                        align="right"
                      />
                    }
                  />
                </>
              ) : (
                <>
                  <YAxis
                    yAxisId="left"
                    orientation="left"
                    tick={{ fontSize: 12, fontWeight: 600, fill: pressureAxisColor }}
                    tickMargin={6}
                    stroke={pressureAxisColor}
                    width={66}
                    label={
                      <AxisUnitHeader
                        text={units.pressure}
                        color={pressureAxisColor}
                        align="left"
                      />
                    }
                  />
                  <YAxis
                    yAxisId="right1"
                    orientation="right"
                    tick={{ fontSize: 12, fontWeight: 600, fill: "#b45309" }}
                    tickMargin={6}
                    stroke="#b45309"
                    width={68}
                    label={
                      <AxisUnitHeader
                        text={units.temp}
                        color="#b45309"
                        align="right"
                      />
                    }
                  />
                  <YAxis
                    yAxisId="right2"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 12, fontWeight: 600, fill: "#1d5fa7" }}
                    tickMargin={6}
                    stroke="#1d5fa7"
                    width={68}
                    label={
                      <AxisUnitHeader
                        text="WC %"
                        color="#1d5fa7"
                        align="right"
                      />
                    }
                  />
                </>
              )}

              <Tooltip content={<ChartTooltip darkMode={darkMode} />} />

              {activeSeries.map((s) =>
                hiddenSeries[s.key] ? null : (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    yAxisId={s.yAxisId}
                    stroke={s.color}
                    strokeWidth={2.3}
                    dot={false}
                    isAnimationActive={false}
                  />
                )
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bottom Plot View Switcher (Control-Room Dual Plot Tabs) */}
      <div className="shrink-0 px-3 py-1.5 bg-[#f4f6f9] dark:bg-[#252e3a] border-t border-[#cbd2d9] dark:border-[#334155] flex items-center justify-between text-[12px]">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPlotView("production")}
            className={`px-3.5 py-1 rounded font-semibold transition-colors ${
              plotView === "production"
                ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                : "text-[#52606d] dark:text-slate-300 hover:bg-[#e4e7ec] dark:hover:bg-[#334155]"
            }`}
          >
            Plot 1 · Rates & Pressure
          </button>
          <button
            onClick={() => setPlotView("process")}
            className={`px-3.5 py-1 rounded font-semibold transition-colors ${
              plotView === "process"
                ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                : "text-[#52606d] dark:text-slate-300 hover:bg-[#e4e7ec] dark:hover:bg-[#334155]"
            }`}
          >
            Plot 2 · Pressure, Temp & Water Cut
          </button>
        </div>

        <span className="text-[#52606d] dark:text-slate-400 font-mono tabular-nums font-medium hidden sm:inline">
          {rows.length.toLocaleString("en-US")} samples in window
        </span>
      </div>
    </section>
  );
};
