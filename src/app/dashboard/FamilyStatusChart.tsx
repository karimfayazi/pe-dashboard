"use client";

import { useState } from "react";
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

export interface FamilyStatusChartDatum {
  Status: string;
  Families: number;
}

type ChartType = "bar" | "horizontalBar" | "line" | "pie";

interface FamilyStatusChartProps {
  data: FamilyStatusChartDatum[];
  title?: string;
  subheading?: string;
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

export default function FamilyStatusChart({
  data,
  title = "Families by Progress Status",
  subheading,
}: FamilyStatusChartProps) {
  const [chartType, setChartType] = useState<ChartType>("bar");

  if (!data || data.length === 0) {
    return null;
  }

  const renderChart = () => {
    const margin = { top: 12, right: 12, left: 8, bottom: 8 };

    if (chartType === "bar") {
      return (
        <BarChart data={data} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="Status"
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
            labelFormatter={(label) => `Status: ${label}`}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar
            dataKey="Families"
            name="Families"
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
          >
            {data.map((_, index) => (
              <Cell
                key={index}
                fill={CHART_PALETTE[index % CHART_PALETTE.length]}
              />
            ))}
          </Bar>
        </BarChart>
      );
    }

    if (chartType === "horizontalBar") {
      return (
        <BarChart
          data={data}
          layout="vertical"
          margin={{ ...margin, left: 60 }}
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
            dataKey="Status"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
            width={55}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number) => [value, "Families"]}
            labelFormatter={(label) => `Status: ${label}`}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar
            dataKey="Families"
            name="Families"
            radius={[0, 6, 6, 0]}
            maxBarSize={24}
          >
            {data.map((_, index) => (
              <Cell
                key={index}
                fill={CHART_PALETTE[index % CHART_PALETTE.length]}
              />
            ))}
          </Bar>
        </BarChart>
      );
    }

    if (chartType === "line") {
      return (
        <LineChart data={data} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="Status"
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
            labelFormatter={(label) => `Status: ${label}`}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Line
            type="monotone"
            dataKey="Families"
            name="Families"
            stroke={CHART_PALETTE[0]}
            strokeWidth={2}
            dot={{ fill: CHART_PALETTE[0], strokeWidth: 0, r: 4 }}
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
          labelFormatter={(label) => `Status: ${label}`}
        />
        <Legend wrapperStyle={{ fontSize: "12px" }} />
        <Pie
          data={data}
          dataKey="Families"
          nameKey="Status"
          cx="50%"
          cy="50%"
          outerRadius={95}
          label={({ Status, Families }) => `${Status}: ${Families}`}
        >
          {data.map((_, index) => (
            <Cell
              key={index}
              fill={CHART_PALETTE[index % CHART_PALETTE.length]}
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
