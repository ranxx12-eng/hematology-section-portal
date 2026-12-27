'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { canUsePortalExport } from '@/lib/permissions/portal-export';

export function PortalExportGate({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  if (!canUsePortalExport(can)) return null;
  return <>{children}</>;
}
