import type { Permission } from '@/lib/permissions/roles';

let portalExportDenied = false;

/** Restricted viewers cannot use in-app print, export, or download actions. */
export function canUsePortalExport(can: (permission: Permission) => boolean): boolean {
  return !can('portal.restricted_viewer');
}

export function setPortalExportDenied(denied: boolean): void {
  portalExportDenied = denied;
}

export function isPortalExportDenied(): boolean {
  return portalExportDenied;
}

export function assertPortalExportAllowed(): void {
  if (portalExportDenied) {
    throw new Error('Print, export, and download are not available for this account.');
  }
}
