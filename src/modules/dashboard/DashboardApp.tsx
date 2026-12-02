import { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { useWorkspace } from '../../context/WorkspaceContext';
import { INITIAL_DEMO_STORE, PLAN_CATALOG } from '../../data/dashboardDemoData';
import { updateBusinessProfile } from '../../services/firestore/businessService';
import type {
  DashboardDemoStore,
  DashboardPageId,
  WorkspaceUiState,
} from '../../types/dashboard';
import type { BusinessDocument, FirestoreDateValue } from '../../types/firestore';
import type { BusinessProfile } from '../../types/tenant';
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
  onCreateNewBusiness: () => void;
  onExitDashboard: () => void;
}

function toIsoDateString(value: FirestoreDateValue | undefined): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  return new Date().toISOString();
}

function mapBusinessDocumentToProfile(doc: BusinessDocument): BusinessProfile {
  return {
    id: doc.id,
    name: doc.name,
    legalName: doc.legalName,
    gstin: doc.gstin,
    industry: doc.industry,
    businessEmail: doc.businessEmail,
    address: doc.address,
    city: doc.city,
    state: doc.state,
    pinCode: doc.pinCode,
    country: doc.country,
    timezone: doc.timezone,
    websiteUrl: doc.websiteUrl,
    supportPhoneE164: doc.supportPhoneE164,
    businessHours: doc.businessHours,
    createdAt: toIsoDateString(doc.createdAt),
    updatedAt: toIsoDateString(doc.updatedAt),
  };
}

export function DashboardApp({
  activePage,
  onNavigate,
  onCreateNewBusiness,
  onExitDashboard,
}: DashboardAppProps) {
  const { activeBusiness, activeRole, updateActiveBusinessState } = useWorkspace();

  const [store, setStore] = useState<DashboardDemoStore>(() => ({
    ...INITIAL_DEMO_STORE,
    businessProfile: activeBusiness
      ? mapBusinessDocumentToProfile(activeBusiness)
      : INITIAL_DEMO_STORE.businessProfile,
  }));
  const [uiState, setUiState] = useState<WorkspaceUiState>('populated');

  // Synchronize real persisted Firestore business profile when user switches workspaces
  useEffect(() => {
    if (!activeBusiness) return;
    setStore((prev) => ({
      ...prev,
      businessProfile: mapBusinessDocumentToProfile(activeBusiness),
    }));
  }, [activeBusiness]);

  function handleRetryState() {
    setUiState('populated');
  }

  async function handleSaveBusinessProfile(profile: BusinessProfile): Promise<void> {
    if (activeBusiness && (activeRole === 'owner' || activeRole === 'admin')) {
      const cleanedUpdates: Partial<
        Pick<
          BusinessDocument,
          | 'name'
          | 'legalName'
          | 'gstin'
          | 'industry'
          | 'businessEmail'
          | 'address'
          | 'city'
          | 'state'
          | 'pinCode'
          | 'country'
          | 'timezone'
          | 'websiteUrl'
          | 'supportPhoneE164'
          | 'businessHours'
        >
      > = {
        name: profile.name.trim(),
        industry: profile.industry.trim(),
        city: profile.city.trim(),
        state: profile.state.trim(),
        timezone: profile.timezone.trim(),
        supportPhoneE164: profile.supportPhoneE164.trim(),
        businessHours: profile.businessHours,
        ...(profile.legalName?.trim() ? { legalName: profile.legalName.trim() } : {}),
        ...(profile.gstin?.trim() ? { gstin: profile.gstin.trim().toUpperCase() } : {}),
        ...(profile.businessEmail?.trim()
          ? { businessEmail: profile.businessEmail.trim().toLowerCase() }
          : {}),
        ...(profile.address?.trim() ? { address: profile.address.trim() } : {}),
        ...(profile.pinCode?.trim() ? { pinCode: profile.pinCode.trim() } : {}),
        ...(profile.country?.trim() ? { country: profile.country.trim() } : {}),
        ...(profile.websiteUrl?.trim() ? { websiteUrl: profile.websiteUrl.trim() } : {}),
      };

      await updateBusinessProfile(activeBusiness.id, cleanedUpdates);
      updateActiveBusinessState({
        ...activeBusiness,
        ...cleanedUpdates,
        updatedAt: new Date().toISOString(),
      });
    }

    setStore((prev) => ({ ...prev, businessProfile: profile }));
  }

  return (
    <DashboardLayout
      activePage={activePage}
      onNavigate={onNavigate}
      onCreateNewBusiness={onCreateNewBusiness}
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

      {activePage === 'team' && <TeamPage />}

      {activePage === 'settings' && (
        <SettingsPage
          store={store}
          uiState={uiState}
          onRetryState={handleRetryState}
          onSaveProfile={handleSaveBusinessProfile}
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
