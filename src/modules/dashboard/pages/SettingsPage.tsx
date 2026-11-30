import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { IntegrationsStatusPanel } from '../../../components/dashboard/IntegrationsStatusPanel';
import { getFirebaseClientConfig } from '../../../config/firebase';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import type {
  DashboardDemoStore,
  DashboardPreferences,
  WorkspaceUiState,
} from '../../../types/dashboard';
import type { BusinessProfile } from '../../../types/tenant';

interface SettingsPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onSaveProfile: (profile: BusinessProfile) => void;
  onSavePreferences: (prefs: DashboardPreferences) => void;
}

const DAY_LABELS: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  0: 'Sunday',
};

export function SettingsPage({
  store,
  uiState,
  onRetryState,
  onSaveProfile,
  onSavePreferences,
}: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'integrations'>('profile');
  const [profileDraft, setProfileDraft] = useState<BusinessProfile>(store.businessProfile);
  const [prefsDraft, setPrefsDraft] = useState<DashboardPreferences>(store.preferences);
  const [saveFeedback, setSaveFeedback] = useState('');

  if (uiState === 'loading') return <LoadingSkeleton variant="cards" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;
  if (uiState === 'empty') {
    return (
      <EmptyStateCard
        title="Business profile not initialized"
        description="Complete business onboarding to configure your Indian GSTIN, IST clinic hours, and integration adapters."
      />
    );
  }

  const firebaseConfigured = getFirebaseClientConfig() !== null;

  function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    onSaveProfile({
      ...profileDraft,
      updatedAt: new Date().toISOString(),
    });
    setSaveFeedback('Business profile and IST operating hours updated in local demo state.');
    setTimeout(() => setSaveFeedback(''), 3000);
  }

  function handlePrefsSave(e: FormEvent) {
    e.preventDefault();
    onSavePreferences(prefsDraft);
    setSaveFeedback('Workspace automation preferences updated in local demo state.');
    setTimeout(() => setSaveFeedback(''), 3000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Business profile, IST operating hours, preferences, and external integration readiness.
        </p>
      </div>

      {/* Settings Sub-Navigation Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#10151D] p-1">
        {[
          { id: 'profile', label: 'Business Profile & Hours' },
          { id: 'preferences', label: 'Automation Preferences' },
          { id: 'integrations', label: 'Integration Scaffolds' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as 'profile' | 'preferences' | 'integrations')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-emerald-500 text-[#041B15] font-semibold'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {saveFeedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-[#121C18] px-4 py-3 text-xs text-emerald-300">
          <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={handleProfileSave}
          className="space-y-6 rounded-xl border border-white/10 bg-[#10151D] p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Display Name</label>
              <input
                type="text"
                value={profileDraft.name}
                onChange={(e) => setProfileDraft((p) => ({ ...p, name: e.target.value }))}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Legal Entity Name</label>
              <input
                type="text"
                value={profileDraft.legalName ?? ''}
                onChange={(e) => setProfileDraft((p) => ({ ...p, legalName: e.target.value }))}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Indian GSTIN</label>
              <input
                type="text"
                value={profileDraft.gstin ?? ''}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))
                }
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Support Phone</label>
              <input
                type="tel"
                value={profileDraft.supportPhoneE164}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, supportPhoneE164: e.target.value }))
                }
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">City</label>
              <input
                type="text"
                value={profileDraft.city}
                onChange={(e) => setProfileDraft((p) => ({ ...p, city: e.target.value }))}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">State &amp; Timezone</label>
              <input
                type="text"
                readOnly
                value={`${profileDraft.state} · ${profileDraft.timezone}`}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/10 bg-[#090C10]/60 px-3 py-1.5 text-xs text-[#94A3B8]"
              />
            </div>
          </div>

          <div className="border-t border-white/10 pt-5">
            <h2 className="font-display text-sm font-semibold text-[#F3F6FA]">
              Operating Hours (Asia/Kolkata IST)
            </h2>
            <div className="mt-3 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#090C10]">
              {profileDraft.businessHours.map((day, idx) => (
                <div
                  key={day.dayOfWeek}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 text-xs"
                >
                  <label className="flex items-center gap-2.5 text-[#E2E8F0] min-w-[120px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={day.isOpen}
                      onChange={(e) => {
                        const updated = [...profileDraft.businessHours];
                        updated[idx] = { ...day, isOpen: e.target.checked };
                        setProfileDraft((p) => ({ ...p, businessHours: updated }));
                      }}
                      className="accent-emerald-500"
                    />
                    <span>{DAY_LABELS[day.dayOfWeek]}</span>
                  </label>

                  {day.isOpen ? (
                    <div className="flex items-center gap-2 font-mono">
                      <input
                        type="time"
                        value={day.openTime}
                        onChange={(e) => {
                          const updated = [...profileDraft.businessHours];
                          updated[idx] = { ...day, openTime: e.target.value };
                          setProfileDraft((p) => ({ ...p, businessHours: updated }));
                        }}
                        className="rounded border border-white/15 bg-[#10151D] px-2 py-1 text-xs text-[#F3F6FA]"
                      />
                      <span className="text-[#64748B]">to</span>
                      <input
                        type="time"
                        value={day.closeTime}
                        onChange={(e) => {
                          const updated = [...profileDraft.businessHours];
                          updated[idx] = { ...day, closeTime: e.target.value };
                          setProfileDraft((p) => ({ ...p, businessHours: updated }));
                        }}
                        className="rounded border border-white/15 bg-[#10151D] px-2 py-1 text-xs text-[#F3F6FA]"
                      />
                    </div>
                  ) : (
                    <span className="text-[#64748B]">Closed (After-Hours Rules Apply)</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
            >
              Save Business Profile
            </button>
          </div>
        </form>
      )}

      {activeTab === 'preferences' && (
        <form
          onSubmit={handlePrefsSave}
          className="space-y-5 rounded-xl border border-white/10 bg-[#10151D] p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Default Repeat-Caller Cooldown (minutes)
              </label>
              <input
                type="number"
                min={15}
                value={prefsDraft.defaultCooldownMinutes}
                onChange={(e) =>
                  setPrefsDraft((p) => ({
                    ...p,
                    defaultCooldownMinutes: Number(e.target.value),
                  }))
                }
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                WhatsApp Opt-Out Keyword
              </label>
              <input
                type="text"
                value={prefsDraft.autoOptOutKeyword}
                onChange={(e) =>
                  setPrefsDraft((p) => ({ ...p, autoOptOutKeyword: e.target.value.toUpperCase() }))
                }
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-4 text-xs text-[#CBD5E1]">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefsDraft.dailyDigestEmail}
                onChange={(e) =>
                  setPrefsDraft((p) => ({ ...p, dailyDigestEmail: e.target.checked }))
                }
                className="accent-emerald-500"
              />
              <span>Send daily 8:30 PM IST summary of missed calls &amp; WhatsApp deliveries</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefsDraft.missedCallAlertEmail}
                onChange={(e) =>
                  setPrefsDraft((p) => ({ ...p, missedCallAlertEmail: e.target.checked }))
                }
                className="accent-emerald-500"
              />
              <span>Alert branch admin if WhatsApp template delivery fails</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
            >
              Save Preferences
            </button>
          </div>
        </form>
      )}

      {activeTab === 'integrations' && (
        <IntegrationsStatusPanel firebaseConfigured={firebaseConfigured} />
      )}
    </div>
  );
}
