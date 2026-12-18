import { createContext, use, type ReactNode } from 'react';
import type { QuickActionNode } from './types';

const Ctx = createContext<readonly QuickActionNode[]>([]);

/** Composition root truyền `registry.quickActions` xuống; module chỉ đọc, không biết module khác. */
export function QuickActionsProvider({
  actions,
  children,
}: {
  actions: readonly QuickActionNode[];
  children: ReactNode;
}) {
  return <Ctx value={actions}>{children}</Ctx>;
}

export const useQuickActions = () => use(Ctx);
