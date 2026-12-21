import type { TFunction } from 'i18next';
import type { Report } from '../api';

export interface ReportRow {
  metric: string;
  group: string;
  value: number;
}

/**
 * Một bảng phẳng dùng chung cho bảng số liệu trên trang và file CSV. Nhóm theo thời gian giữ khóa ISO
 * gốc (YYYY-MM-DD / YYYY-MM): nhãn rút gọn kiểu "21/12" chỉ dành cho trục biểu đồ, Excel dễ đọc sai.
 */
export function reportRows(r: Report, t: TFunction) {
  return [
    ...r.newUsers.map((b) => ({
      metric: t('metric.newUsers'),
      group: b.key,
      value: b.count,
    })),
    ...r.productsByCategory.map((b) => ({
      metric: t('metric.productsByCategory'),
      group: t(`category.${b.key}`, { defaultValue: b.key }),
      value: b.count,
    })),
    ...r.productsByStatus.map((b) => ({
      metric: t('metric.productsByStatus'),
      group: t(`status.${b.key}`, { defaultValue: b.key }),
      value: b.count,
    })),
    ...(r.actionsByType ?? []).map((b) => ({
      metric: t('metric.actionsByType'),
      group: t(`action.${b.key}`, { defaultValue: b.key }),
      value: b.count,
    })),
  ] satisfies ReportRow[];
}

export interface Slice {
  label: string;
  value: number;
}

/** §3.1: palette chart chỉ có 6 slot. Giữ `keep` lát lớn nhất, phần còn lại gộp vào "Khác", không sinh màu mới. */
export function topSlices(data: readonly Slice[], otherLabel: string, keep = 5): Slice[] {
  const sorted = data.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  if (sorted.length <= keep + 1) return sorted;
  return [
    ...sorted.slice(0, keep),
    { label: otherLabel, value: sorted.slice(keep).reduce((n, d) => n + d.value, 0) },
  ];
}
