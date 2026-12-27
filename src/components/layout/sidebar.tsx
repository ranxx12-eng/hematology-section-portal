'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, PanelLeftClose } from 'lucide-react';
import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/providers/auth-provider';
import { filterCommandCenterNav } from '@/lib/dashboard/command-center-nav';
import { getNavIcon } from '@/lib/cms/icons';
import type { Permission } from '@/lib/permissions/roles';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarProps) {
  const t = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const { can } = useAuth();

  const visibleGroups = useMemo(
    () => filterCommandCenterNav(can),
    [can],
  );

  const navContent = (
    <>
      <div className={cn(
        'relative border-b border-white/10',
        collapsed ? 'flex h-16 items-center justify-center px-2' : 'px-3 py-3',
      )}>
        {collapsed ? (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/portal/lep-sidebar-symbol.png"
              alt="LEP"
              className="h-7 w-7 object-contain"
            />
          </div>
        ) : (
          <div className="pe-7 lg:pe-0">
            <div className="flex justify-center rounded-lg bg-white px-2 py-1.5 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/portal/lep-login-logo.png"
                alt="LEP"
                className="h-8 w-auto max-w-full object-contain"
              />
            </div>
            <p className="mt-2 text-center text-[13px] font-bold leading-tight text-white">
              {t('portalTitle')}
            </p>
            <p className="mt-0.5 text-center text-[11px] leading-tight text-white/70">
              {t('portalSubtitle')}
            </p>
          </div>
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={onToggle}
            className="absolute end-2 top-2 rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4">
        {visibleGroups.map((group) => (
          <div key={group.id} className="mb-4">
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                {t(group.labelKey as Parameters<typeof t>[0])}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const href = `/${locale}${item.href}`;
                const isActive = pathname === href || (item.href !== '/dashboard' && pathname.startsWith(href));
                const Icon = getNavIcon(item.icon);
                const allowed = item.permissions
                  ? item.permissions.some((p) => can(p as Permission))
                  : (!item.permission || can(item.permission as Permission));
                if (!allowed) return null;

                return (
                  <Link
                    key={item.id}
                    href={href}
                    title={collapsed ? t(item.labelKey as Parameters<typeof t>[0]) : undefined}
                    onClick={onMobileClose}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all',
                      collapsed && 'justify-center px-2',
                      isActive
                        ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/10'
                        : 'text-white/75 hover:bg-white/8 hover:text-white',
                    )}
                  >
                    <Icon className={cn('h-4 w-4 shrink-0', isActive && 'text-sky-blue')} />
                    {!collapsed && <span className="truncate">{t(item.labelKey as Parameters<typeof t>[0])}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-2">
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            'flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white',
            collapsed && 'justify-center',
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </>
  );

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-label="Close navigation"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 start-0 z-50 flex h-screen flex-col bg-[#2a1f5c] text-white shadow-xl transition-all duration-300',
          collapsed ? 'w-[4.5rem]' : 'w-64',
          mobileOpen ? 'translate-x-0' : 'max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full lg:translate-x-0',
        )}
      >
        {navContent}
      </aside>
    </>
  );
}
