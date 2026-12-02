import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  Check,
  ChevronDown,
  Contact,
  CreditCard,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Phone,
  PhoneCall,
  Plus,
  Settings,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { DashboardPageId, WorkspaceUiState } from '../../types/dashboard';

export interface SidebarItem {
  id: DashboardPageId;
  label: string;
  icon: typeof LayoutDashboard;
}

export const DASHBOARD_NAV_ITEMS: SidebarItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calls', label: 'Call History', icon: PhoneCall },
  { id: 'templates', label: 'WhatsApp Templates', icon: FileText },
  { id: 'automations', label: 'Automations', icon: Workflow },
  { id: 'phone_numbers', label: 'Phone Numbers', icon: Phone },
  { id: 'contacts', label: 'Contacts', icon: Contact },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'team', label: 'Team Members', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'billing', label: 'Billing', icon: CreditCard },
];

interface DashboardLayoutProps {
  activePage: DashboardPageId;
  onNavigate: (page: DashboardPageId) => void;
  onCreateNewBusiness: () => void;
  onExitDashboard: () => void;
  businessName: string;
  businessId: string;
  uiState: WorkspaceUiState;
  onChangeUiState: (next: WorkspaceUiState) => void;
  children: ReactNode;
}

export function DashboardLayout({
  activePage,
  onNavigate,
  onCreateNewBusiness,
  onExitDashboard,
  businessName,
  businessId,
  uiState,
  onChangeUiState,
  children,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const {
    memberships,
    activeBusinessId,
    activeRole,
    loadingWorkspaces,
    selectBusiness,
  } = useWorkspace();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const currentItem =
    DASHBOARD_NAV_ITEMS.find((item) => item.id === activePage) ?? DASHBOARD_NAV_ITEMS[0];

  function handleSelectPage(page: DashboardPageId) {
    onNavigate(page);
    setMobileDrawerOpen(false);
  }

  async function handleSelectWorkspace(targetId: string) {
    setSelectorOpen(false);
    if (targetId !== activeBusinessId) {
      await selectBusiness(targetId);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0B0F15]">
      <div>
        {/* Brand & Business Selector */}
        <div className="border-b border-white/10 px-4 py-4">
          <div className="flex items-center justify-between px-1">
            <span className="font-display text-base font-bold tracking-tight text-[#F3F6FA]">
              CALLFLOW
            </span>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#94A3B8] hover:text-white lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Multi-Tenant Business Selector */}
          <div className="relative mt-3 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setSelectorOpen((prev) => !prev)}
              aria-expanded={selectorOpen}
              aria-label="Switch business workspace"
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#10151D] px-3 py-2.5 text-left transition-colors hover:border-white/25 cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                  <p className="truncate text-xs font-semibold text-[#F3F6FA]">{businessName}</p>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <p className="truncate font-mono text-[10px] text-[#64748B]">{businessId}</p>
                  {activeRole && (
                    <span className="shrink-0 font-mono text-[10px] uppercase text-emerald-400">
                      {activeRole}
                    </span>
                  )}
                </div>
              </div>
              {loadingWorkspaces ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-400" aria-hidden="true" />
              ) : (
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#94A3B8] transition-transform ${
                    selectorOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>

            {selectorOpen && (
              <div className="mt-1.5 rounded-lg border border-white/15 bg-[#090C10] p-1.5">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Authorized Workspaces ({memberships.length})
                </p>
                <div className="max-h-48 space-y-0.5 overflow-y-auto">
                  {memberships.map((membership) => {
                    const isSelected = membership.businessId === activeBusinessId;
                    return (
                      <button
                        key={membership.businessId}
                        type="button"
                        onClick={() => void handleSelectWorkspace(membership.businessId)}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'text-[#CBD5E1] hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{membership.businessName}</p>
                          <p className="truncate font-mono text-[10px] text-[#64748B]">
                            {membership.role} · {membership.businessId}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 border-t border-white/10 pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectorOpen(false);
                      setMobileDrawerOpen(false);
                      onCreateNewBusiness();
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>New Business Workspace</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 10 Module Links */}
        <nav aria-label="Dashboard modules" className="space-y-1 p-3">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activePage;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F3F6FA]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-emerald-400' : 'text-[#64748B]'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="space-y-2 border-t border-white/10 p-3">
        {user && (
          <div className="rounded-lg border border-white/10 bg-[#10151D] px-3 py-2.5">
            <p className="truncate text-xs font-medium text-[#F3F6FA]">
              {user.displayName || 'Authenticated User'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">{user.email}</p>
          </div>
        )}
        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg border border-white/10 bg-[#10151D] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-rose-500/30 hover:text-rose-300 disabled:opacity-50 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
          <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>
        <button
          type="button"
          onClick={onExitDashboard}
          className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg border border-white/10 bg-[#10151D] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-white/20 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
          <span>Back to Landing Page</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#090C10] text-[#F3F6FA]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/10 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-white/10 bg-[#0B0F15]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090C10]/95 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open dashboard menu"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-[#CBD5E1] hover:bg-white/5 lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <p className="truncate text-xs text-[#94A3B8]">
                  <span>{businessName}</span>
                  <span className="mx-1.5 text-white/25" aria-hidden="true">/</span>
                  <span className="font-medium text-[#F3F6FA]">{currentItem.label}</span>
                </p>
              </div>
            </div>

            {/* Demo Mode Disclosure & UI State Switcher */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="hidden text-xs text-[#94A3B8] xl:inline">
                Workspace Profile Persisted · Operational Modules Demo Content
              </span>

              <div
                role="group"
                aria-label="Workspace state preview"
                className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#10151D] p-1"
              >
                {(['populated', 'loading', 'empty', 'error'] as const).map((stateKey) => {
                  const active = uiState === stateKey;
                  return (
                    <button
                      key={stateKey}
                      type="button"
                      onClick={() => onChangeUiState(stateKey)}
                      aria-pressed={active}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-[#041B15] font-semibold'
                          : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                      }`}
                    >
                      {stateKey === 'populated' ? 'Demo Data' : stateKey}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-[1200px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
