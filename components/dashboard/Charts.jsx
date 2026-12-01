"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, titleCase } from "@/lib/utils";

const BURGUNDY = "#8B2635";
const GOLD = "#E8A23A";
const CHARCOAL = "#5A5752";

const axisProps = {
  tick: { fontSize: 11, fill: "#8b8783" },
  axisLine: false,
  tickLine: false,
};

function currencyTooltip(value, name) {
  if (name?.toLowerCase().includes("revenue")) return formatCurrency(value);
  return value;
}

export function RevenueAreaChart({ data, dataKey = "revenue", xKey = "label", label = "Revenue" }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BURGUNDY} stopOpacity={0.28} />
              <stop offset="100%" stopColor={BURGUNDY} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" vertical={false} />
          <XAxis dataKey={xKey} {...axisProps} minTickGap={24} />
          <YAxis {...axisProps} width={54} tickFormatter={(value) => (dataKey === "revenue" ? `$${value}` : value)} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: "1px solid #E7E6E4", fontSize: 12 }}
            formatter={(value, name) => [currencyTooltip(value, name), label]}
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            name={label}
            stroke={BURGUNDY}
            strokeWidth={2}
            fill="url(#revenueFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueBarChart({ data, dataKey = "revenue", xKey = "label", label = "Revenue" }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" vertical={false} />
          <XAxis dataKey={xKey} {...axisProps} />
          <YAxis {...axisProps} width={54} tickFormatter={(value) => `$${value}`} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: "1px solid #E7E6E4", fontSize: 12 }}
            formatter={(value, name) => [currencyTooltip(value, name), label]}
            cursor={{ fill: "rgba(139,38,53,0.05)" }}
          />
          <Bar dataKey={dataKey} name={label} fill={GOLD} radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function OrdersBarChart({ data }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" vertical={false} />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} width={40} allowDecimals={false} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: "1px solid #E7E6E4", fontSize: 12 }}
            cursor={{ fill: "rgba(139,38,53,0.05)" }}
          />
          <Bar dataKey="orders" name="Orders" fill={BURGUNDY} radius={[6, 6, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PopularItemsChart({ data }) {
  const rows = (data || []).map((item) => ({
    ...item,
    shortName: item.name.length > 22 ? `${item.name.slice(0, 21)}…` : item.name,
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" horizontal={false} />
          <XAxis type="number" {...axisProps} allowDecimals={false} />
          <YAxis type="category" dataKey="shortName" {...axisProps} width={132} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: "1px solid #E7E6E4", fontSize: 12 }}
            formatter={(value) => [`${value} plates`, "Sold"]}
            cursor={{ fill: "rgba(139,38,53,0.05)" }}
          />
          <Bar dataKey="quantity" name="Sold" fill={BURGUNDY} radius={[0, 6, 6, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReservationTrendChart({ data }) {
  const rows = (data || []).map((row) => ({
    ...row,
    label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
      new Date(`${row.date}T00:00:00.000Z`)
    ),
  }));

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" vertical={false} />
          <XAxis dataKey="label" {...axisProps} minTickGap={16} />
          <YAxis {...axisProps} width={40} allowDecimals={false} />
          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7E6E4", fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line
            type="monotone"
            dataKey="reservations"
            name="Reservations"
            stroke={BURGUNDY}
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="guests"
            name="Guests"
            stroke={GOLD}
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const STATUS_COLORS = {
  pending: "#D68C26",
  confirmed: "#3B82F6",
  preparing: "#6366F1",
  ready: "#10B981",
  out_for_delivery: "#06B6D4",
  completed: "#059669",
  cancelled: "#DC2626",
};

export function OrderStatusChart({ data }) {
  const rows = (data || []).map((row) => ({
    ...row,
    label: titleCase(row.status),
  }));

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval={0} tick={{ fontSize: 9, fill: "#8b8783" }} />
          <YAxis {...axisProps} width={36} allowDecimals={false} />
          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7E6E4", fontSize: 12 }} />
          <Bar dataKey="count" name="Orders" radius={[6, 6, 0, 0]} maxBarSize={40}>
            {rows.map((row) => (
              <Cell key={row.status} fill={STATUS_COLORS[row.status] || CHARCOAL} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
