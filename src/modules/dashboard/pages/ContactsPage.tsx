import { useMemo, useState, type FormEvent } from 'react';
import { Check, MinusCircle, Plus, Search } from 'lucide-react';
import { Drawer } from '../../../components/dashboard/ui/Drawer';
import { Modal } from '../../../components/dashboard/ui/Modal';
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingSkeleton,
} from '../../../components/dashboard/ui/StateViews';
import { CallOutcomeLabel } from '../../../components/dashboard/ui/StatusText';
import type {
  ContactRecord,
  DashboardDemoStore,
  WorkspaceUiState,
} from '../../../types/dashboard';

interface ContactsPageProps {
  store: DashboardDemoStore;
  uiState: WorkspaceUiState;
  onRetryState: () => void;
  onAddContact: (contact: ContactRecord) => void;
  onUpdateContact: (contact: ContactRecord) => void;
}

export function ContactsPage({
  store,
  uiState,
  onRetryState,
  onAddContact,
  onUpdateContact,
}: ContactsPageProps) {
  const [search, setSearch] = useState('');
  const [optInFilter, setOptInFilter] = useState<'all' | 'opted_in' | 'opted_out'>('all');
  const [selectedContact, setSelectedContact] = useState<ContactRecord | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Pune');
  const [segment, setSegment] = useState('General Enquiry');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.contacts.filter((cnt) => {
      if (optInFilter === 'opted_in' && !cnt.whatsappOptIn) return false;
      if (optInFilter === 'opted_out' && cnt.whatsappOptIn) return false;
      if (!q) return true;
      return (
        cnt.fullName.toLowerCase().includes(q) ||
        cnt.phoneE164.toLowerCase().includes(q) ||
        cnt.segment.toLowerCase().includes(q) ||
        cnt.city.toLowerCase().includes(q)
      );
    });
  }, [store.contacts, search, optInFilter]);

  if (uiState === 'loading') return <LoadingSkeleton variant="table" />;
  if (uiState === 'error') return <ErrorStateCard onRetry={onRetryState} />;

  const activeContacts = uiState === 'empty' ? [] : filteredContacts;

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setFormError('Enter contact full name.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setFormError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    const localTen = digits.slice(-10);
    onAddContact({
      id: `cnt_${Date.now()}`,
      businessId: store.businessProfile.id,
      fullName: fullName.trim(),
      phoneE164: `+91 ${localTen.slice(0, 5)} ${localTen.slice(5)}`,
      city: city.trim() || 'Pune',
      segment: segment.trim() || 'General Enquiry',
      whatsappOptIn: true,
      totalCalls: 0,
      lastCallAt: new Date().toISOString(),
      lastOutcome: 'missed',
      notes: notes.trim(),
    });
    setFullName('');
    setPhone('');
    setNotes('');
    setFormError('');
    setIsAddOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F6FA]">
            Contacts
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Caller records, WhatsApp opt-in status, and coordinator notes scoped to your business.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] transition-colors hover:bg-emerald-400 sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Contact</span>
        </button>
      </div>

      {/* Filter Bar */}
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
            placeholder="Search name, +91 number, city, or segment..."
            className="w-full min-h-[38px] rounded-lg border border-white/10 bg-[#090C10] pl-9 pr-3 py-1.5 text-xs text-[#F3F6FA] placeholder:text-[#64748B] focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090C10] p-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'opted_in', label: 'WhatsApp Opted In' },
            { id: 'opted_out', label: 'Opted Out' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOptInFilter(tab.id as 'all' | 'opted_in' | 'opted_out')}
              className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                optInFilter === tab.id
                  ? 'bg-emerald-500 text-[#041B15] font-semibold'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeContacts.length === 0 ? (
        <EmptyStateCard
          title="No contacts match your filter"
          description="Callers are added here automatically when inbound calls arrive, or you can create a customer record manually."
          actionLabel="Add Contact"
          onAction={() => setIsAddOpen(true)}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#10151D]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#090C10]/60 text-[#94A3B8]">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">City &amp; Segment</th>
                  <th className="px-5 py-3 font-medium">Last Call Outcome</th>
                  <th className="px-5 py-3 font-medium">WhatsApp Opt-In</th>
                  <th className="px-5 py-3 font-medium text-right">Total Calls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {activeContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    onClick={() => setSelectedContact(contact)}
                    className="transition-colors hover:bg-white/[0.03] cursor-pointer"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#F3F6FA]">{contact.fullName}</p>
                      <p className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                        {contact.phoneE164}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-[#CBD5E1]">
                      <span>{contact.city}</span>
                      <span className="mx-1.5 text-white/25" aria-hidden="true">·</span>
                      <span className="text-[#94A3B8]">{contact.segment}</span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <CallOutcomeLabel outcome={contact.lastOutcome} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {contact.whatsappOptIn ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Opted In</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
                          <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Opted Out (STOP)</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#E2E8F0] tabular-nums">
                      {contact.totalCalls}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contact Detail Drawer */}
      <Drawer
        isOpen={selectedContact !== null}
        title={selectedContact?.fullName ?? 'Contact Details'}
        subtitle={selectedContact?.phoneE164}
        onClose={() => setSelectedContact(null)}
      >
        {selectedContact && (() => {
          const liveContact =
            store.contacts.find((c) => c.id === selectedContact.id) ?? selectedContact;
          const contactCalls = store.calls.filter(
            (c) => c.callerNumberE164 === liveContact.phoneE164
          );

          return (
            <div className="space-y-6 text-xs">
              <dl className="divide-y divide-white/10 border-y border-white/10">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#94A3B8]">City</dt>
                  <dd className="text-[#F3F6FA]">{liveContact.city}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#94A3B8]">Segment</dt>
                  <dd className="text-[#F3F6FA]">{liveContact.segment}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#94A3B8]">WhatsApp Automation</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateContact({
                          ...liveContact,
                          whatsappOptIn: !liveContact.whatsappOptIn,
                        })
                      }
                      className={`rounded-md border px-2.5 py-1 font-medium cursor-pointer ${
                        liveContact.whatsappOptIn
                          ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/15 bg-[#090C10] text-[#94A3B8]'
                      }`}
                    >
                      {liveContact.whatsappOptIn ? 'Opted In (Click to Opt-Out)' : 'Opted Out (Click to Opt-In)'}
                    </button>
                  </dd>
                </div>
              </dl>

              <div>
                <label className="block font-medium text-[#CBD5E1]">Coordinator Notes</label>
                <textarea
                  rows={3}
                  value={liveContact.notes}
                  onChange={(e) =>
                    onUpdateContact({
                      ...liveContact,
                      notes: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-white/15 bg-[#090C10] p-3 text-xs leading-relaxed text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <p className="font-medium text-[#94A3B8]">Recent Calls ({contactCalls.length})</p>
                {contactCalls.length === 0 ? (
                  <p className="mt-2 text-[#64748B]">No recent calls in demo log.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-white/10 border-y border-white/10">
                    {contactCalls.map((c) => (
                      <li key={c.id} className="flex items-center justify-between py-2.5">
                        <CallOutcomeLabel outcome={c.outcome} />
                        <span className="font-mono text-[#94A3B8] tabular-nums">
                          {new Date(c.startedAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Add Contact Modal */}
      <Modal
        isOpen={isAddOpen}
        title="Add Customer Contact"
        subtitle="Create a contact record inside your isolated tenant CRM"
        onClose={() => setIsAddOpen(false)}
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Kavita Deshmukh"
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Mobile (+91)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98220 44102"
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 font-mono text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Segment</label>
              <input
                type="text"
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="mt-1.5 w-full min-h-[38px] rounded-lg border border-white/15 bg-[#090C10] px-3 py-1.5 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#090C10] p-3 text-xs text-[#F3F6FA] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#041B15] hover:bg-emerald-400 cursor-pointer"
            >
              Save Contact
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
