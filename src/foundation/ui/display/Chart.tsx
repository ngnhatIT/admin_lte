import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ChartDatum {
  label: string;
  value: number;
}

export interface ChartProps {
  kind: 'area' | 'donut';
  title: string;
  data: readonly ChartDatum[];
  valueFormat?: (n: number) => string;
  /** Câu hiện thay hình khi không có số liệu (mảng rỗng hoặc toàn 0). */
  emptyLabel?: string;
}

// Màu theo token chart-1…6 (DS-01: không HEX). Hình vẽ aria-hidden và không focus được
// (tắt accessibilityLayer/tabindex của Recharts); dữ liệu đọc qua bảng ẩn.
const color = (i: number) => `var(--chart-${(i % 6) + 1})`;
const axis = { fontSize: 12, fill: 'var(--text-secondary)' };
const tip = {
  contentStyle: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 6,
    color: 'var(--text)',
    fontSize: 12,
  },
};

/**
 * Biểu đồ dashboard (V2). Default export để nơi dùng `lazy()` tách Recharts khỏi initial JS;
 * không re-export từ `ui/index.ts` vì sẽ kéo Recharts vào mọi trang.
 */
export default function Chart({
  kind,
  title,
  data,
  valueFormat = String,
  emptyLabel,
}: ChartProps) {
  const id = useId();
  const rows = data.map((d) => ({ ...d }));
  if (emptyLabel && data.every((d) => d.value === 0))
    return (
      <figure aria-label={title} className="m-0">
        <p className="text-text-secondary flex h-64 items-center justify-center text-sm">
          {emptyLabel}
        </p>
      </figure>
    );
  return (
    <figure aria-labelledby={id} className="m-0">
      <div aria-hidden className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'area' ? (
            <AreaChart
              data={rows}
              accessibilityLayer={false}
              margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
            >
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
              <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip {...tip} formatter={(v) => [valueFormat(Number(v)), title]} />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color(0)}
                fill={color(0)}
                fillOpacity={0.15}
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          ) : (
            <PieChart accessibilityLayer={false}>
              <Tooltip {...tip} formatter={(v, name) => [valueFormat(Number(v)), name]} />
              {/* DS-10: số hiện ngay ở chú giải, không chỉ trong tooltip khi hover. */}
              <Legend
                wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }}
                formatter={(name, entry) =>
                  `${name}: ${valueFormat(Number((entry.payload as { value?: number })?.value ?? 0))}`
                }
              />
              <Pie
                data={rows}
                dataKey="value"
                nameKey="label"
                rootTabIndex={-1}
                innerRadius="55%"
                outerRadius="80%"
                stroke="var(--surface)"
                isAnimationActive={false}
              >
                {rows.map((d, i) => (
                  <Cell key={d.label} fill={color(i)} />
                ))}
              </Pie>
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption id={id}>{title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{valueFormat(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
