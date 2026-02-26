"use client";

import { useState, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
} from "recharts";

export interface IntakeYearChartDatum {
  Year: number;
  Families: number;
}

type ChartType = "bar" | "horizontalBar" | "line" | "pie";

interface IntakeYearChartProps {
  data: IntakeYearChartDatum[];
  title?: string;
  subheading?: string;
  selectedYear?: number | null;
  onFilterChange?: (year: number | null) => void;
}

const CHART_PALETTE = [
  "#1F77B4",
  "#FF7F0E",
  "#2CA02C",
  "#D62728",
  "#9467BD",
  "#8C564B",
  "#E377C2",
  "#7F7F7F",
];

const TOOLTIP_STYLE = {
  backgroundColor: "#fff",
  border: "1px solid #e5e7eb",
  borderRadius: "8px",
  fontSize: "13px",
};

function formatYear(value: number): string {
  return value === 0 ? "Unknown" : String(value);
}

const HIGHLIGHT_COLOR = "#0f172a";

export default function IntakeYearChart({
  data,
  title = "Families by Family Intake Year",
  subheading,
  selectedYear = null,
  onFilterChange,
}: IntakeYearChartProps) {
  const [chartType, setChartType] = useState<ChartType>("bar");

  const chartData = data.map((d) => ({
    ...d,
    YearLabel: formatYear(d.Year),
  }));

  const handleClick = useCallback(
    (year: number) => {
      if (onFilterChange) onFilterChange(selectedYear === year ? null : year);
    },
    [onFilterChange, selectedYear]
  );

  if (!chartData || chartData.length === 0) {
    return null;
  }

  const renderChart = () => {
    const margin = { top: 12, right: 12, left: 8, bottom: 8 };

    if (chartType === "bar") {
      return (
        <BarChart data={chartData} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="YearLabel"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number) => [value, "Families"]}
            labelFormatter={(label) => `Year: ${label}`}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar
            dataKey="Families"
            name="Families"
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
            onClick={(e: { payload?: { Year: number } }, index?: number) => {
              const year =
                e?.payload?.Year ??
                (typeof index === "number" && chartData[index]
                  ? chartData[index].Year
                  : undefined);
              if (year != null) handleClick(year);
            }}
            cursor={onFilterChange ? "pointer" : undefined}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={index}
                fill={
                  selectedYear === entry.Year
                    ? HIGHLIGHT_COLOR
                    : CHART_PALETTE[index % CHART_PALETTE.length]
                }
              />
            ))}
          </Bar>
        </BarChart>
      );
    }

    if (chartType === "horizontalBar") {
      return (
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ ...margin, left: 50 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
            allowDecimals={false}
          />
          <YAxis
            type="category"
            dataKey="YearLabel"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
            width={48}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number) => [value, "Families"]}
            labelFormatter={(label) => `Year: ${label}`}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar
            dataKey="Families"
            name="Families"
            radius={[0, 6, 6, 0]}
            maxBarSize={24}
            onClick={(e: { payload?: { Year: number } }, index?: number) => {
              const year =
                e?.payload?.Year ??
                (typeof index === "number" && chartData[index]
                  ? chartData[index].Year
                  : undefined);
              if (year != null) handleClick(year);
            }}
            cursor={onFilterChange ? "pointer" : undefined}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={index}
                fill={
                  selectedYear === entry.Year
                    ? HIGHLIGHT_COLOR
                    : CHART_PALETTE[index % CHART_PALETTE.length]
                }
              />
            ))}
          </Bar>
        </BarChart>
      );
    }

    if (chartType === "line") {
      return (
        <LineChart data={chartData} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="YearLabel"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number) => [value, "Families"]}
            labelFormatter={(label) => `Year: ${label}`}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Line
            type="monotone"
            dataKey="Families"
            name="Families"
            stroke={CHART_PALETTE[0]}
            strokeWidth={2}
            dot={(props: { payload?: { Year: number }; cx?: number; cy?: number }) => {
              const { payload, cx, cy } = props;
              const selected = payload != null && selectedYear === payload.Year;
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={selected ? 6 : 4}
                  fill={selected ? HIGHLIGHT_COLOR : CHART_PALETTE[0]}
                  strokeWidth={0}
                  style={onFilterChange ? { cursor: "pointer" } : undefined}
                  onClick={() =>
                    payload != null && handleClick(payload.Year)
                  }
                />
              );
            }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      );
    }

    // pie
    return (
      <PieChart margin={{ top: 12, right: 12, bottom: 12, left: 12 }}>
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(value: number, name: string) => [
            value,
            `${name} (Families)`,
          ]}
          labelFormatter={(label) => `Year: ${label}`}
        />
        <Legend wrapperStyle={{ fontSize: "12px" }} />
        <Pie
          data={chartData}
          dataKey="Families"
          nameKey="YearLabel"
          cx="50%"
          cy="50%"
          outerRadius={95}
          label={({ YearLabel, Families }) => `${YearLabel}: ${Families}`}
          onClick={(entry: { Year?: number }) =>
            entry?.Year != null && handleClick(entry.Year)
          }
          style={onFilterChange ? { cursor: "pointer" } : undefined}
        >
          {chartData.map((entry, index) => (
            <Cell
              key={index}
              fill={
                selectedYear === entry.Year
                  ? HIGHLIGHT_COLOR
                  : CHART_PALETTE[index % CHART_PALETTE.length]
              }
            />
          ))}
        </Pie>
      </PieChart>
    );
  };

  return (
    <div className="dashboard-chart-card-inner">
      <div className="dashboard-chart-header">
        <div className="dashboard-chart-headings">
          <h3 className="dashboard-chart-title">{title}</h3>
          {subheading && (
            <p className="dashboard-chart-subheading">{subheading}</p>
          )}
        </div>
        <div className="dashboard-chart-type-toggle">
          <button
            type="button"
            className={`dashboard-chart-toggle-btn ${chartType === "bar" ? "active" : ""}`}
            onClick={() => setChartType("bar")}
          >
            Vertical
          </button>
          <button
            type="button"
            className={`dashboard-chart-toggle-btn ${chartType === "horizontalBar" ? "active" : ""}`}
            onClick={() => setChartType("horizontalBar")}
          >
            Horizontal
          </button>
          <button
            type="button"
            className={`dashboard-chart-toggle-btn ${chartType === "line" ? "active" : ""}`}
            onClick={() => setChartType("line")}
          >
            Line
          </button>
          <button
            type="button"
            className={`dashboard-chart-toggle-btn ${chartType === "pie" ? "active" : ""}`}
            onClick={() => setChartType("pie")}
          >
            Pie
          </button>
        </div>
      </div>
      <div className="dashboard-chart-wrap">
        <ResponsiveContainer width="100%" height={252}>
          {renderChart()}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
