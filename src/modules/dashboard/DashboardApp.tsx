import { useState } from 'react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { INITIAL_DEMO_STORE, PLAN_CATALOG } from '../../data/dashboardDemoData';
import type {
  DashboardDemoStore,
  DashboardPageId,
  WorkspaceUiState,
} from '../../types/dashboard';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AutomationsPage } from './pages/AutomationsPage';
import { BillingPage } from './pages/BillingPage';
import { CallHistoryPage } from './pages/CallHistoryPage';
import { ContactsPage } from './pages/ContactsPage';
import { OverviewPage } from './pages/OverviewPage';
import { PhoneNumbersPage } from './pages/PhoneNumbersPage';
import { SettingsPage } from './pages/SettingsPage';
import { TeamPage } from './pages/TeamPage';
import { TemplatesPage } from './pages/TemplatesPage';

interface DashboardAppProps {
  activePage: DashboardPageId;
  onNavigate: (page: DashboardPageId) => void;
  onExitDashboard: () => void;
}

export function DashboardApp({
  activePage,
  onNavigate,
  onExitDashboard,
}: DashboardAppProps) {
  const [store, setStore] = useState<DashboardDemoStore>(INITIAL_DEMO_STORE);
  const [uiState, setUiState] = useState<WorkspaceUiState>('populated');

  function handleRetryState() {
    setUiState('populated');
  }

  return (
    <DashboardLayout
      activePage={activePage}
      onNavigate={onNavigate}
      onExitDashboard={onExitDashboard}
      businessName={store.businessProfile.name}
      businessId={store.businessProfile.id}
      uiState={uiState}
      onChangeUiState={setUiState}
    >
      {activePage === 'overview' && (
        <OverviewPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onNavigate={onNavigate}
        />
      )}

      {activePage === 'calls' && (
        <CallHistoryPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
        />
      )}

      {activePage === 'templates' && (
        <TemplatesPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onSaveTemplate={(tpl) =>
            setStore((prev) => {
              const exists = prev.templates.some((t) => t.id === tpl.id);
              return {
                ...prev,
                templates: exists
                  ? prev.templates.map((t) => (t.id === tpl.id ? tpl : t))
                  : [tpl, ...prev.templates],
              };
            })
          }
          onDeleteTemplate={(templateId) =>
            setStore((prev) => ({
              ...prev,
              templates: prev.templates.filter((t) => t.id !== templateId),
            }))
          }
        />
      )}

      {activePage === 'automations' && (
        <AutomationsPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onSaveRule={(rule) =>
            setStore((prev) => {
              const exists = prev.automations.some((r) => r.id === rule.id);
              return {
                ...prev,
                automations: exists
                  ? prev.automations.map((r) => (r.id === rule.id ? rule : r))
                  : [rule, ...prev.automations],
              };
            })
          }
          onToggleRule={(ruleId) =>
            setStore((prev) => ({
              ...prev,
              automations: prev.automations.map((r) =>
                r.id === ruleId ? { ...r, isEnabled: !r.isEnabled } : r
              ),
            }))
          }
          onDeleteRule={(ruleId) =>
            setStore((prev) => ({
              ...prev,
              automations: prev.automations.filter((r) => r.id !== ruleId),
            }))
          }
        />
      )}

      {activePage === 'phone_numbers' && (
        <PhoneNumbersPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onAddPhoneNumber={(record) =>
            setStore((prev) => ({
              ...prev,
              phoneNumbers: [record, ...prev.phoneNumbers],
            }))
          }
          onTogglePhoneActive={(id) =>
            setStore((prev) => ({
              ...prev,
              phoneNumbers: prev.phoneNumbers.map((p) =>
                p.id === id ? { ...p, isActive: !p.isActive } : p
              ),
            }))
          }
        />
      )}

      {activePage === 'contacts' && (
        <ContactsPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onAddContact={(contact) =>
            setStore((prev) => ({
              ...prev,
              contacts: [contact, ...prev.contacts],
            }))
          }
          onUpdateContact={(updated) =>
            setStore((prev) => ({
              ...prev,
              contacts: prev.contacts.map((c) => (c.id === updated.id ? updated : c)),
            }))
          }
        />
      )}

      {activePage === 'analytics' && (
        <AnalyticsPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
        />
      )}

      {activePage === 'team' && (
        <TeamPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onInviteMember={(member) =>
            setStore((prev) => ({
              ...prev,
              teamMembers: [...prev.teamMembers, member],
            }))
          }
          onUpdateRole={(uid, role) =>
            setStore((prev) => ({
              ...prev,
              teamMembers: prev.teamMembers.map((m) =>
                m.uid === uid ? { ...m, role } : m
              ),
            }))
          }
          onToggleSuspend={(uid) =>
            setStore((prev) => ({
              ...prev,
              teamMembers: prev.teamMembers.map((m) =>
                m.uid === uid
                  ? {
                      ...m,
                      status: m.status === 'suspended' ? 'active' : 'suspended',
                    }
                  : m
              ),
            }))
          }
          onRemoveMember={(uid) =>
            setStore((prev) => ({
              ...prev,
              teamMembers: prev.teamMembers.filter((m) => m.uid !== uid),
            }))
          }
        />
      )}

      {activePage === 'settings' && (
        <SettingsPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onSaveProfile={(profile) =>
            setStore((prev) => ({ ...prev, businessProfile: profile }))
          }
          onSavePreferences={(preferences) =>
            setStore((prev) => ({ ...prev, preferences }))
          }
        />
      )}

      {activePage === 'billing' && (
        <BillingPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onSelectPreviewPlan={(tier, cycle) => {
            const matchedPlan = PLAN_CATALOG.find((p) => p.tier === tier);
            setStore((prev) => ({
              ...prev,
              subscription: {
                ...prev.subscription,
                tier,
                cycle,
                monthlyMessageQuota:
                  matchedPlan?.monthlyMessageQuota ??
                  prev.subscription.monthlyMessageQuota,
                includedVirtualNumbers:
                  matchedPlan?.includedVirtualNumbers ??
                  prev.subscription.includedVirtualNumbers,
              },
            }));
          }}
        />
      )}
    </DashboardLayout>
  );
}
