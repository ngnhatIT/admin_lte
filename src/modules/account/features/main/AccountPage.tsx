// Hồ sơ của tôi: thông tin tài khoản và quyền được cấp. Dữ liệu lấy từ session (quyền do backend trả, không suy từ tên role).
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { Authorized, useSession } from '@/foundation/platform/auth';
import { getLanguage } from '@/foundation/platform/i18n';
import { getTheme } from '@/foundation/design-system/theme';
import { FactStrip, FieldList, RecordHeader } from '@/foundation/templates';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { Tabs } from '@/foundation/ui/display/Tabs';
import { AuditTimeline } from '@/modules/audit';
import { useMyAvatar } from '../../api/avatar';
import { AvatarField } from './AvatarField';

const ACTION_ORDER = ['read', 'create', 'update', 'delete', 'lock'];

export default function AccountPage() {
  const { t } = useTranslation('account');
  const { session } = useSession();
  const avatar = useMyAvatar();
  if (!session) return null;
  const { user, permissions } = session;

  // Gom quyền `resource.action` theo resource, giữ thứ tự hành động quen thuộc.
  const byResource = new Map<string, string[]>();
  for (const p of permissions) {
    const [res = p, act = ''] = p.split('.');
    byResource.set(res, [...(byResource.get(res) ?? []), act]);
  }
  const rank = (a: string) => (ACTION_ORDER.includes(a) ? ACTION_ORDER.indexOf(a) : 99);

  return (
    <div className="flex flex-col gap-5">
      <RecordHeader
        title={user.name}
        code={user.email}
        avatar={{ name: user.name, src: avatar }}
        actions={
          <Authorized permission="settings.read">
            {() => (
              <Link to="/settings" className={buttonClasses('secondary', 'md', false)}>
                {t('prefsLink')}
              </Link>
            )}
          </Authorized>
        }
      />
      <FactStrip
        facts={[
          { label: t('facts.role'), value: t(`role.${user.role}`, { defaultValue: user.role }) },
          { label: t('facts.permissions'), value: permissions.length },
          { label: t('facts.language'), value: t(`language.${getLanguage()}`) },
          { label: t('facts.theme'), value: t(`theme.${getTheme()}`) },
        ]}
      />
      <section aria-label={t('tabs.label')} className={cardCls}>
        <Tabs
          label={t('tabs.label')}
          tabs={[
            {
              id: 'info',
              label: t('tabs.info'),
              content: (
                <div className="flex flex-col gap-5">
                  <AvatarField name={user.name} />
                  <FieldList
                    rows={[
                      { label: t('fields.name'), value: user.name },
                      { label: t('fields.email'), value: user.email },
                    ]}
                  />
                </div>
              ),
            },
            {
              id: 'activity',
              label: t('tabs.activity'),
              content: <AuditTimeline source={{ kind: 'mine' }} />,
            },
            {
              id: 'permissions',
              label: t('tabs.permissions'),
              content: (
                <FieldList
                  rows={[...byResource.entries()].map(([res, acts]) => ({
                    label: t(`resource.${res}`, { defaultValue: res }),
                    value: [...acts]
                      .sort((a, b) => rank(a) - rank(b))
                      .map((a) => t(`action.${a}`, { defaultValue: a }))
                      .join(', '),
                  }))}
                />
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}
