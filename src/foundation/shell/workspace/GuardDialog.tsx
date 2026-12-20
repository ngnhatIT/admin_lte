import * as RA from '@radix-ui/react-alert-dialog';
import { useTranslation } from 'react-i18next';
import { useReturnFocus } from '../../ui/overlay/useReturnFocus';
import type { useWorkspace } from './useWorkspace';

type Workspace = ReturnType<typeof useWorkspace>;

const btn = 'min-h-10 rounded-md border px-4 text-sm border-control-border hover:bg-row-hover';

/** FM-19: Tiếp tục / Bỏ thay đổi / Lưu và đóng. Tab đang gửi dữ liệu thì không được đóng (WS-09). */
export function GuardDialog({ ws }: { ws: Workspace }) {
  const { t } = useTranslation();
  const g = ws.guard;
  const returnFocus = useReturnFocus(g !== null, false);
  const name =
    g && ws.labels[g.scopeId]
      ? ws.labels[g.scopeId]
      : g?.title
        ? `${t(g.title.key, { ns: g.title.namespace })}${g.resourceId ? ` · ${g.resourceId}` : ''}`
        : '';
  return (
    <RA.Root open={g !== null} onOpenChange={(o) => !o && ws.guardContinue()}>
      <RA.Portal>
        <RA.Overlay className="bg-scrim fixed inset-0 z-[60]" />
        <RA.Content
          aria-modal="true"
          onCloseAutoFocus={returnFocus}
          className="border-border bg-surface text-text fixed top-1/2 left-1/2 z-[60] flex w-[min(30rem,92vw)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-lg border p-6 shadow-lg"
        >
          <RA.Title className="text-lg font-semibold">
            {t(
              g?.mode === 'signout'
                ? 'shell:guard.signOutTitle'
                : g?.mode === 'pending'
                  ? g.signOut
                    ? 'shell:guard.signOutTitle'
                    : 'shell:guard.pendingTitle'
                  : 'shell:guard.title',
            )}
          </RA.Title>
          <RA.Description className="text-text-secondary text-sm">
            {g?.mode === 'signout'
              ? t('shell:guard.signOutBody', { count: g.count })
              : g?.mode === 'pending' && g.signOut
                ? t('shell:guard.signOutPendingBody')
                : t(g?.mode === 'pending' ? 'shell:guard.pendingBody' : 'shell:guard.body', {
                    name,
                  })}
          </RA.Description>
          <div className="flex flex-wrap justify-end gap-2">
            <RA.Cancel className={btn} onClick={ws.guardContinue}>
              {t(g?.mode === 'pending' ? 'shell:guard.ok' : 'shell:guard.continue')}
            </RA.Cancel>
            {g?.mode === 'signout' && (
              <button
                type="button"
                className="bg-danger-solid text-on-primary border-danger-solid hover:bg-danger-solid-hover min-h-10 rounded-md border px-4 text-sm"
                onClick={ws.guardDiscard}
              >
                {t('shell:guard.signOutConfirm')}
              </button>
            )}
            {g?.mode === 'dirty' && (
              <>
                <button type="button" className={btn} onClick={ws.guardDiscard}>
                  {t('shell:guard.discard')}
                </button>
                <button
                  type="button"
                  className="bg-primary text-on-primary border-primary hover:bg-primary-hover min-h-10 rounded-md border px-4 text-sm"
                  onClick={() => void ws.guardSave()}
                >
                  {t('shell:guard.save')}
                </button>
              </>
            )}
          </div>
        </RA.Content>
      </RA.Portal>
    </RA.Root>
  );
}
