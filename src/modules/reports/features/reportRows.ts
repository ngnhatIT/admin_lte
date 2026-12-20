import type { TFunction } from 'i18next';
import type { Report } from '../api';

export interface ReportRow {
  metric: string;
  group: string;
  value: number;
}

/** Một bảng phẳng dùng chung cho bảng số liệu trên trang và file CSV. */
export function reportRows(r: Report, t: TFunction, bucketLabel: (key: string) => string) {
  return [
    ...r.newUsers.map((b) => ({
      metric: t('metric.newUsers'),
      group: bucketLabel(b.key),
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
