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
    const spanMin = rows.length > 1 ? rows[rows.length - 1].minutesFromStart - rows[0].minutesFromStart : 0;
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

  const activeSeries =
    plotView === "production"
      ? [
          { key: "oil", label: `Net Oil (${units.liquid})`, color: "#1b7f4c", yAxisId: "left" },
          { key: "water", label: `Water (${units.liquid})`, color: "#1d5fa7", yAxisId: "left" },
          { key: "gas", label: `Gas (${units.gas})`, color: "#c83232", yAxisId: "right1" },
          { key: "pressure", label: `Pressure (${units.pressure})`, color: "#334e68", yAxisId: "right2" },
        ]
      : [
          { key: "pressure", label: `Pressure (${units.pressure})`, color: "#334e68", yAxisId: "left" },
          { key: "temp", label: `Temperature (${units.temp})`, color: "#b45309", yAxisId: "right1" },
          { key: "wc", label: "Water Cut (%)", color: "#1d5fa7", yAxisId: "right2" },
        ];

  const gridStroke = darkMode ? "#2d3748" : "#dce2e8";
  const tickColor = darkMode ? "#94a3b8" : "#486581";
  const tooltipBg = darkMode ? "#1f2731" : "#ffffff";
  const tooltipBorder = darkMode ? "#475569" : "#cbd2d9";

  return (
    <section className="h-full flex flex-col bg-white dark:bg-[#1e252e] border border-[#cbd2d9] dark:border-[#334155] rounded overflow-hidden shadow-xs">
      {/* Chart Header + Clickable Curve Visibility Chips */}
      <div className="shrink-0 px-3.5 py-2 bg-[#f4f6f9] dark:bg-[#252e3a] border-b border-[#cbd2d9] dark:border-[#334155] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-bold uppercase tracking-wider text-[#102a43] dark:text-white">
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
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium transition-opacity ${
                  isHidden
                    ? "opacity-40 border-slate-300 dark:border-slate-600 text-slate-500"
                    : "border-[#cbd2d9] dark:border-[#475569] bg-white dark:bg-[#1e252e] text-[#102a43] dark:text-slate-100"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Responsive Multi-Axis Chart */}
      <div className="flex-1 min-h-0 p-2">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-[#52606d] dark:text-slate-400">
            Waiting for live well-test telemetry…
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 12, bottom: 4, left: 4 }}
            >
              <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 11, fill: tickColor }}
                minTickGap={36}
                stroke={gridStroke}
              />

              {plotView === "production" ? (
                <>
                  <YAxis
                    yAxisId="left"
                    orientation="left"
                    tick={{ fontSize: 11, fill: "#1b7f4c" }}
                    stroke="#1b7f4c"
                    width={54}
                    label={{
                      value: units.liquid,
                      angle: -90,
                      position: "insideLeft",
                      style: { fill: "#1b7f4c", fontSize: 11, fontWeight: 600 },
                    }}
                  />
                  <YAxis
                    yAxisId="right1"
                    orientation="right"
                    tick={{ fontSize: 11, fill: "#c83232" }}
                    stroke="#c83232"
                    width={52}
                    label={{
                      value: units.gas,
                      angle: 90,
                      position: "insideRight",
                      style: { fill: "#c83232", fontSize: 11, fontWeight: 600 },
                    }}
                  />
                  <YAxis
                    yAxisId="right2"
                    orientation="right"
                    tick={{ fontSize: 11, fill: darkMode ? "#94a3b8" : "#334e68" }}
                    stroke={darkMode ? "#94a3b8" : "#334e68"}
                    width={54}
                    label={{
                      value: units.pressure,
                      angle: 90,
                      position: "insideRight",
                      style: {
                        fill: darkMode ? "#94a3b8" : "#334e68",
                        fontSize: 11,
                        fontWeight: 600,
                      },
                    }}
                  />
                </>
              ) : (
                <>
                  <YAxis
                    yAxisId="left"
                    orientation="left"
                    tick={{ fontSize: 11, fill: darkMode ? "#94a3b8" : "#334e68" }}
                    stroke={darkMode ? "#94a3b8" : "#334e68"}
                    width={56}
                    label={{
                      value: units.pressure,
                      angle: -90,
                      position: "insideLeft",
                      style: {
                        fill: darkMode ? "#94a3b8" : "#334e68",
                        fontSize: 11,
                        fontWeight: 600,
                      },
                    }}
                  />
                  <YAxis
                    yAxisId="right1"
                    orientation="right"
                    tick={{ fontSize: 11, fill: "#b45309" }}
                    stroke="#b45309"
                    width={50}
                    label={{
                      value: units.temp,
                      angle: 90,
                      position: "insideRight",
                      style: { fill: "#b45309", fontSize: 11, fontWeight: 600 },
                    }}
                  />
                  <YAxis
                    yAxisId="right2"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "#1d5fa7" }}
                    stroke="#1d5fa7"
                    width={48}
                    label={{
                      value: "WC %",
                      angle: 90,
                      position: "insideRight",
                      style: { fill: "#1d5fa7", fontSize: 11, fontWeight: 600 },
                    }}
                  />
                </>
              )}

              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: 4,
                  fontSize: 12,
                  color: darkMode ? "#f1f5f9" : "#102a43",
                }}
              />

              {activeSeries.map((s) =>
                hiddenSeries[s.key] ? null : (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    yAxisId={s.yAxisId}
                    stroke={s.color}
                    strokeWidth={2.2}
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
      <div className="shrink-0 px-3 py-1.5 bg-[#f4f6f9] dark:bg-[#252e3a] border-t border-[#cbd2d9] dark:border-[#334155] flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPlotView("production")}
            className={`px-3 py-1 rounded font-semibold transition-colors ${
              plotView === "production"
                ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                : "text-[#52606d] dark:text-slate-300 hover:bg-[#e4e7ec] dark:hover:bg-[#334155]"
            }`}
          >
            Plot 1 · Rates & Pressure
          </button>
          <button
            onClick={() => setPlotView("process")}
            className={`px-3 py-1 rounded font-semibold transition-colors ${
              plotView === "process"
                ? "bg-[#2b3440] text-white dark:bg-slate-200 dark:text-[#102a43]"
                : "text-[#52606d] dark:text-slate-300 hover:bg-[#e4e7ec] dark:hover:bg-[#334155]"
            }`}
          >
            Plot 2 · Pressure, Temp & Water Cut
          </button>
        </div>

        <span className="text-[#616e7c] dark:text-slate-400 font-mono tabular-nums hidden sm:inline">
          {rows.length.toLocaleString("en-US")} samples in window
        </span>
      </div>
    </section>
  );
};
