import { useMemo, useState, type FormEvent } from 'react';
import { Copy, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { Modal } from '../../../components/dashboard/ui/Modal';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import { TemplateStatusLabel } from '../../../components/dashboard/ui/StatusText';
import type {
  TemplateCategory,
  WhatsAppTemplate,
} from '../../../types/automation';
import type { DashboardDemoStore, WorkspaceUiState } from '../../../types/dashboard';

interface TemplatesPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onSaveTemplate: (template: WhatsAppTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
}

function renderInterpolatedBody(template: Pick<WhatsAppTemplate, 'bodyText' | 'variables'>): string {
  let output = template.bodyText;
  for (const variable of template.variables) {
    output = output.split(variable.key).join(variable.sampleValue || variable.key);
  }
  return output;
}

export function TemplatesPage({
  store,
  uiState,
  onRetryState,
  onSaveTemplate,
  onDeleteTemplate,
}: TemplatesPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [previewTemplate, setPreviewTemplate] = useState<WhatsAppTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<WhatsAppTemplate | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Editor state
  const [formName, setFormName] = useState('');
  const [formLanguage, setFormLanguage] = useState<'en' | 'en_IN' | 'hi'>('en_IN');
  const [formCategory, setFormCategory] = useState<TemplateCategory>('UTILITY');
  const [formHeader, setFormHeader] = useState('');
  const [formBody, setFormBody] = useState('');
  const [formFooter, setFormFooter] = useState('');
  const [formCtaLabel, setFormCtaLabel] = useState('');
  const [formCtaUrl, setFormCtaUrl] = useState('');
  const [formVar1Sample, setFormVar1Sample] = useState('Aarav Dental Studio');
  const [formVar2Sample, setFormVar2Sample] = useState('https://aaravdental.example.in/book');
  const [formError, setFormError] = useState('');

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.templates.filter((tpl) => {
      if (statusFilter !== 'all' && tpl.approvalStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.bodyText.toLowerCase().includes(q)
      );
    });
  }, [store.templates, search, statusFilter]);

  if (uiState === 'loading') return <LoadingSkeleton variant="cards" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;

  const activeList = uiState === 'empty' ? [] : filteredTemplates;

  function openNewTemplateModal() {
    setEditingTemplate(null);
    setFormName('');
    setFormLanguage('en_IN');
    setFormCategory('UTILITY');
    setFormHeader('Follow-up from Aarav Dental Studio');
    setFormBody(
      'Namaste! Thank you for contacting {{1}}. Book or manage your visit at {{2}}.'
    );
    setFormFooter('Reply STOP to opt out');
    setFormCtaLabel('Book Appointment');
    setFormCtaUrl('https://aaravdental.example.in/book');
    setFormVar1Sample(store.businessProfile.name);
    setFormVar2Sample('https://aaravdental.example.in/book');
    setFormError('');
    setIsEditorOpen(true);
  }

  function openEditModal(tpl: WhatsAppTemplate) {
    setEditingTemplate(tpl);
    setFormName(tpl.name);
    setFormLanguage(tpl.language);
    setFormCategory(tpl.category);
    setFormHeader(tpl.headerText ?? '');
    setFormBody(tpl.bodyText);
    setFormFooter(tpl.footerText ?? '');
    setFormCtaLabel(tpl.ctaButtonLabel ?? '');
    setFormCtaUrl(tpl.ctaButtonUrl ?? '');
    setFormVar1Sample(tpl.variables[0]?.sampleValue ?? store.businessProfile.name);
    setFormVar2Sample(tpl.variables[1]?.sampleValue ?? 'https://aaravdental.example.in');
    setFormError('');
    setIsEditorOpen(true);
  }

  function handleDuplicate(tpl: WhatsAppTemplate) {
    const duplicate: WhatsAppTemplate = {
      ...tpl,
      id: `tpl_${Date.now()}`,
      name: `${tpl.name}_copy`,
      approvalStatus: 'draft',
      updatedAt: new Date().toISOString(),
    };
    onSaveTemplate(duplicate);
  }

  function handleEditorSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanedName = formName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (cleanedName.length < 3) {
      setFormError('Template name must be at least 3 lowercase alphanumeric or underscore characters.');
      return;
    }
    if (formBody.trim().length < 10) {
      setFormError('Template body message must be at least 10 characters.');
      return;
    }

    const nextTemplate: WhatsAppTemplate = {
      id: editingTemplate ? editingTemplate.id : `tpl_${Date.now()}`,
      businessId: store.businessProfile.id,
      name: cleanedName,
      language: formLanguage,
      category: formCategory,
      approvalStatus: editingTemplate ? editingTemplate.approvalStatus : 'draft',
      headerText: formHeader.trim() || undefined,
      bodyText: formBody.trim(),
      footerText: formFooter.trim() || undefined,
      ctaButtonLabel: formCtaLabel.trim() || undefined,
      ctaButtonUrl: formCtaUrl.trim() || undefined,
      variables: [
        { key: '{{1}}', label: 'Variable 1', sampleValue: formVar1Sample, source: 'business_name' },
        { key: '{{2}}', label: 'Variable 2', sampleValue: formVar2Sample, source: 'custom' },
      ],
      updatedAt: new Date().toISOString(),
    };

    onSaveTemplate(nextTemplate);
    setIsEditorOpen(false);
  }

  const liveDraftPreview = renderInterpolatedBody({
    bodyText: formBody,
    variables: [
      { key: '{{1}}', label: 'Var 1', sampleValue: formVar1Sample, source: 'business_name' },
      { key: '{{2}}', label: 'Var 2', sampleValue: formVar2Sample, source: 'custom' },
    ],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            WhatsApp Templates
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Create, edit, and preview post-call WhatsApp Business templates with dynamic variables.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewTemplateModal}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Template</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#10151D] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search template name or body text..."
            className="w-full min-h-[38px] rounded-lg border border-white/10 bg-[#090C10] pl-9 pr-3 py-1.5 text-xs text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#090C10] p-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'approved', label: 'Approved' },
            { id: 'pending_meta_review', label: 'Pending Review' },
            { id: 'draft', label: 'Drafts' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-emerald-500 text-[#041B15] font-semibold'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Template Grid or Empty */}
      {activeList.length === 0 ? (
        <EmptyStateCard
          title="No WhatsApp templates found"
          description="Create a structured message template with {{1}} and {{2}} variables to use across your post-call automation rules."
          actionLabel="Create First Template"
          onAction={openNewTemplateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {activeList.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#10151D] p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-[#F3F6FA] break-all">
                    {tpl.name}
                  </span>
                  <TemplateStatusLabel status={tpl.approvalStatus} />
                </div>

                <p className="mt-1.5 text-xs text-[#94A3B8]">
                  <span>{tpl.category}</span>
                  <span className="mx-1.5 text-white/25" aria-hidden="true">·</span>
                  <span>Language: {tpl.language}</span>
                  <span className="mx-1.5 text-white/25" aria-hidden="true">·</span>
                  <span>{tpl.variables.length} variables</span>
                </p>

                <div className="mt-4 rounded-lg border border-white/10 bg-[#090C10] p-4">
                  {tpl.headerText && (
                    <p className="text-xs font-semibold text-[#F3F6FA]">{tpl.headerText}</p>
                  )}
                  <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                    {renderInterpolatedBody(tpl)}
                  </p>
                  {tpl.footerText && (
                    <p className="mt-2 text-[11px] text-[#64748B]">{tpl.footerText}</p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(tpl)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1.5 text-xs text-[#E2E8F0] hover:bg-white/5 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(tpl)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1.5 text-xs text-[#E2E8F0] hover:bg-white/5 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(tpl)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#090C10] px-2.5 py-1.5 text-xs text-[#E2E8F0] hover:bg-white/5 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Duplicate</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteTemplate(tpl.id)}
                  aria-label={`Delete ${tpl.name}`}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-[#94A3B8] hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        isOpen={previewTemplate !== null}
        title={previewTemplate?.name ?? 'Template Preview'}
        subtitle="WhatsApp Business rendered preview using demo sample variables"
        onClose={() => setPreviewTemplate(null)}
        maxWidthClass="max-w-md"
      >
        {previewTemplate && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/25 bg-[#121C18] p-5">
              {previewTemplate.headerText && (
                <p className="text-sm font-semibold text-[#F3F6FA]">
                  {previewTemplate.headerText}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-[#D1FAE5]/90">
                {renderInterpolatedBody(previewTemplate)}
              </p>
              {previewTemplate.footerText && (
                <p className="mt-3 text-xs text-[#94A3B8]">{previewTemplate.footerText}</p>
              )}
              {previewTemplate.ctaButtonLabel && (
                <div className="mt-4 border-t border-white/10 pt-3 text-center text-xs font-semibold text-emerald-400">
                  {previewTemplate.ctaButtonLabel}
                </div>
              )}
            </div>
            <p className="text-xs text-[#94A3B8]">
              Live Meta template submission activates once your WhatsApp Business Account token is connected.
            </p>
          </div>
        )}
      </Modal>

      {/* Create / Edit Template Studio Modal */}
      <Modal
        isOpen={isEditorOpen}
        title={editingTemplate ? `Edit ${editingTemplate.name}` : 'Create WhatsApp Template'}
        subtitle="Changes are stored in local demo state; Meta submission requires connected WABA."
        onClose={() => setIsEditorOpen(false)}
        maxWidthClass="max-w-4xl"
      >
        <form onSubmit={handleEditorSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Template Slug
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="missed_call_followup_en_in"
                  className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Language
                  </label>
                  <select
                    value={formLanguage}
                    onChange={(e) =>
                      setFormLanguage(e.target.value as 'en' | 'en_IN' | 'hi')
                    }
                    className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-2.5 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="en_IN">en_IN</option>
                    <option value="en">en</option>
                    <option value="hi">hi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) =>
                      setFormCategory(e.target.value as TemplateCategory)
                    }
                    className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-2.5 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="UTILITY">UTILITY</option>
                    <option value="MARKETING">MARKETING</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Header Text (Optional)
              </label>
              <input
                type="text"
                value={formHeader}
                onChange={(e) => setFormHeader(e.target.value)}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Message Body (Use {'{{1}}'} and {'{{2}}'} for variables)
              </label>
              <textarea
                rows={4}
                value={formBody}
                onChange={(e) => setFormBody(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#090C10] p-3 text-xs leading-relaxed text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Sample {'{{1}}'}
                </label>
                <input
                  type="text"
                  value={formVar1Sample}
                  onChange={(e) => setFormVar1Sample(e.target.value)}
                  className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Sample {'{{2}}'}
                </label>
                <input
                  type="text"
                  value={formVar2Sample}
                  onChange={(e) => setFormVar2Sample(e.target.value)}
                  className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Footer Note
                </label>
                <input
                  type="text"
                  value={formFooter}
                  onChange={(e) => setFormFooter(e.target.value)}
                  className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={formCtaLabel}
                  onChange={(e) => setFormCtaLabel(e.target.value)}
                  className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            {formError && <p className="text-xs text-rose-400">{formError}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
              >
                Save Template Draft
              </button>
            </div>
          </div>

          {/* Live WhatsApp Phone Preview Pane */}
          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#090C10] p-5 lg:col-span-5">
            <div>
              <p className="text-xs font-medium text-[#94A3B8]">Live Message Preview</p>
              <div className="mt-4 rounded-xl border border-emerald-500/25 bg-[#121C18] p-4">
                {formHeader && (
                  <p className="text-xs font-semibold text-[#F3F6FA]">{formHeader}</p>
                )}
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#D1FAE5]/90">
                  {liveDraftPreview || 'Enter message body to preview...'}
                </p>
                {formFooter && (
                  <p className="mt-3 text-[11px] text-[#94A3B8]">{formFooter}</p>
                )}
                {formCtaLabel && (
                  <div className="mt-3 border-t border-white/10 pt-2.5 text-center text-xs font-semibold text-emerald-400">
                    {formCtaLabel}
                  </div>
                )}
              </div>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-[#64748B]">
              New or edited templates save as local drafts until Meta Business verification is active.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
