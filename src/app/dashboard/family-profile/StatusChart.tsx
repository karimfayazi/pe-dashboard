"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { StatusCount } from "@/lib/familyProfileRepo";

const COLORS = [
  "#0B3D2E",
  "#166534",
  "#15803d",
  "#22c55e",
  "#84cc16",
  "#eab308",
  "#f59e0b",
  "#6b7280",
];

interface StatusChartProps {
  data: StatusCount[];
}

export default function StatusChart({ data }: StatusChartProps) {
  return (
    <div className="fp-chart-wrap">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart
          data={data}
          margin={{ top: 12, right: 12, left: 8, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="Status"
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#9ca3af" }}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#fff",
              border: "1px solid #e5e7eb",
              borderRadius: "8px",
              fontSize: "13px",
            }}
            formatter={(value: number) => [value, "Families"]}
            labelFormatter={(label) => `Status: ${label}`}
          />
          <Bar dataKey="Families" radius={[4, 4, 0, 0]} maxBarSize={56}>
            {data.map((_, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
