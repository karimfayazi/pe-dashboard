"use client";

import { useCallback } from "react";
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
} from "recharts";

export interface FdpApprovedByYearDatum {
  year: number;
  familyCount: number;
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

const HIGHLIGHT_COLOR = "#0f172a";

const TOOLTIP_STYLE = {
  backgroundColor: "#fff",
  border: "1px solid #e5e7eb",
  borderRadius: "8px",
  fontSize: "13px",
};

interface FdpApprovedByYearChartProps {
  data: FdpApprovedByYearDatum[];
  title?: string;
  subheading?: string;
  selectedYear?: number | null;
  onFilterChange?: (year: number | null) => void;
}

export default function FdpApprovedByYearChart({
  data,
  title = "FDP Approved Families by Year",
  subheading = "Based on FDP_APPROVED_DATE",
  selectedYear = null,
  onFilterChange,
}: FdpApprovedByYearChartProps) {
  const handleClick = useCallback(
    (year: number) => {
      if (onFilterChange) onFilterChange(selectedYear === year ? null : year);
    },
    [onFilterChange, selectedYear]
  );

  if (!data || data.length === 0) {
    return null;
  }

  const margin = { top: 12, right: 12, left: 8, bottom: 8 };

  return (
    <div className="dashboard-chart-card-inner">
      <div className="dashboard-chart-header">
        <div className="dashboard-chart-headings">
          <h3 className="dashboard-chart-title">{title}</h3>
          {subheading && (
            <p className="dashboard-chart-subheading">{subheading}</p>
          )}
        </div>
      </div>
      <div className="dashboard-chart-wrap">
        <ResponsiveContainer width="100%" height={252}>
          <BarChart data={data} margin={margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="year"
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
              dataKey="familyCount"
              name="Families"
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
              onClick={(e: { payload?: { year: number } }, index?: number) => {
                const year =
                  e?.payload?.year ??
                  (typeof index === "number" && data[index]
                    ? data[index].year
                    : undefined);
                if (year != null) handleClick(year);
              }}
              cursor={onFilterChange ? "pointer" : undefined}
            >
              {data.map((entry, index) => (
                <Cell
                  key={index}
                  fill={
                    selectedYear === entry.year
                      ? HIGHLIGHT_COLOR
                      : CHART_PALETTE[index % CHART_PALETTE.length]
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
