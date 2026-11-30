import { useState, type FormEvent } from 'react';
import { Clock, Edit3, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Modal } from '../../../components/dashboard/ui/Modal';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import type { AutomationRule, CallOutcomeStatus } from '../../../types/automation';
import type { DashboardDemoStore, WorkspaceUiState } from '../../../types/dashboard';

interface AutomationsPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onSaveRule: (rule: AutomationRule) => void;
  onToggleRule: (ruleId: string) => void;
  onDeleteRule: (ruleId: string) => void;
}

const ALL_OUTCOMES: Array<{ id: CallOutcomeStatus; label: string }> = [
  { id: 'missed', label: 'Missed Call' },
  { id: 'answered', label: 'Answered Call' },
  { id: 'busy', label: 'Line Busy' },
  { id: 'after_hours', label: 'After-Hours' },
  { id: 'voicemail', label: 'Voicemail' },
];

export function AutomationsPage({
  store,
  uiState,
  onRetryState,
  onSaveRule,
  onToggleRule,
  onDeleteRule,
}: AutomationsPageProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);

  const [name, setName] = useState('');
  const [triggers, setTriggers] = useState<CallOutcomeStatus[]>(['missed']);
  const [phoneIds, setPhoneIds] = useState<string[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [delaySeconds, setDelaySeconds] = useState(3);
  const [cooldownMinutes, setCooldownMinutes] = useState(720);
  const [onlyAfterHours, setOnlyAfterHours] = useState(false);
  const [formError, setFormError] = useState('');

  if (uiState === 'loading') return <LoadingSkeleton variant="cards" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;

  const activeRules = uiState === 'empty' ? [] : store.automations;

  function openNewRule() {
    setEditingRule(null);
    setName('');
    setTriggers(['missed']);
    setPhoneIds([]);
    setTemplateId(store.templates[0]?.id ?? '');
    setDelaySeconds(3);
    setCooldownMinutes(720);
    setOnlyAfterHours(false);
    setFormError('');
    setIsModalOpen(true);
  }

  function openEditRule(rule: AutomationRule) {
    setEditingRule(rule);
    setName(rule.name);
    setTriggers(rule.triggerOutcomes);
    setPhoneIds(rule.phoneConfigIds);
    setTemplateId(rule.templateId);
    setDelaySeconds(rule.delaySeconds);
    setCooldownMinutes(rule.cooldownMinutes);
    setOnlyAfterHours(rule.onlyOutsideBusinessHours);
    setFormError('');
    setIsModalOpen(true);
  }

  function toggleOutcome(outcome: CallOutcomeStatus) {
    setTriggers((prev) =>
      prev.includes(outcome) ? prev.filter((item) => item !== outcome) : [...prev, outcome]
    );
  }

  function togglePhoneId(id: string) {
    setPhoneIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 3) {
      setFormError('Rule name must be at least 3 characters.');
      return;
    }
    if (triggers.length === 0) {
      setFormError('Select at least one call outcome trigger.');
      return;
    }
    if (!templateId) {
      setFormError('Select a WhatsApp template.');
      return;
    }

    onSaveRule({
      id: editingRule ? editingRule.id : `rule_${Date.now()}`,
      businessId: store.businessProfile.id,
      name: name.trim(),
      isEnabled: editingRule ? editingRule.isEnabled : true,
      triggerOutcomes: triggers,
      phoneConfigIds: phoneIds,
      templateId,
      delaySeconds: Math.max(0, Number(delaySeconds) || 0),
      cooldownMinutes: Math.max(15, Number(cooldownMinutes) || 60),
      onlyOutsideBusinessHours: onlyAfterHours,
      updatedAt: new Date().toISOString(),
    });
    setIsModalOpen(false);
  }

  function formatCooldown(mins: number): string {
    if (mins < 60) return `${mins} min`;
    const hours = Math.round(mins / 60);
    return `${hours} hr${hours === 1 ? '' : 's'}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Automations
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Map incoming call outcomes and IST business-hour guardrails to WhatsApp templates.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewRule}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Automation Rule</span>
        </button>
      </div>

      {activeRules.length === 0 ? (
        <EmptyStateCard
          title="No automation rules configured"
          description="Create a rule linking missed or answered calls on your virtual numbers to a WhatsApp template."
          actionLabel="Create First Rule"
          onAction={openNewRule}
        />
      ) : (
        <div className="space-y-4">
          {activeRules.map((rule) => {
            const linkedTemplate = store.templates.find((t) => t.id === rule.templateId);
            const scopedLines =
              rule.phoneConfigIds.length === 0
                ? 'All virtual lines'
                : rule.phoneConfigIds
                    .map((id) => store.phoneNumbers.find((p) => p.id === id)?.label ?? id)
                    .join(', ');

            return (
              <div
                key={rule.id}
                className="rounded-xl border border-white/10 bg-[#10151D] p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-display text-base font-semibold text-[#F3F6FA]">
                        {rule.name}
                      </h2>
                      <span
                        className={`text-xs font-medium ${
                          rule.isEnabled ? 'text-emerald-400' : 'text-[#94A3B8]'
                        }`}
                      >
                        {rule.isEnabled ? 'Enabled (Demo)' : 'Paused'}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-[#94A3B8]">
                      <span>Triggers: </span>
                      <span className="font-medium text-[#E2E8F0]">
                        {rule.triggerOutcomes.join(' · ')}
                      </span>
                      <span className="mx-2 text-white/25" aria-hidden="true">|</span>
                      <span>Lines: {scopedLines}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleRule(rule.id)}
                      aria-pressed={rule.isEnabled}
                      className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        rule.isEnabled
                          ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                          : 'border-white/15 bg-[#090C10] text-[#CBD5E1] hover:bg-white/5'
                      }`}
                    >
                      {rule.isEnabled ? 'Pause Rule' : 'Enable Rule'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditRule(rule)}
                      aria-label={`Edit ${rule.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#090C10] text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRule(rule.id)}
                      aria-label={`Delete ${rule.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#090C10] text-[#94A3B8] hover:border-rose-500/30 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-[#94A3B8]">WhatsApp Template</span>
                    <p className="mt-1 font-mono text-[#F3F6FA] truncate">
                      {linkedTemplate?.name ?? 'Template missing'}
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    <div>
                      <span className="text-[#94A3B8]">Timing &amp; Cooldown</span>
                      <p className="mt-1 font-mono text-[#E2E8F0] tabular-nums">
                        {rule.delaySeconds}s delay · {formatCooldown(rule.cooldownMinutes)} cooldown
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <div>
                      <span className="text-[#94A3B8]">IST Schedule Scope</span>
                      <p className="mt-1 text-[#E2E8F0]">
                        {rule.onlyOutsideBusinessHours
                          ? 'Only outside business hours'
                          : 'All hours (24/7)'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        title={editingRule ? 'Edit Automation Rule' : 'Create Automation Rule'}
        subtitle="Configure call triggers, virtual lines, and cooldown guardrails"
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Rule Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Missed Call Slot Follow-Up"
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[#CBD5E1]">Trigger on Call Outcomes</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_OUTCOMES.map((item) => {
                const checked = triggers.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleOutcome(item.id)}
                    aria-pressed={checked}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      checked
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-[#090C10] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              WhatsApp Template
            </label>
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            >
              {store.templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.approvalStatus})
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-[#CBD5E1]">
              Scope to Virtual Numbers (leave unselected for all lines)
            </p>
            <div className="mt-2 space-y-1.5">
              {store.phoneNumbers.map((line) => (
                <label
                  key={line.id}
                  className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#090C10] px-3 py-2 text-xs text-[#E2E8F0] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={phoneIds.includes(line.id)}
                    onChange={() => togglePhoneId(line.id)}
                    className="accent-emerald-500"
                  />
                  <span>{line.label}</span>
                  <span className="font-mono text-[#94A3B8]">{line.virtualNumberE164}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Dispatch Delay (seconds)
              </label>
              <input
                type="number"
                min={0}
                max={600}
                value={delaySeconds}
                onChange={(e) => setDelaySeconds(Number(e.target.value))}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Cooldown (minutes)
              </label>
              <input
                type="number"
                min={15}
                max={43200}
                value={cooldownMinutes}
                onChange={(e) => setCooldownMinutes(Number(e.target.value))}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#090C10] px-3 py-2.5 text-xs text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAfterHours}
              onChange={(e) => setOnlyAfterHours(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Trigger only outside configured IST business hours</span>
          </label>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
            >
              Save Rule
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
