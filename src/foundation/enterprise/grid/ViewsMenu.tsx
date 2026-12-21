import { useEffect, useId, useRef, useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../ui/action/Button';
import { IconButton } from '../../ui/action/IconButton';
import { Input } from '../../ui/input/Input';
import { AlertDialog } from '../../ui/overlay/AlertDialog';
import { MAX_NAME, MAX_VIEWS, type SavedView } from './views';

/** DG-08: lưu cấu hình hiện tại thành tên riêng, áp lại bằng một thao tác. */
export function ViewsMenu({
  views,
  onApply,
  onSave,
  onDelete,
}: {
  views: SavedView[];
  onApply: (v: SavedView) => void;
  /** Trả false khi bị từ chối (tên rỗng, đầy). */
  onSave: (name: string) => boolean;
  onDelete: (name: string) => void;
}) {
  const { t } = useTranslation('grid');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  // P2: xóa hoặc ghi đè chế độ xem đã lưu phải được xác nhận.
  const [confirm, setConfirm] = useState<{ kind: 'delete' | 'overwrite'; name: string } | null>(
    null,
  );
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  // onSave trả false (tên rỗng sau khi cắt, đã đủ số lượng): báo ngay tại ô tên.
  const [saveError, setSaveError] = useState(false);
  const save = (n: string) => {
    const ok = onSave(n);
    if (ok) setName('');
    setSaveError(!ok);
  };

  const full = views.length >= MAX_VIEWS && !views.some((v) => v.name === name.trim());
  return (
    <div
      ref={root}
      className="relative"
      // Focus rời khỏi menu thì đóng; hộp xác nhận (portal) đang mở thì giữ nguyên để focus trả về được.
      onBlur={(e) => {
        if (!confirm && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <Button
        ref={button}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        leadingIcon={<Bookmark aria-hidden className="size-4" />}
        onClick={() => setOpen((o) => !o)}
      >
        {t('views.title')}
      </Button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label={t('views.title')}
          tabIndex={-1}
          className="bg-surface border-border absolute right-0 z-20 mt-1 flex w-72 max-sm:fixed max-sm:inset-x-4 max-sm:w-auto flex-col gap-2 rounded-lg border p-3 shadow-md"
        >
          {views.length === 0 && <p className="text-text-secondary text-sm">{t('views.empty')}</p>}
          {views.map((v) => (
            <div key={v.name} className="flex items-center gap-1">
              <Button
                size="sm"
                title={v.name}
                className="min-w-0 flex-1 [&>span]:min-w-0 [&>span]:flex-1"
                onClick={() => {
                  onApply(v);
                  setOpen(false);
                  button.current?.focus();
                }}
              >
                <span className="min-w-0 truncate">{v.name}</span>
              </Button>
              <IconButton
                size="sm"
                label={t('views.delete', { name: v.name })}
                icon={<Trash2 aria-hidden className="size-4" />}
                onClick={() => setConfirm({ kind: 'delete', name: v.name })}
              />
            </div>
          ))}
          <form
            className="border-border flex flex-col gap-2 border-t pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (views.some((v) => v.name === name.trim()))
                setConfirm({ kind: 'overwrite', name: name.trim() });
              else {
                // Lưu xong ô tên rỗng nên nút Lưu bị khóa: đưa focus về ô tên trước, kẻo focus rơi ra ngoài và onBlur đóng menu.
                e.currentTarget.querySelector('input')?.focus();
                save(name);
              }
            }}
          >
            <Input
              label={t('views.name')}
              value={name}
              maxLength={MAX_NAME}
              onChange={(e) => {
                setName(e.target.value);
                setSaveError(false);
              }}
              error={saveError ? t('views.saveFailed') : undefined}
              helper={full ? t('views.full', { max: MAX_VIEWS }) : undefined}
            />
            <Button size="sm" type="submit" disabled={!name.trim() || full}>
              {t('views.save')}
            </Button>
          </form>
        </div>
      )}
      {confirm && (
        <AlertDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={t(confirm.kind === 'delete' ? 'views.deleteTitle' : 'views.overwriteTitle', {
            name: confirm.name,
          })}
          description={confirm.kind === 'overwrite' ? t('views.overwriteDescription') : undefined}
          confirmLabel={t(
            confirm.kind === 'delete' ? 'views.deleteConfirm' : 'views.overwriteConfirm',
          )}
          cancelLabel={t('views.cancel')}
          tone={confirm.kind === 'delete' ? 'danger' : 'default'}
          onConfirm={() => {
            if (confirm.kind === 'delete') onDelete(confirm.name);
            else save(confirm.name);
          }}
        />
      )}
    </div>
  );
}
