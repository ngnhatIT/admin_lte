// Form core (spec §5): RHF + Zod, vòng đời Ready → Submitting → Saved / Failed / Conflict / Unknown (§5.4).
import { useCallback, useEffect, useMemo, useRef, useState, type BaseSyntheticEvent } from 'react';
import { useForm, type FieldErrors, type FieldValues, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { isApiError } from '../../platform/api';

export type FormPhase = 'ready' | 'submitting' | 'failed' | 'conflict' | 'unknown' | 'saved';

export interface FormFailure {
  /** Đã dịch; null nếu mọi lỗi đã gắn vào field. */
  message: string | null;
  /** Correlation ID (UX-12). */
  reference?: string;
}

export interface SummaryItem {
  name: string;
  message: string;
}

export interface UseEntityFormOptions<S extends z.ZodType<FieldValues, FieldValues>, Saved> {
  schema: S;
  defaultValues: z.infer<S>;
  /** Gọi API; ném ApiError khi lỗi. Không bao giờ được retry tự động (FM-18, PC-25). */
  submit: (values: z.infer<S>) => Promise<Saved>;
  /** Canonical response → giá trị form; thành baseline mới (FM-17, FM-25). */
  toFormValues: (saved: Saved) => z.infer<S>;
  /**
   * Unknown outcome: nhận giá trị đã gửi, hỏi lại server bản ghi đã commit chưa ("Kiểm tra lại"). Trả bản ghi nếu đã lưu, null nếu chưa.
   * Không có hàm này thì không có nút kiểm tra, và form vẫn không cho gửi lại.
   */
  verify?: (submitted: z.infer<S>) => Promise<Saved | null>;
  onSaved?: (saved: Saved) => void;
  /** P0-7: form sửa không gửi gì khi chưa đổi gì (tránh PATCH `{}` làm tăng version / đổi trạng thái). */
  editing?: boolean;
}

/** Lỗi lồng nhau → danh sách phẳng theo path, dùng cho error summary (FM-11). */
export function flattenErrors(errors: FieldErrors, prefix = ''): SummaryItem[] {
  const out: SummaryItem[] = [];
  for (const [k, v] of Object.entries(errors)) {
    if (!v || typeof v !== 'object') continue;
    const name = prefix ? `${prefix}.${k}` : k;
    const e = v as { message?: unknown };
    if (typeof e.message === 'string' && e.message) out.push({ name, message: e.message });
    else out.push(...flattenErrors(v as FieldErrors, name));
  }
  return out;
}

export function useEntityForm<S extends z.ZodType<FieldValues, FieldValues>, Saved>(
  o: UseEntityFormOptions<S, Saved>,
) {
  type V = z.infer<S>;
  const form = useForm<V>({
    resolver: zodResolver(o.schema) as never,
    defaultValues: o.defaultValues as never,
    // FM-09: validate khi blur và submit; đã có lỗi thì revalidate khi change. Không báo required lúc mở form.
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });
  const [phase, setPhase] = useState<FormPhase>('ready');
  const [failure, setFailure] = useState<FormFailure | null>(null);
  const [checking, setChecking] = useState(false);
  /** U4: kết quả lần "Kiểm tra lại" gần nhất mà người dùng phải được báo. */
  const [checkNote, setCheckNote] = useState<'notSaved' | 'checkFailed' | null>(null);
  const inFlight = useRef(false);
  const submitted = useRef<V | null>(null);
  const opts = useRef(o);
  useEffect(() => {
    opts.current = o;
  });

  const settle = useCallback(
    (saved: Saved) => {
      // FM-17: baseline lấy từ phản hồi chuẩn của server, không phải từ draft.
      form.reset(opts.current.toFormValues(saved) as never);
      setFailure(null);
      setCheckNote(null);
      setPhase('saved');
      opts.current.onSaved?.(saved);
    },
    [form],
  );

  const known = useMemo(() => new Set(Object.keys(o.defaultValues)), [o.defaultValues]);

  const run = async (values: V) => {
    // FM-18: khóa gửi trùng (ref để chặn cả click kép trong cùng một tick) và không gửi lại khi chưa rõ kết quả.
    if (inFlight.current || phase === 'unknown') return;
    if (opts.current.editing && !form.formState.isDirty && phase !== 'conflict') return;
    inFlight.current = true;
    submitted.current = values;
    setCheckNote(null);
    setPhase('submitting');
    setFailure(null);
    try {
      settle(await opts.current.submit(values));
    } catch (e) {
      if (!isApiError(e)) {
        setFailure({ message: null });
        setPhase('failed');
        return;
      }
      const reference = e.correlationId;
      if (e.outcome === 'unknown') {
        setFailure({ message: e.safeMessage, reference });
        setPhase('unknown');
        return;
      }
      // FM-11: lỗi server gắn đúng field path; lỗi không ánh xạ được hiện ở mức form.
      const unmapped: string[] = [];
      let first: string | null = null;
      for (const [path, message] of Object.entries(e.fieldErrors ?? {})) {
        if (known.has(path.split('.')[0] ?? path)) {
          form.setError(path as Path<V>, { type: 'server', message });
          first ??= path;
        } else unmapped.push(message);
      }
      // FM-15: draft được giữ nguyên (không reset).
      setFailure({
        message: first && !unmapped.length ? null : unmapped.join(' ') || e.safeMessage,
        reference,
      });
      setPhase(e.category === 'conflict' ? 'conflict' : 'failed');
      if (first) form.setFocus(first as Path<V>);
    } finally {
      inFlight.current = false;
    }
  };
  const onSubmit = (e?: BaseSyntheticEvent) => form.handleSubmit(run)(e);

  /** "Kiểm tra lại" sau unknown outcome (UX-05): chỉ đọc, không gửi lại mutation. */
  const check = useCallback(async () => {
    const verify = opts.current.verify;
    if (!verify) return;
    setChecking(true);
    setCheckNote(null);
    try {
      const saved = await verify(submitted.current as V);
      if (saved) settle(saved);
      else {
        // Chắc chắn chưa lưu: draft còn nguyên, cho phép gửi lại.
        setFailure(null);
        setCheckNote('notSaved');
        setPhase('ready');
      }
    } catch {
      // Không kiểm tra được: giữ unknown (không cho gửi lại) và báo cho người dùng.
      setCheckNote('checkFailed');
    } finally {
      setChecking(false);
    }
  }, [settle]);

  /** Bỏ draft, nạp giá trị mới làm baseline (vd. "Lấy bản mới nhất" khi conflict). */
  const resetTo = useCallback(
    (values: V) => {
      form.reset(values as never);
      setFailure(null);
      setPhase('ready');
    },
    [form],
  );

  const errors = form.formState.errors;
  const summary = useMemo(
    () => (form.formState.submitCount > 0 ? flattenErrors(errors) : []),
    [errors, form.formState.submitCount],
  );

  return {
    form,
    phase,
    failure,
    onSubmit,
    check,
    resetTo,
    checking,
    /** U4: vừa kiểm tra xong và bản ghi chưa được lưu. */
    notSaved: checkNote === 'notSaved',
    /** U4: lần kiểm tra vừa rồi không đọc được kết quả. */
    checkFailed: checkNote === 'checkFailed',
    summary,
    /** FM-17: dẫn xuất từ so sánh với baseline. */
    isDirty: form.formState.isDirty,
    /** Nút Lưu: khóa khi đang gửi hoặc chưa rõ kết quả. */
    submitDisabled: phase === 'submitting' || phase === 'unknown',
  };
}

/** FM-25: partial update chỉ gồm field được phép và thực sự đổi so với baseline; phân biệt omitted với null. */
export function buildPatch<V extends Record<string, unknown>, K extends keyof V>(
  baseline: V,
  values: V,
  allow: readonly K[],
): Partial<Pick<V, K>> {
  const patch: Partial<Pick<V, K>> = {};
  for (const k of allow) if (!Object.is(baseline[k], values[k])) patch[k] = values[k];
  return patch;
}
