// Bộ chọn quyền theo resource. Quyền khác `read` kéo theo `<resource>.read`; bỏ `read` thì bỏ cả nhóm.
import { forwardRef, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Checkbox } from '@/foundation/ui/input/Checkbox';

const resourceOf = (p: string) => p.split('.')[0] ?? p;

export function togglePermission(value: string[], p: string, on: boolean): string[] {
  const res = resourceOf(p);
  const read = `${res}.read`;
  const set = new Set(value);
  if (on) {
    set.add(p);
    if (p !== read) set.add(read);
  } else if (p === read) {
    for (const v of value) if (resourceOf(v) === res) set.delete(v);
  } else set.delete(p);
  return [...set];
}

export const PermissionPicker = forwardRef<
  HTMLDivElement,
  {
    catalog: string[];
    value: string[];
    onChange: (next: string[]) => void;
    disabled?: boolean;
    error?: string;
    /** Quyền của người đang sửa: chỉ được thêm quyền trong tập này (R1). Bỏ trống = không giới hạn. */
    own?: string[];
    /** id của heading đặt tên cho nhóm quyền. */
    labelledBy?: string;
  }
>(function PermissionPicker({ catalog, value, onChange, disabled, error, own, labelledBy }, ref) {
  const errId = useId();
  const { t } = useTranslation('roles');
  const addable = (p: string) => !own || own.includes(p) || value.includes(p);
  const groups = [...new Set(catalog.map(resourceOf))].map((res) => ({
    res,
    items: catalog.filter((p) => resourceOf(p) === res),
  }));
  return (
    // A3 (FM-11): nhận ref để liên kết trong tóm tắt lỗi focus được; lỗi gắn aria-describedby.
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-labelledby={labelledBy}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errId : undefined}
      className="flex flex-col gap-2 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map(({ res, items }) => {
          const on = items.filter((p) => value.includes(p)).length;
          return (
            <fieldset
              key={res}
              disabled={disabled}
              className="border-border bg-surface flex min-w-0 flex-col gap-2 rounded-md border p-3"
            >
              <legend className="sr-only">{t(`resource.${res}`, { defaultValue: res })}</legend>
              <Checkbox
                label={<strong>{t(`resource.${res}`, { defaultValue: res })}</strong>}
                checked={on === items.length ? true : on === 0 ? false : 'indeterminate'}
                disabled={disabled}
                onCheckedChange={(c) =>
                  onChange(
                    c === true
                      ? [...new Set([...value, ...items.filter(addable)])]
                      : value.filter((v) => !items.includes(v)),
                  )
                }
              />
              <div className="border-border flex flex-col gap-2 border-l pl-3">
                {items.map((p) => (
                  <Checkbox
                    key={p}
                    label={t(`action.${p.split('.')[1] ?? ''}`, {
                      defaultValue: p.split('.')[1] ?? p,
                    })}
                    checked={value.includes(p)}
                    disabled={disabled || !addable(p)}
                    onCheckedChange={(c) => onChange(togglePermission(value, p, c === true))}
                  />
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
      {error && (
        <p id={errId} role="alert" className="text-danger-fg text-sm">
          {error}
        </p>
      )}
    </div>
  );
});
