import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'callflow-2f5ca';

const BIZ_A = 'biz_aarav_dental';
const BIZ_B = 'biz_bharat_auto';
const BIZ_SUSPENDED = 'biz_suspended_clinic';

const UID_OWNER = 'uid_owner_a';
const UID_ADMIN = 'uid_admin_a';
const UID_MANAGER = 'uid_manager_a';
const UID_AGENT = 'uid_agent_a';
const UID_INVITED_UID = 'uid_invited_by_uid';
const UID_INVITED_EMAIL = 'uid_invited_by_email';
const UID_SUSPENDED_MEMBER = 'uid_suspended_member';
const UID_OUTSIDER = 'uid_owner_b';

const VALID_HOURS = [
  { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '20:00' },
  { dayOfWeek: 0, isOpen: false, openTime: '00:00', closeTime: '00:00' },
];

let testEnv: RulesTestEnvironment;

function parseHostPort(raw: string | undefined, fallbackHost: string, fallbackPort: number) {
  if (!raw) return { host: fallbackHost, port: fallbackPort };
  const [host, portStr] = raw.split(':');
  return { host: host || fallbackHost, port: Number(portStr) || fallbackPort };
}

beforeAll(async () => {
  const { host, port } = parseHostPort(
    process.env.FIRESTORE_EMULATOR_HOST,
    '127.0.0.1',
    8181
  );

  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host,
      port,
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

async function seedBaseTenants() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const ts = Timestamp.now();

    // Tenant A (Active)
    await setDoc(doc(db, 'businesses', BIZ_A), {
      id: BIZ_A,
      ownerUid: UID_OWNER,
      accountStatus: 'active',
      name: 'Aarav Dental Studio',
      industry: 'Healthcare & Dental',
      city: 'Pune',
      state: 'Maharashtra',
      timezone: 'Asia/Kolkata',
      supportPhoneE164: '+912067214900',
      businessHours: VALID_HOURS,
      createdAt: ts,
      updatedAt: ts,
    });

    const tenantAMembers: Array<{
      uid: string;
      email: string;
      fullName: string;
      role: 'owner' | 'admin' | 'manager' | 'agent';
      status: 'active' | 'invited' | 'suspended';
    }> = [
      { uid: UID_OWNER, email: 'owner@aaravdental.in', fullName: 'Dr. Aarav Kulkarni', role: 'owner', status: 'active' },
      { uid: UID_ADMIN, email: 'admin@aaravdental.in', fullName: 'Sneha Joshi', role: 'admin', status: 'active' },
      { uid: UID_MANAGER, email: 'manager@aaravdental.in', fullName: 'Rohan Patil', role: 'manager', status: 'active' },
      { uid: UID_AGENT, email: 'agent@aaravdental.in', fullName: 'Neha Verma', role: 'agent', status: 'active' },
      { uid: UID_INVITED_UID, email: 'newagent@aaravdental.in', fullName: 'Kiran Deshmukh', role: 'agent', status: 'invited' },
      { uid: UID_SUSPENDED_MEMBER, email: 'suspended@aaravdental.in', fullName: 'Former Staff', role: 'agent', status: 'suspended' },
    ];

    for (const member of tenantAMembers) {
      await setDoc(doc(db, 'businesses', BIZ_A, 'members', member.uid), {
        uid: member.uid,
        businessId: BIZ_A,
        email: member.email,
        fullName: member.fullName,
        role: member.role,
        status: member.status,
        invitedByUid: UID_OWNER,
        invitedAt: ts,
        ...(member.status === 'active' ? { joinedAt: ts } : {}),
        updatedAt: ts,
      });

      await setDoc(doc(db, 'users', member.uid, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: 'Aarav Dental Studio',
        uid: member.uid,
        role: member.role,
        status: member.status,
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Tenant A operational fixtures
    await setDoc(doc(db, 'businesses', BIZ_A, 'phoneNumbers', 'ph_main'), {
      id: 'ph_main',
      businessId: BIZ_A,
      label: 'Pune Front Desk',
      virtualNumberE164: '+912067214900',
      provider: 'exotel',
      providerNumberId: 'exo_9911',
      webhookEndpointId: 'wh_exo_01',
      webhookConfigVerified: true,
      connectionState: 'webhook_configured',
      assignedDesk: 'Reception',
      isActive: true,
      callsLast30Days: 142,
      createdAt: ts,
      updatedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'templates', 'tpl_approved'), {
      id: 'tpl_approved',
      businessId: BIZ_A,
      name: 'missed_call_followup_en_in',
      language: 'en_IN',
      category: 'UTILITY',
      approvalStatus: 'approved',
      bodyText: 'Namaste {{1}}, sorry we missed your call at Aarav Dental.',
      variables: [
        { key: '{{1}}', label: 'Caller Name', sampleValue: 'Rajesh', source: 'caller_name' },
      ],
      createdByUid: UID_OWNER,
      createdAt: ts,
      updatedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'templates', 'tpl_draft'), {
      id: 'tpl_draft',
      businessId: BIZ_A,
      name: 'new_draft_followup',
      language: 'en_IN',
      category: 'UTILITY',
      approvalStatus: 'draft',
      bodyText: 'Draft template body waiting for backend approval.',
      variables: [],
      createdByUid: UID_MANAGER,
      createdAt: ts,
      updatedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'automations', 'rule_missed'), {
      id: 'rule_missed',
      businessId: BIZ_A,
      name: 'Missed Call Auto Reply',
      isEnabled: true,
      triggerOutcomes: ['missed', 'after_hours'],
      phoneConfigIds: ['ph_main'],
      templateId: 'tpl_approved',
      delaySeconds: 5,
      cooldownMinutes: 720,
      onlyOutsideBusinessHours: false,
      createdByUid: UID_ADMIN,
      createdAt: ts,
      updatedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'calls', 'call_001'), {
      id: 'call_001',
      businessId: BIZ_A,
      phoneConfigId: 'ph_main',
      callerNumberE164: '+919820012345',
      direction: 'inbound',
      outcome: 'missed',
      durationSeconds: 0,
      startedAt: '2026-11-30T10:00:00+05:30',
      endedAt: '2026-11-30T10:00:15+05:30',
      whatsappDispatchStatus: 'delivered',
      ingestedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'optInRecords', 'optin_valid_rajesh'), {
      id: 'optin_valid_rajesh',
      businessId: BIZ_A,
      phoneE164: '+919820012345',
      source: 'whatsapp_inbound_keyword',
      status: 'verified',
      evidenceReference: 'wamid.HBgMOTE5ODIwMDEyMzQ1FQIA',
      capturedAt: ts,
      verifiedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'optInRecords', 'optin_revoked'), {
      id: 'optin_revoked',
      businessId: BIZ_A,
      phoneE164: '+919820012345',
      source: 'whatsapp_inbound_keyword',
      status: 'revoked',
      evidenceReference: 'wamid.REVOKED',
      capturedAt: ts,
      verifiedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
      id: 'cnt_rajesh',
      businessId: BIZ_A,
      fullName: 'Rajesh Sharma',
      phoneE164: '+919820012345',
      city: 'Pune',
      segment: 'Root Canal',
      whatsappOptIn: false,
      notes: 'Requested callback',
      createdAt: ts,
      updatedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'analytics', '2026-11-30'), {
      businessId: BIZ_A,
      isoDate: '2026-11-30',
      dateLabel: '30 Nov',
      totalCalls: 42,
      missedCalls: 11,
      answeredCalls: 28,
      afterHoursCalls: 3,
      whatsappSent: 14,
      whatsappDelivered: 13,
      whatsappRead: 10,
      cooldownSkipped: 1,
      updatedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'subscriptions', 'sub_active'), {
      id: 'sub_active',
      businessId: BIZ_A,
      tier: 'growth',
      cycle: 'monthly',
      status: 'active',
      monthlyMessageQuota: 5000,
      messagesUsedThisCycle: 1240,
      includedVirtualNumbers: 3,
      currentPeriodStart: '2026-11-01',
      currentPeriodEnd: '2026-11-30',
      updatedAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'invoices', 'inv_2026_11'), {
      id: 'inv_2026_11',
      businessId: BIZ_A,
      invoiceNumber: 'CF-2026-0011',
      billingPeriod: 'Nov 2026',
      issuedDate: '2026-11-01',
      planName: 'Growth Monthly',
      subtotalInr: 2499,
      gstInr: 450,
      totalInr: 2949,
      status: 'paid',
      gstBreakdownType: 'CGST + SGST (9% + 9%)',
      createdAt: ts,
    });

    await setDoc(doc(db, 'businesses', BIZ_A, 'invitations', 'inv_priya'), {
      id: 'inv_priya',
      businessId: BIZ_A,
      businessName: 'Aarav Dental Studio',
      email: 'priya@aaravdental.in',
      fullName: 'Priya Deshpande',
      role: 'manager',
      status: 'pending',
      invitedByUid: UID_ADMIN,
      createdAt: ts,
      updatedAt: ts,
    });

    // Tenant B (Separate tenant for cross-tenant isolation tests)
    await setDoc(doc(db, 'businesses', BIZ_B), {
      id: BIZ_B,
      ownerUid: UID_OUTSIDER,
      accountStatus: 'active',
      name: 'Bharat Auto Care',
      industry: 'Automotive',
      city: 'Mumbai',
      state: 'Maharashtra',
      timezone: 'Asia/Kolkata',
      supportPhoneE164: '+912240019900',
      businessHours: VALID_HOURS,
      createdAt: ts,
      updatedAt: ts,
    });
    await setDoc(doc(db, 'businesses', BIZ_B, 'members', UID_OUTSIDER), {
      uid: UID_OUTSIDER,
      businessId: BIZ_B,
      email: 'owner@bharatauto.in',
      fullName: 'Vikram Mehta',
      role: 'owner',
      status: 'active',
      invitedByUid: UID_OUTSIDER,
      invitedAt: ts,
      joinedAt: ts,
      updatedAt: ts,
    });
    await setDoc(doc(db, 'businesses', BIZ_B, 'contacts', 'cnt_b'), {
      id: 'cnt_b',
      businessId: BIZ_B,
      fullName: 'Customer B',
      phoneE164: '+919911122233',
      city: 'Mumbai',
      segment: 'Service',
      whatsappOptIn: false,
      notes: '',
      createdAt: ts,
      updatedAt: ts,
    });

    // Suspended Tenant
    await setDoc(doc(db, 'businesses', BIZ_SUSPENDED), {
      id: BIZ_SUSPENDED,
      ownerUid: UID_OWNER,
      accountStatus: 'suspended',
      name: 'Suspended Clinic',
      industry: 'Healthcare',
      city: 'Pune',
      state: 'Maharashtra',
      timezone: 'Asia/Kolkata',
      supportPhoneE164: '+912067000000',
      businessHours: VALID_HOURS,
      createdAt: ts,
      updatedAt: ts,
    });
    await setDoc(doc(db, 'businesses', BIZ_SUSPENDED, 'members', UID_OWNER), {
      uid: UID_OWNER,
      businessId: BIZ_SUSPENDED,
      email: 'owner@aaravdental.in',
      fullName: 'Dr. Aarav Kulkarni',
      role: 'owner',
      status: 'active',
      invitedByUid: UID_OWNER,
      invitedAt: ts,
      joinedAt: ts,
      updatedAt: ts,
    });
    await setDoc(doc(db, 'businesses', BIZ_SUSPENDED, 'contacts', 'cnt_susp'), {
      id: 'cnt_susp',
      businessId: BIZ_SUSPENDED,
      fullName: 'Suspended Contact',
      phoneE164: '+919800000001',
      city: 'Pune',
      segment: 'Enquiry',
      whatsappOptIn: false,
      notes: '',
      createdAt: ts,
      updatedAt: ts,
    });
  });
}

beforeEach(async () => {
  await testEnv.clearFirestore();
  await seedBaseTenants();
});

describe('CALLFLOW Firestore Security Rules (Stage 3.4)', () => {
  describe('1. Unauthenticated access', () => {
    it('denies all reads and writes for unauthenticated callers', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();

      await assertFails(getDoc(doc(anonDb, 'users', UID_OWNER)));
      await assertFails(getDoc(doc(anonDb, 'businesses', BIZ_A)));
      await assertFails(getDocs(collection(anonDb, 'businesses', BIZ_A, 'calls')));
      await assertFails(getDocs(collection(anonDb, 'businesses', BIZ_A, 'contacts')));
      await assertFails(getDocs(collection(anonDb, 'businesses', BIZ_A, 'templates')));
      await assertFails(getDocs(collection(anonDb, 'businesses', BIZ_A, 'subscriptions')));
      await assertFails(
        setDoc(doc(anonDb, 'businesses', 'biz_rogue'), {
          id: 'biz_rogue',
          ownerUid: 'anon',
        })
      );
    });
  });

  describe('2. Role permissions (owner, admin, manager, agent) & PII isolation', () => {
    it('allows owner and admin to manage business profile, phones, invitations, and billing reads', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      const adminDb = testEnv.authenticatedContext(UID_ADMIN).firestore();

      await assertSucceeds(getDoc(doc(ownerDb, 'businesses', BIZ_A)));
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A), {
          city: 'Mumbai',
          updatedAt: serverTimestamp(),
        })
      );

      await assertSucceeds(getDocs(collection(adminDb, 'businesses', BIZ_A, 'members')));
      await assertSucceeds(getDocs(collection(adminDb, 'businesses', BIZ_A, 'subscriptions')));
      await assertSucceeds(getDocs(collection(adminDb, 'businesses', BIZ_A, 'invoices')));

      // Admin can create an unprovisioned phone draft
      await assertSucceeds(
        setDoc(doc(adminDb, 'businesses', BIZ_A, 'phoneNumbers', 'ph_new'), {
          id: 'ph_new',
          businessId: BIZ_A,
          label: 'Baner Desk',
          virtualNumberE164: '+912067214955',
          provider: 'exotel',
          connectionState: 'not_connected',
          assignedDesk: 'Baner Branch',
          isActive: true,
          callsLast30Days: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('scopes manager permissions to templates, automations, contacts, calls, and analytics only', async () => {
      const managerDb = testEnv.authenticatedContext(UID_MANAGER).firestore();

      // Allowed
      await assertSucceeds(getDocs(collection(managerDb, 'businesses', BIZ_A, 'calls')));
      await assertSucceeds(getDocs(collection(managerDb, 'businesses', BIZ_A, 'analytics')));
      await assertSucceeds(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'templates', 'tpl_mgr'), {
          id: 'tpl_mgr',
          businessId: BIZ_A,
          name: 'after_hours_reply',
          language: 'en_IN',
          category: 'UTILITY',
          approvalStatus: 'draft',
          bodyText: 'Thanks for calling Aarav Dental after hours.',
          variables: [],
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(deleteDoc(doc(managerDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh')));

      // Denied: business settings, phone numbers, member list PII, billing/invoices
      await assertFails(
        updateDoc(doc(managerDb, 'businesses', BIZ_A), {
          name: 'Hijacked Name',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(managerDb, 'businesses', BIZ_A, 'phoneNumbers', 'ph_main'), {
          label: 'Edited by Manager',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(getDocs(collection(managerDb, 'businesses', BIZ_A, 'members')));
      await assertFails(getDocs(collection(managerDb, 'businesses', BIZ_A, 'subscriptions')));
      await assertFails(getDocs(collection(managerDb, 'businesses', BIZ_A, 'invoices')));
    });

    it('restricts agent access: allows calls/contacts/self-membership, denies teammate PII, templates, automations, phones, billing, and contact deletion', async () => {
      const agentDb = testEnv.authenticatedContext(UID_AGENT).firestore();

      // Allowed
      await assertSucceeds(getDoc(doc(agentDb, 'businesses', BIZ_A, 'members', UID_AGENT)));
      await assertSucceeds(getDocs(collection(agentDb, 'businesses', BIZ_A, 'calls')));
      await assertSucceeds(getDocs(collection(agentDb, 'businesses', BIZ_A, 'contacts')));
      await assertSucceeds(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          notes: 'Called back and booked slot',
          updatedAt: serverTimestamp(),
        })
      );

      // Denied: reading other members' email/phone PII or listing team members
      await assertFails(getDoc(doc(agentDb, 'businesses', BIZ_A, 'members', UID_OWNER)));
      await assertFails(getDocs(collection(agentDb, 'businesses', BIZ_A, 'members')));

      // Denied: contact deletion, templates, automations, phones, billing, client call writes
      await assertFails(deleteDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh')));
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'templates', 'tpl_agent'), {
          id: 'tpl_agent',
          businessId: BIZ_A,
          name: 'agent_tpl',
          language: 'en_IN',
          category: 'UTILITY',
          approvalStatus: 'draft',
          bodyText: 'Agent should not create templates.',
          variables: [],
          createdByUid: UID_AGENT,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(deleteDoc(doc(agentDb, 'businesses', BIZ_A, 'automations', 'rule_missed')));
      await assertFails(getDocs(collection(agentDb, 'businesses', BIZ_A, 'subscriptions')));
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'calls', 'call_forged'), {
          id: 'call_forged',
          businessId: BIZ_A,
        })
      );
    });
  });

  describe('3. Cross-tenant isolation', () => {
    it('blocks Tenant B owner from reading or writing any Tenant A resources', async () => {
      const outsiderDb = testEnv.authenticatedContext(UID_OUTSIDER).firestore();

      await assertFails(getDoc(doc(outsiderDb, 'businesses', BIZ_A)));
      await assertFails(getDocs(collection(outsiderDb, 'businesses', BIZ_A, 'contacts')));
      await assertFails(getDocs(collection(outsiderDb, 'businesses', BIZ_A, 'calls')));
      await assertFails(getDocs(collection(outsiderDb, 'businesses', BIZ_A, 'templates')));
      await assertFails(
        updateDoc(doc(outsiderDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          notes: 'Cross-tenant tamper',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(outsiderDb, 'businesses', BIZ_A, 'contacts', 'cnt_cross'), {
          id: 'cnt_cross',
          businessId: BIZ_A,
          fullName: 'Cross Tenant',
          phoneE164: '+919811111111',
          city: 'Mumbai',
          segment: 'Hacked',
          whatsappOptIn: false,
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    });
  });

  describe('4. Suspended business enforcement', () => {
    it('blocks all reads and writes when business accountStatus is suspended, even for the owner', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();

      await assertFails(getDoc(doc(ownerDb, 'businesses', BIZ_SUSPENDED)));
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_SUSPENDED), {
          city: 'Delhi',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(getDocs(collection(ownerDb, 'businesses', BIZ_SUSPENDED, 'contacts')));
      await assertFails(
        getDoc(doc(ownerDb, 'businesses', BIZ_SUSPENDED, 'members', UID_OWNER))
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_SUSPENDED, 'contacts', 'cnt_susp'), {
          notes: 'Should fail on suspended tenant',
          updatedAt: serverTimestamp(),
        })
      );
    });
  });

  describe('5. Forging attempts (template approval, phone provisioning, WhatsApp consent)', () => {
    it('blocks clients from creating approved templates or modifying approvalStatus', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();

      // Cannot create with approvalStatus: 'approved'
      await assertFails(
        setDoc(doc(ownerDb, 'businesses', BIZ_A, 'templates', 'tpl_forged'), {
          id: 'tpl_forged',
          businessId: BIZ_A,
          name: 'forged_approved_tpl',
          language: 'en_IN',
          category: 'UTILITY',
          approvalStatus: 'approved',
          bodyText: 'Bypassing Meta review should fail.',
          variables: [],
          createdByUid: UID_OWNER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Cannot update draft template approvalStatus to 'approved'
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A, 'templates', 'tpl_draft'), {
          approvalStatus: 'approved',
          updatedAt: serverTimestamp(),
        })
      );

      // Allowed to update body text without touching approvalStatus
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A, 'templates', 'tpl_draft'), {
          bodyText: 'Updated draft text while staying in draft.',
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('blocks clients from forging phone provisioning, webhook configuration, or connection state', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();

      // Cannot create with webhook_configured or webhookEndpointId or callsLast30Days > 0
      await assertFails(
        setDoc(doc(ownerDb, 'businesses', BIZ_A, 'phoneNumbers', 'ph_forged'), {
          id: 'ph_forged',
          businessId: BIZ_A,
          label: 'Forged Line',
          virtualNumberE164: '+912067219999',
          provider: 'exotel',
          webhookEndpointId: 'wh_forged',
          connectionState: 'webhook_configured',
          isActive: true,
          callsLast30Days: 50,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Cannot update provider, webhookEndpointId, connectionState, or virtualNumberE164
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A, 'phoneNumbers', 'ph_main'), {
          connectionState: 'not_connected',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A, 'phoneNumbers', 'ph_main'), {
          webhookEndpointId: 'wh_tampered',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A, 'phoneNumbers', 'ph_main'), {
          provider: 'twilio',
          updatedAt: serverTimestamp(),
        })
      );

      // Allowed to update safe display/toggle settings
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A, 'phoneNumbers', 'ph_main'), {
          label: 'Pune Main Desk',
          assignedDesk: 'Primary Reception',
          isActive: false,
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('blocks WhatsApp consent forgery and requires backend-verified optInRecords evidence; supports optional contact call-history fields', async () => {
      const agentDb = testEnv.authenticatedContext(UID_AGENT).firestore();

      // Client cannot create backend optInRecords directly
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'optInRecords', 'optin_forged'), {
          id: 'optin_forged',
          businessId: BIZ_A,
          phoneE164: '+919820012345',
          source: 'whatsapp_inbound_keyword',
          status: 'verified',
          evidenceReference: 'fake',
          capturedAt: serverTimestamp(),
          verifiedAt: serverTimestamp(),
        })
      );

      // Cannot create contact with whatsappOptIn: true and no optInRecordId
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_no_proof'), {
          id: 'cnt_no_proof',
          businessId: BIZ_A,
          fullName: 'Unconsented Caller',
          phoneE164: '+919876543210',
          city: 'Pune',
          segment: 'Consultation',
          whatsappOptIn: true,
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Cannot create contact forging call history (lastCallAt/lastOutcome or totalCalls > 0)
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_forged_calls'), {
          id: 'cnt_forged_calls',
          businessId: BIZ_A,
          fullName: 'Fake Call History',
          phoneE164: '+919876543210',
          city: 'Pune',
          segment: 'Consultation',
          whatsappOptIn: false,
          totalCalls: 5,
          lastCallAt: '2026-11-30T10:00:00+05:30',
          lastOutcome: 'missed',
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Allowed: create manual contact with whatsappOptIn: false and omitted optional call-history fields
      await assertSucceeds(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_manual'), {
          id: 'cnt_manual',
          businessId: BIZ_A,
          fullName: 'Manual CRM Lead',
          phoneE164: '+919876543210',
          city: 'Pune',
          segment: 'Walk-in',
          whatsappOptIn: false,
          notes: 'Visited reception',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Denied: cannot opt-in contact using a revoked optInRecordId or mismatched phone
      await assertFails(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          whatsappOptIn: true,
          optInRecordId: 'optin_revoked',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_manual'), {
          whatsappOptIn: true,
          optInRecordId: 'optin_valid_rajesh', // phone mismatch!
          updatedAt: serverTimestamp(),
        })
      );

      // Denied: clients cannot forge optInSource or optInVerifiedAt (even with whatsappOptIn: false or valid optInRecordId)
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_forged_meta'), {
          id: 'cnt_forged_meta',
          businessId: BIZ_A,
          fullName: 'Forged Consent Metadata',
          phoneE164: '+919820012345',
          city: 'Pune',
          segment: 'Walk-in',
          whatsappOptIn: true,
          optInRecordId: 'optin_valid_rajesh',
          optInSource: 'signed_consent_upload',
          optInVerifiedAt: serverTimestamp(),
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          whatsappOptIn: true,
          optInRecordId: 'optin_valid_rajesh',
          optInSource: 'whatsapp_inbound_keyword',
          optInVerifiedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Allowed: link valid backend-verified optInRecord matching contact phoneE164 without forging metadata, and later opt out
      await assertSucceeds(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          whatsappOptIn: true,
          optInRecordId: 'optin_valid_rajesh',
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          whatsappOptIn: false,
          updatedAt: serverTimestamp(),
        })
      );
    });
  });

  describe('6. Membership lifecycle, atomic sync, invitations & businessHours validation', () => {
    it('enforces verified email and atomic batch creation of business + owner member + user membership index and validates businessHours', async () => {
      const userDb = testEnv
        .authenticatedContext('uid_new_founder', {
          email: 'founder@clinic.in',
          email_verified: true,
        })
        .firestore();

      // Invalid businessHours entry rejected
      const badHoursBatch = writeBatch(userDb);
      badHoursBatch.set(doc(userDb, 'businesses', 'biz_bad_hours'), {
        id: 'biz_bad_hours',
        ownerUid: 'uid_new_founder',
        accountStatus: 'active',
        name: 'Bad Hours Clinic',
        industry: 'Healthcare',
        city: 'Pune',
        state: 'Maharashtra',
        timezone: 'Asia/Kolkata',
        supportPhoneE164: '+912067111111',
        businessHours: [{ dayOfWeek: 9, isOpen: true, openTime: '25:99', closeTime: '18:00' }],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      badHoursBatch.set(doc(userDb, 'businesses', 'biz_bad_hours', 'members', 'uid_new_founder'), {
        uid: 'uid_new_founder',
        businessId: 'biz_bad_hours',
        email: 'founder@clinic.in',
        fullName: 'Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: 'uid_new_founder',
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      badHoursBatch.set(doc(userDb, 'users', 'uid_new_founder', 'memberships', 'biz_bad_hours'), {
        businessId: 'biz_bad_hours',
        businessName: 'Bad Hours Clinic',
        uid: 'uid_new_founder',
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(badHoursBatch.commit());

      // Non-atomic business creation (missing user membership index) rejected
      const nonAtomicBatch = writeBatch(userDb);
      nonAtomicBatch.set(doc(userDb, 'businesses', 'biz_non_atomic'), {
        id: 'biz_non_atomic',
        ownerUid: 'uid_new_founder',
        accountStatus: 'active',
        name: 'Non Atomic Clinic',
        industry: 'Healthcare',
        city: 'Pune',
        state: 'Maharashtra',
        timezone: 'Asia/Kolkata',
        supportPhoneE164: '+912067111111',
        businessHours: VALID_HOURS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      nonAtomicBatch.set(doc(userDb, 'businesses', 'biz_non_atomic', 'members', 'uid_new_founder'), {
        uid: 'uid_new_founder',
        businessId: 'biz_non_atomic',
        email: 'founder@clinic.in',
        fullName: 'Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: 'uid_new_founder',
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(nonAtomicBatch.commit());

      // Valid atomic onboarding succeeds
      const goodBatch = writeBatch(userDb);
      goodBatch.set(doc(userDb, 'businesses', 'biz_valid_new'), {
        id: 'biz_valid_new',
        ownerUid: 'uid_new_founder',
        accountStatus: 'active',
        name: 'Valid New Clinic',
        industry: 'Healthcare',
        city: 'Pune',
        state: 'Maharashtra',
        timezone: 'Asia/Kolkata',
        supportPhoneE164: '+912067111111',
        businessHours: VALID_HOURS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      goodBatch.set(doc(userDb, 'businesses', 'biz_valid_new', 'members', 'uid_new_founder'), {
        uid: 'uid_new_founder',
        businessId: 'biz_valid_new',
        email: 'founder@clinic.in',
        fullName: 'Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: 'uid_new_founder',
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      goodBatch.set(doc(userDb, 'users', 'uid_new_founder', 'memberships', 'biz_valid_new'), {
        businessId: 'biz_valid_new',
        businessName: 'Valid New Clinic',
        uid: 'uid_new_founder',
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(goodBatch.commit());
    });

    it('requires atomic synchronization for member role updates and removals, and protects owner record', async () => {
      const adminDb = testEnv.authenticatedContext(UID_ADMIN).firestore();

      // Desynced role update (without updating users/{uid}/memberships/{bizId}) rejected
      await assertFails(
        updateDoc(doc(adminDb, 'businesses', BIZ_A, 'members', UID_AGENT), {
          role: 'manager',
          updatedAt: serverTimestamp(),
        })
      );

      // Atomic role update succeeds
      const roleBatch = writeBatch(adminDb);
      roleBatch.update(doc(adminDb, 'businesses', BIZ_A, 'members', UID_AGENT), {
        role: 'manager',
        updatedAt: serverTimestamp(),
      });
      roleBatch.update(doc(adminDb, 'users', UID_AGENT, 'memberships', BIZ_A), {
        role: 'manager',
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(roleBatch.commit());

      // Cannot delete owner or modify owner role
      const ownerDeleteBatch = writeBatch(adminDb);
      ownerDeleteBatch.delete(doc(adminDb, 'businesses', BIZ_A, 'members', UID_OWNER));
      ownerDeleteBatch.delete(doc(adminDb, 'users', UID_OWNER, 'memberships', BIZ_A));
      await assertFails(ownerDeleteBatch.commit());

      // Desynced member delete fails; atomic delete succeeds
      await assertFails(deleteDoc(doc(adminDb, 'businesses', BIZ_A, 'members', UID_AGENT)));
      const delBatch = writeBatch(adminDb);
      delBatch.delete(doc(adminDb, 'businesses', BIZ_A, 'members', UID_AGENT));
      delBatch.delete(doc(adminDb, 'users', UID_AGENT, 'memberships', BIZ_A));
      await assertSucceeds(delBatch.commit());
    });

    it('supports secure invitation acceptance for both UID-targeted and verified email invitations', async () => {
      // 1) UID-targeted invited user must have verified matching email and cannot escalate role
      const unverifiedInvitedUidDb = testEnv
        .authenticatedContext(UID_INVITED_UID, {
          email: 'newagent@aaravdental.in',
          email_verified: false,
        })
        .firestore();
      const unverifiedUidBatch = writeBatch(unverifiedInvitedUidDb);
      unverifiedUidBatch.update(
        doc(unverifiedInvitedUidDb, 'businesses', BIZ_A, 'members', UID_INVITED_UID),
        {
          status: 'active',
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
      unverifiedUidBatch.update(
        doc(unverifiedInvitedUidDb, 'users', UID_INVITED_UID, 'memberships', BIZ_A),
        {
          status: 'active',
          updatedAt: serverTimestamp(),
        }
      );
      await assertFails(unverifiedUidBatch.commit());

      const wrongEmailInvitedUidDb = testEnv
        .authenticatedContext(UID_INVITED_UID, {
          email: 'wrong@aaravdental.in',
          email_verified: true,
        })
        .firestore();
      const wrongEmailUidBatch = writeBatch(wrongEmailInvitedUidDb);
      wrongEmailUidBatch.update(
        doc(wrongEmailInvitedUidDb, 'businesses', BIZ_A, 'members', UID_INVITED_UID),
        {
          status: 'active',
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
      wrongEmailUidBatch.update(
        doc(wrongEmailInvitedUidDb, 'users', UID_INVITED_UID, 'memberships', BIZ_A),
        {
          status: 'active',
          updatedAt: serverTimestamp(),
        }
      );
      await assertFails(wrongEmailUidBatch.commit());

      const invitedUidDb = testEnv
        .authenticatedContext(UID_INVITED_UID, {
          email: 'newagent@aaravdental.in',
          email_verified: true,
        })
        .firestore();

      // Cannot escalate role from agent -> admin while accepting
      const escalateBatch = writeBatch(invitedUidDb);
      escalateBatch.update(doc(invitedUidDb, 'businesses', BIZ_A, 'members', UID_INVITED_UID), {
        role: 'admin',
        status: 'active',
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      escalateBatch.update(doc(invitedUidDb, 'users', UID_INVITED_UID, 'memberships', BIZ_A), {
        role: 'admin',
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      await assertFails(escalateBatch.commit());

      // Valid verified atomic acceptance succeeds
      const acceptUidBatch = writeBatch(invitedUidDb);
      acceptUidBatch.update(doc(invitedUidDb, 'businesses', BIZ_A, 'members', UID_INVITED_UID), {
        status: 'active',
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      acceptUidBatch.update(doc(invitedUidDb, 'users', UID_INVITED_UID, 'memberships', BIZ_A), {
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(acceptUidBatch.commit());

      // Suspended user CANNOT self-activate
      const suspendedDb = testEnv.authenticatedContext(UID_SUSPENDED_MEMBER).firestore();
      const reactivateBatch = writeBatch(suspendedDb);
      reactivateBatch.update(doc(suspendedDb, 'businesses', BIZ_A, 'members', UID_SUSPENDED_MEMBER), {
        status: 'active',
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      reactivateBatch.update(doc(suspendedDb, 'users', UID_SUSPENDED_MEMBER, 'memberships', BIZ_A), {
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      await assertFails(reactivateBatch.commit());

      // 2) Email-based invitation requires verified matching email and atomic claim
      const unverifiedPriyaDb = testEnv
        .authenticatedContext(UID_INVITED_EMAIL, {
          email: 'priya@aaravdental.in',
          email_verified: false,
        })
        .firestore();
      await assertFails(getDoc(doc(unverifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya')));

      const verifiedPriyaDb = testEnv
        .authenticatedContext(UID_INVITED_EMAIL, {
          email: 'priya@aaravdental.in',
          email_verified: true,
        })
        .firestore();
      const inviteSnap = await assertSucceeds(
        getDoc(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya'))
      );
      const inviteData = inviteSnap.data()!;

      const claimBatch = writeBatch(verifiedPriyaDb);
      claimBatch.update(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya'), {
        status: 'accepted',
        acceptedByUid: UID_INVITED_EMAIL,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      claimBatch.set(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'members', UID_INVITED_EMAIL), {
        uid: UID_INVITED_EMAIL,
        businessId: BIZ_A,
        email: 'priya@aaravdental.in',
        fullName: 'Priya Deshpande',
        role: inviteData.role,
        status: 'active',
        invitedByUid: inviteData.invitedByUid,
        inviteId: 'inv_priya',
        invitedAt: inviteData.createdAt,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      claimBatch.set(doc(verifiedPriyaDb, 'users', UID_INVITED_EMAIL, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: inviteData.businessName,
        uid: UID_INVITED_EMAIL,
        role: inviteData.role,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(claimBatch.commit());
    });
  });

  describe('7. Automation array, phone ref, and template approval validation', () => {
    it('blocks invalid triggerOutcomes elements, non-existent phoneConfigIds, and unapproved templates; allows valid references', async () => {
      const managerDb = testEnv.authenticatedContext(UID_MANAGER).firestore();

      // Invalid triggerOutcomes item at index 1
      await assertFails(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_bad_outcome'), {
          id: 'rule_bad_outcome',
          businessId: BIZ_A,
          name: 'Bad Outcome Rule',
          isEnabled: true,
          triggerOutcomes: ['missed', 'invalid_outcome'],
          phoneConfigIds: ['ph_main'],
          templateId: 'tpl_approved',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Non-existent phoneConfigId reference
      await assertFails(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_bad_phone'), {
          id: 'rule_bad_phone',
          businessId: BIZ_A,
          name: 'Missing Phone Ref Rule',
          isEnabled: true,
          triggerOutcomes: ['missed'],
          phoneConfigIds: ['ph_main', 'ph_does_not_exist'],
          templateId: 'tpl_approved',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Unapproved (draft) template reference
      await assertFails(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_draft_tpl'), {
          id: 'rule_draft_tpl',
          businessId: BIZ_A,
          name: 'Unapproved Template Rule',
          isEnabled: true,
          triggerOutcomes: ['missed'],
          phoneConfigIds: ['ph_main'],
          templateId: 'tpl_draft',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Valid rule referencing existing phone and approved template succeeds
      await assertSucceeds(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_valid_2'), {
          id: 'rule_valid_2',
          businessId: BIZ_A,
          name: 'Valid Busy Follow-Up',
          isEnabled: true,
          triggerOutcomes: ['busy', 'voicemail'],
          phoneConfigIds: ['ph_main'],
          templateId: 'tpl_approved',
          delaySeconds: 10,
          cooldownMinutes: 120,
          onlyOutsideBusinessHours: true,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    });
  });

  describe('8. Stage 3.5 Business Onboarding & Email Verification Enforcement', () => {
    it('blocks unverified users from creating a business workspace while allowing base user profile creation', async () => {
      const uid = 'uid_unverified_signup';
      const unverifiedDb = testEnv
        .authenticatedContext(uid, { email: 'unverified@clinic.in', email_verified: false })
        .firestore();

      // Base user profile write succeeds without passwords or roles
      await assertSucceeds(
        setDoc(doc(unverifiedDb, 'users', uid), {
          uid,
          email: 'unverified@clinic.in',
          displayName: 'New User',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Attempting atomic business workspace creation while email_verified == false fails
      const unverifiedBizBatch = writeBatch(unverifiedDb);
      unverifiedBizBatch.set(doc(unverifiedDb, 'businesses', 'biz_unverified'), {
        id: 'biz_unverified',
        ownerUid: uid,
        accountStatus: 'active',
        name: 'Unverified Clinic',
        industry: 'Healthcare & Clinics',
        businessEmail: 'desk@clinic.in',
        address: 'MG Road',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411001',
        country: 'India',
        timezone: 'Asia/Kolkata',
        supportPhoneE164: '+919820011223',
        businessHours: VALID_HOURS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      unverifiedBizBatch.set(doc(unverifiedDb, 'businesses', 'biz_unverified', 'members', uid), {
        uid,
        businessId: 'biz_unverified',
        email: 'unverified@clinic.in',
        fullName: 'New User',
        role: 'owner',
        status: 'active',
        invitedByUid: uid,
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      unverifiedBizBatch.set(doc(unverifiedDb, 'users', uid, 'memberships', 'biz_unverified'), {
        businessId: 'biz_unverified',
        businessName: 'Unverified Clinic',
        uid,
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(unverifiedBizBatch.commit());
    });

    it('allows verified users to atomically create workspaces with onboarding fields, switch between multiple authorized businesses, and still blocks privilege escalation or cross-tenant reads', async () => {
      const uid = 'uid_verified_onboarding';
      const verifiedDb = testEnv
        .authenticatedContext(uid, { email: 'founder@sunrise.in', email_verified: true })
        .firestore();

      await assertSucceeds(
        setDoc(doc(verifiedDb, 'users', uid), {
          uid,
          email: 'founder@sunrise.in',
          displayName: 'Sunrise Founder',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Cannot assign another user as owner or inject extra admin during onboarding batch
      const spoofOwnerBatch = writeBatch(verifiedDb);
      spoofOwnerBatch.set(doc(verifiedDb, 'businesses', 'biz_spoof_owner'), {
        id: 'biz_spoof_owner',
        ownerUid: UID_OUTSIDER,
        accountStatus: 'active',
        name: 'Spoofed Clinic',
        industry: 'Healthcare & Clinics',
        city: 'Pune',
        state: 'Maharashtra',
        timezone: 'Asia/Kolkata',
        supportPhoneE164: '+919820011223',
        businessHours: VALID_HOURS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      spoofOwnerBatch.set(doc(verifiedDb, 'businesses', 'biz_spoof_owner', 'members', uid), {
        uid,
        businessId: 'biz_spoof_owner',
        email: 'founder@sunrise.in',
        fullName: 'Sunrise Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: uid,
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      spoofOwnerBatch.set(doc(verifiedDb, 'users', uid, 'memberships', 'biz_spoof_owner'), {
        businessId: 'biz_spoof_owner',
        businessName: 'Spoofed Clinic',
        uid,
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(spoofOwnerBatch.commit());

      // Create first business workspace with full Stage 3.5 fields & atomic user defaultBusinessId update
      const createBiz1 = writeBatch(verifiedDb);
      createBiz1.set(doc(verifiedDb, 'businesses', 'biz_sunrise_pune'), {
        id: 'biz_sunrise_pune',
        ownerUid: uid,
        accountStatus: 'active',
        name: 'Sunrise Dental Pune',
        industry: 'Dental & Diagnostics',
        businessEmail: 'care@sunrise.in',
        address: '402 FC Road, Shivajinagar',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411004',
        country: 'India',
        timezone: 'Asia/Kolkata',
        websiteUrl: 'https://sunrise.in',
        supportPhoneE164: '+919820011223',
        businessHours: VALID_HOURS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createBiz1.set(doc(verifiedDb, 'businesses', 'biz_sunrise_pune', 'members', uid), {
        uid,
        businessId: 'biz_sunrise_pune',
        email: 'founder@sunrise.in',
        fullName: 'Sunrise Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: uid,
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createBiz1.set(doc(verifiedDb, 'users', uid, 'memberships', 'biz_sunrise_pune'), {
        businessId: 'biz_sunrise_pune',
        businessName: 'Sunrise Dental Pune',
        uid,
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createBiz1.update(doc(verifiedDb, 'users', uid), {
        defaultBusinessId: 'biz_sunrise_pune',
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(createBiz1.commit());

      // Create second business workspace with an editable non-IST timezone
      const createBiz2 = writeBatch(verifiedDb);
      createBiz2.set(doc(verifiedDb, 'businesses', 'biz_sunrise_dubai'), {
        id: 'biz_sunrise_dubai',
        ownerUid: uid,
        accountStatus: 'active',
        name: 'Sunrise Aesthetics Dubai',
        industry: 'Healthcare & Clinics',
        city: 'Dubai',
        state: 'Dubai',
        country: 'UAE',
        timezone: 'Asia/Dubai',
        supportPhoneE164: '+971501234567',
        businessHours: VALID_HOURS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createBiz2.set(doc(verifiedDb, 'businesses', 'biz_sunrise_dubai', 'members', uid), {
        uid,
        businessId: 'biz_sunrise_dubai',
        email: 'founder@sunrise.in',
        fullName: 'Sunrise Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: uid,
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createBiz2.set(doc(verifiedDb, 'users', uid, 'memberships', 'biz_sunrise_dubai'), {
        businessId: 'biz_sunrise_dubai',
        businessName: 'Sunrise Aesthetics Dubai',
        uid,
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(createBiz2.commit());

      // Verified user discovers both authorized workspaces and reads both profiles
      const membershipsSnap = await assertSucceeds(
        getDocs(collection(verifiedDb, 'users', uid, 'memberships'))
      );
      if (membershipsSnap.size !== 2) {
        throw new Error(`Expected 2 memberships, got ${membershipsSnap.size}`);
      }
      await assertSucceeds(getDoc(doc(verifiedDb, 'businesses', 'biz_sunrise_pune')));
      await assertSucceeds(getDoc(doc(verifiedDb, 'businesses', 'biz_sunrise_dubai')));

      // Cross-tenant & suspended workspace remain blocked
      await assertFails(getDoc(doc(verifiedDb, 'businesses', BIZ_A)));
      await assertFails(getDoc(doc(verifiedDb, 'businesses', BIZ_B)));
      await assertFails(getDoc(doc(verifiedDb, 'businesses', BIZ_SUSPENDED)));

      // Full 7-day businessHours 4-document batch matching OnboardingWizardPage
      const sevenDayHours = [
        { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '19:00' },
        { dayOfWeek: 2, isOpen: true, openTime: '09:00', closeTime: '19:00' },
        { dayOfWeek: 3, isOpen: true, openTime: '09:00', closeTime: '19:00' },
        { dayOfWeek: 4, isOpen: true, openTime: '09:00', closeTime: '19:00' },
        { dayOfWeek: 5, isOpen: true, openTime: '09:00', closeTime: '19:00' },
        { dayOfWeek: 6, isOpen: true, openTime: '09:00', closeTime: '19:00' },
        { dayOfWeek: 0, isOpen: false, openTime: '00:00', closeTime: '00:00' },
      ];
      const fullWizardBatch = writeBatch(verifiedDb);
      fullWizardBatch.set(doc(verifiedDb, 'businesses', 'biz_wizard_7day'), {
        id: 'biz_wizard_7day',
        ownerUid: uid,
        accountStatus: 'active',
        name: 'Wizard 7 Day Clinic',
        industry: 'Healthcare & Clinics',
        businessEmail: 'wizard@sunrise.in',
        address: '101 Residency Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560025',
        country: 'India',
        timezone: 'Asia/Kolkata',
        websiteUrl: 'https://sunrise.in',
        supportPhoneE164: '+918040001234',
        businessHours: sevenDayHours,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      fullWizardBatch.set(doc(verifiedDb, 'businesses', 'biz_wizard_7day', 'members', uid), {
        uid,
        businessId: 'biz_wizard_7day',
        email: 'founder@sunrise.in',
        fullName: 'Sunrise Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: uid,
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      fullWizardBatch.set(doc(verifiedDb, 'users', uid, 'memberships', 'biz_wizard_7day'), {
        businessId: 'biz_wizard_7day',
        businessName: 'Wizard 7 Day Clinic',
        uid,
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      fullWizardBatch.update(doc(verifiedDb, 'users', uid), {
        defaultBusinessId: 'biz_wizard_7day',
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(fullWizardBatch.commit());
    });
  });

  describe('9. Final Security Patch Regression Suite', () => {
    it('restricts admin/owner direct member creation to invited status, blocks admin invite activation bypass, and prevents role escalation or owner replacement', async () => {
      const adminDb = testEnv.authenticatedContext(UID_ADMIN).firestore();
      const targetUid = 'uid_new_direct_invite';

      // Cannot directly create an active membership (must be invited first)
      const directActiveBatch = writeBatch(adminDb);
      directActiveBatch.set(doc(adminDb, 'businesses', BIZ_A, 'members', targetUid), {
        uid: targetUid,
        businessId: BIZ_A,
        email: 'direct@aaravdental.in',
        fullName: 'Direct Staff',
        role: 'agent',
        status: 'active',
        invitedByUid: UID_ADMIN,
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      directActiveBatch.set(doc(adminDb, 'users', targetUid, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: 'Aarav Dental Studio',
        uid: targetUid,
        role: 'agent',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(directActiveBatch.commit());

      // Non-owner admin cannot create an admin membership or escalate self to admin/owner
      const createAdminByAdminBatch = writeBatch(adminDb);
      createAdminByAdminBatch.set(doc(adminDb, 'businesses', BIZ_A, 'members', targetUid), {
        uid: targetUid,
        businessId: BIZ_A,
        email: 'newadmin@aaravdental.in',
        fullName: 'Rogue Admin',
        role: 'admin',
        status: 'invited',
        invitedByUid: UID_ADMIN,
        invitedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createAdminByAdminBatch.set(doc(adminDb, 'users', targetUid, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: 'Aarav Dental Studio',
        uid: targetUid,
        role: 'admin',
        status: 'invited',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(createAdminByAdminBatch.commit());

      // Cannot overwrite or replace business owner
      const replaceOwnerBatch = writeBatch(adminDb);
      replaceOwnerBatch.update(doc(adminDb, 'businesses', BIZ_A, 'members', UID_OWNER), {
        role: 'agent',
        updatedAt: serverTimestamp(),
      });
      replaceOwnerBatch.update(doc(adminDb, 'users', UID_OWNER, 'memberships', BIZ_A), {
        role: 'agent',
        updatedAt: serverTimestamp(),
      });
      await assertFails(replaceOwnerBatch.commit());

      // Admin creating a manager in 'invited' state succeeds
      const validInviteBatch = writeBatch(adminDb);
      validInviteBatch.set(doc(adminDb, 'businesses', BIZ_A, 'members', targetUid), {
        uid: targetUid,
        businessId: BIZ_A,
        email: 'direct@aaravdental.in',
        fullName: 'Direct Staff',
        role: 'manager',
        status: 'invited',
        invitedByUid: UID_ADMIN,
        invitedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      validInviteBatch.set(doc(adminDb, 'users', targetUid, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: 'Aarav Dental Studio',
        uid: targetUid,
        role: 'manager',
        status: 'invited',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(validInviteBatch.commit());

      // Admin CANNOT activate an 'invited' member directly (activation must go through verified user acceptance)
      const adminActivateBatch = writeBatch(adminDb);
      adminActivateBatch.update(doc(adminDb, 'businesses', BIZ_A, 'members', targetUid), {
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      adminActivateBatch.update(doc(adminDb, 'users', targetUid, 'memberships', BIZ_A), {
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      await assertFails(adminActivateBatch.commit());
    });

    it('blocks enabling automations referencing inactive or disconnected phones while allowing disabled draft automations', async () => {
      const managerDb = testEnv.authenticatedContext(UID_MANAGER).firestore();

      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        const ts = Timestamp.now();
        await setDoc(doc(db, 'businesses', BIZ_A, 'phoneNumbers', 'ph_inactive'), {
          id: 'ph_inactive',
          businessId: BIZ_A,
          label: 'Paused Line',
          virtualNumberE164: '+912067214901',
          provider: 'exotel',
          connectionState: 'webhook_configured',
          assignedDesk: 'Backup',
          isActive: false,
          callsLast30Days: 0,
          createdAt: ts,
          updatedAt: ts,
        });
        await setDoc(doc(db, 'businesses', BIZ_A, 'phoneNumbers', 'ph_disconnected'), {
          id: 'ph_disconnected',
          businessId: BIZ_A,
          label: 'Unconfigured Line',
          virtualNumberE164: '+912067214902',
          provider: 'exotel',
          connectionState: 'not_connected',
          assignedDesk: 'Overflow',
          isActive: true,
          callsLast30Days: 0,
          createdAt: ts,
          updatedAt: ts,
        });
      });

      // Enabled automation referencing inactive phone fails
      await assertFails(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_inactive_ph'), {
          id: 'rule_inactive_ph',
          businessId: BIZ_A,
          name: 'Inactive Phone Rule',
          isEnabled: true,
          triggerOutcomes: ['missed'],
          phoneConfigIds: ['ph_inactive'],
          templateId: 'tpl_approved',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Enabled automation referencing disconnected phone fails
      await assertFails(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_disconnected_ph'), {
          id: 'rule_disconnected_ph',
          businessId: BIZ_A,
          name: 'Disconnected Phone Rule',
          isEnabled: true,
          triggerOutcomes: ['missed'],
          phoneConfigIds: ['ph_main', 'ph_disconnected'],
          templateId: 'tpl_approved',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Disabled draft automation referencing inactive/disconnected phones succeeds
      await assertSucceeds(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_disabled_draft'), {
          id: 'rule_disabled_draft',
          businessId: BIZ_A,
          name: 'Draft Rule For Pending Line',
          isEnabled: false,
          triggerOutcomes: ['missed'],
          phoneConfigIds: ['ph_inactive', 'ph_disconnected'],
          templateId: 'tpl_approved',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Enabling that draft while phone is still disconnected fails
      await assertFails(
        updateDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_disabled_draft'), {
          isEnabled: true,
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('rejects duplicate dayOfWeek and invalid businessHours entries on create and update', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      const founderDb = testEnv
        .authenticatedContext('uid_hours_founder', {
          email: 'hours@clinic.in',
          email_verified: true,
        })
        .firestore();

      // Duplicate dayOfWeek on onboarding create fails
      const dupHoursBatch = writeBatch(founderDb);
      dupHoursBatch.set(doc(founderDb, 'businesses', 'biz_dup_hours'), {
        id: 'biz_dup_hours',
        ownerUid: 'uid_hours_founder',
        accountStatus: 'active',
        name: 'Duplicate Hours Clinic',
        industry: 'Healthcare',
        city: 'Pune',
        state: 'Maharashtra',
        timezone: 'Asia/Kolkata',
        supportPhoneE164: '+912067111111',
        businessHours: [
          { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '18:00' },
          { dayOfWeek: 1, isOpen: true, openTime: '10:00', closeTime: '19:00' },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      dupHoursBatch.set(doc(founderDb, 'businesses', 'biz_dup_hours', 'members', 'uid_hours_founder'), {
        uid: 'uid_hours_founder',
        businessId: 'biz_dup_hours',
        email: 'hours@clinic.in',
        fullName: 'Hours Founder',
        role: 'owner',
        status: 'active',
        invitedByUid: 'uid_hours_founder',
        invitedAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      dupHoursBatch.set(doc(founderDb, 'users', 'uid_hours_founder', 'memberships', 'biz_dup_hours'), {
        businessId: 'biz_dup_hours',
        businessName: 'Duplicate Hours Clinic',
        uid: 'uid_hours_founder',
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(dupHoursBatch.commit());

      // Duplicate dayOfWeek on business update fails
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A), {
          businessHours: [
            { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '18:00' },
            { dayOfWeek: 2, isOpen: true, openTime: '09:00', closeTime: '18:00' },
            { dayOfWeek: 2, isOpen: false, openTime: '00:00', closeTime: '00:00' },
          ],
          updatedAt: serverTimestamp(),
        })
      );

      // Invalid businessHours time format on update fails
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A), {
          businessHours: [{ dayOfWeek: 1, isOpen: true, openTime: '09:65', closeTime: '18:00' }],
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('enforces active canonical membership and active business when defaultBusinessId changes while preserving updates without a default business', async () => {
      const noDefaultUid = 'uid_no_default_yet';
      const noDefaultDb = testEnv.authenticatedContext(noDefaultUid).firestore();

      // Creating and updating user profile without defaultBusinessId continues to work
      await assertSucceeds(
        setDoc(doc(noDefaultDb, 'users', noDefaultUid), {
          uid: noDefaultUid,
          email: 'nodefault@clinic.in',
          displayName: 'Pre Onboarding User',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(noDefaultDb, 'users', noDefaultUid), {
          displayName: 'Updated Display Name',
          updatedAt: serverTimestamp(),
        })
      );

      // Setting defaultBusinessId to unauthorized tenant fails
      await assertFails(
        updateDoc(doc(noDefaultDb, 'users', noDefaultUid), {
          defaultBusinessId: BIZ_A,
          updatedAt: serverTimestamp(),
        })
      );

      // Invited (non-active) member cannot set defaultBusinessId
      const invitedDb = testEnv.authenticatedContext(UID_INVITED_UID).firestore();
      await assertFails(
        setDoc(doc(invitedDb, 'users', UID_INVITED_UID), {
          uid: UID_INVITED_UID,
          email: 'newagent@aaravdental.in',
          displayName: 'Invited User',
          defaultBusinessId: BIZ_A,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Suspended member cannot set defaultBusinessId
      const suspendedMemberDb = testEnv.authenticatedContext(UID_SUSPENDED_MEMBER).firestore();
      await assertFails(
        setDoc(doc(suspendedMemberDb, 'users', UID_SUSPENDED_MEMBER), {
          uid: UID_SUSPENDED_MEMBER,
          email: 'suspended@aaravdental.in',
          displayName: 'Suspended Staff',
          defaultBusinessId: BIZ_A,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Owner cannot set defaultBusinessId to a suspended business
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      await assertSucceeds(
        setDoc(doc(ownerDb, 'users', UID_OWNER), {
          uid: UID_OWNER,
          email: 'owner@aaravdental.in',
          displayName: 'Dr. Aarav Kulkarni',
          defaultBusinessId: BIZ_A,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'users', UID_OWNER), {
          defaultBusinessId: BIZ_SUSPENDED,
          updatedAt: serverTimestamp(),
        })
      );

      // Updating displayName without changing existing defaultBusinessId succeeds
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'users', UID_OWNER), {
          displayName: 'Dr. Aarav K.',
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('blocks forging optInSource/optInVerifiedAt when whatsappOptIn is false and restricts email-based invite reads to pending invites', async () => {
      const agentDb = testEnv.authenticatedContext(UID_AGENT).firestore();

      // Cannot include optInSource / optInVerifiedAt / optInRecordId when whatsappOptIn is false
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_false_forged_meta'), {
          id: 'cnt_false_forged_meta',
          businessId: BIZ_A,
          fullName: 'Metadata Forger',
          phoneE164: '+919800001122',
          city: 'Pune',
          segment: 'Walk-in',
          whatsappOptIn: false,
          optInSource: 'web_form_otp',
          optInVerifiedAt: serverTimestamp(),
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Cannot update optInVerifiedAt / optInSource on existing contact
      await assertFails(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          optInSource: 'ivr_dtmf_consent',
          updatedAt: serverTimestamp(),
        })
      );

      // Email-based invitee can read pending invite, but NOT revoked or accepted invites
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        const ts = Timestamp.now();
        await setDoc(doc(db, 'businesses', BIZ_A, 'invitations', 'inv_priya_revoked'), {
          id: 'inv_priya_revoked',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'priya@aaravdental.in',
          fullName: 'Priya Deshpande',
          role: 'manager',
          status: 'revoked',
          invitedByUid: UID_ADMIN,
          createdAt: ts,
          updatedAt: ts,
        });
        await setDoc(doc(db, 'businesses', BIZ_A, 'invitations', 'inv_priya_accepted'), {
          id: 'inv_priya_accepted',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'priya@aaravdental.in',
          fullName: 'Priya Deshpande',
          role: 'manager',
          status: 'accepted',
          invitedByUid: UID_ADMIN,
          acceptedByUid: UID_INVITED_EMAIL,
          createdAt: ts,
          acceptedAt: ts,
          updatedAt: ts,
        });
      });

      const verifiedPriyaDb = testEnv
        .authenticatedContext(UID_INVITED_EMAIL, {
          email: 'priya@aaravdental.in',
          email_verified: true,
        })
        .firestore();
      await assertSucceeds(getDoc(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya')));
      await assertFails(getDoc(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya_revoked')));
      await assertFails(getDoc(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya_accepted')));
    });
  });

  describe('10. Stage 3.7A Expression-Budget Optimization Regression Suite', () => {
    const SEVEN_DAY_HOURS = [
      { dayOfWeek: 0, isOpen: false, openTime: '00:00', closeTime: '00:00' },
      { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '19:30' },
      { dayOfWeek: 2, isOpen: true, openTime: '09:00', closeTime: '19:30' },
      { dayOfWeek: 3, isOpen: true, openTime: '09:00', closeTime: '19:30' },
      { dayOfWeek: 4, isOpen: true, openTime: '09:00', closeTime: '19:30' },
      { dayOfWeek: 5, isOpen: true, openTime: '09:00', closeTime: '19:30' },
      { dayOfWeek: 6, isOpen: true, openTime: '10:00', closeTime: '16:00' },
    ];

    it('Test A: allows authorized owner and admin to update simple and full profile fields on an active 7-day business', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await updateDoc(doc(ctx.firestore(), 'businesses', BIZ_A), {
          businessHours: SEVEN_DAY_HOURS,
        });
      });

      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      const adminDb = testEnv.authenticatedContext(UID_ADMIN).firestore();

      // Single-field update (city) by owner on a 7-day active business
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A), {
          city: 'Bengaluru',
          updatedAt: serverTimestamp(),
        })
      );

      // Full profile + 7-day businessHours update by admin on the active business
      await assertSucceeds(
        updateDoc(doc(adminDb, 'businesses', BIZ_A), {
          name: 'Aarav Dental Studio Indiranagar',
          legalName: 'Aarav Dental Care Pvt Ltd',
          gstin: '27AABCU9603R1ZM',
          industry: 'Healthcare & Dental',
          businessEmail: 'care@aaravdental.in',
          address: '100 Feet Road, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560038',
          country: 'India',
          timezone: 'Asia/Kolkata',
          websiteUrl: 'https://aaravdental.in',
          supportPhoneE164: '+918041234567',
          businessHours: SEVEN_DAY_HOURS,
          updatedAt: serverTimestamp(),
        })
      );

      // Subsequent single-field update by admin after full profile update
      await assertSucceeds(
        updateDoc(doc(adminDb, 'businesses', BIZ_A), {
          city: 'Mumbai',
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('Test B: allows creating disabled and enabling an automation referencing 5 active webhook_configured phones and an approved template', async () => {
      const fivePhoneIds = ['ph_01', 'ph_02', 'ph_03', 'ph_04', 'ph_05'];

      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        const ts = Timestamp.now();
        for (let i = 0; i < fivePhoneIds.length; i++) {
          const phoneId = fivePhoneIds[i];
          await setDoc(doc(db, 'businesses', BIZ_A, 'phoneNumbers', phoneId), {
            id: phoneId,
            businessId: BIZ_A,
            label: `Clinic Desk ${i + 1}`,
            virtualNumberE164: `+91206721491${i}`,
            provider: 'exotel',
            providerNumberId: `exo_5p_${i}`,
            webhookEndpointId: `wh_5p_${i}`,
            webhookConfigVerified: true,
            connectionState: 'webhook_configured',
            assignedDesk: `Desk ${i + 1}`,
            isActive: true,
            callsLast30Days: 10,
            createdAt: ts,
            updatedAt: ts,
          });
        }
      });

      const managerDb = testEnv.authenticatedContext(UID_MANAGER).firestore();
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();

      // Create disabled automation referencing all 5 active webhook_configured phones
      await assertSucceeds(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_five_phones'), {
          id: 'rule_five_phones',
          businessId: BIZ_A,
          name: 'Five Line Missed Call Rule',
          isEnabled: false,
          triggerOutcomes: ['missed', 'after_hours'],
          phoneConfigIds: fivePhoneIds,
          templateId: 'tpl_approved',
          delaySeconds: 10,
          cooldownMinutes: 120,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Enable the 5-phone automation via updateDoc
      await assertSucceeds(
        updateDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_five_phones'), {
          isEnabled: true,
          updatedAt: serverTimestamp(),
        })
      );

      // Direct enabled create with 5 ready phones + approved template also succeeds
      await assertSucceeds(
        setDoc(doc(ownerDb, 'businesses', BIZ_A, 'automations', 'rule_five_phones_direct'), {
          id: 'rule_five_phones_direct',
          businessId: BIZ_A,
          name: 'Five Line Direct Enabled Rule',
          isEnabled: true,
          triggerOutcomes: ['missed', 'busy', 'voicemail'],
          phoneConfigIds: fivePhoneIds,
          templateId: 'tpl_approved',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: true,
          createdByUid: UID_OWNER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('preserves RBAC, tenant isolation, suspension blocking, and field/reference integrity under 7-day and 5-phone rules', async () => {
      const fivePhoneIdsWithOneBad = ['ph_01', 'ph_02', 'ph_03', 'ph_04', 'ph_not_ready'];

      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        const ts = Timestamp.now();
        await updateDoc(doc(db, 'businesses', BIZ_A), {
          businessHours: SEVEN_DAY_HOURS,
        });
        for (let i = 0; i < 4; i++) {
          const phoneId = `ph_0${i + 1}`;
          await setDoc(doc(db, 'businesses', BIZ_A, 'phoneNumbers', phoneId), {
            id: phoneId,
            businessId: BIZ_A,
            label: `Active Line ${i + 1}`,
            virtualNumberE164: `+91206721492${i}`,
            provider: 'exotel',
            connectionState: 'webhook_configured',
            isActive: true,
            callsLast30Days: 0,
            createdAt: ts,
            updatedAt: ts,
          });
        }
        await setDoc(doc(db, 'businesses', BIZ_A, 'phoneNumbers', 'ph_not_ready'), {
          id: 'ph_not_ready',
          businessId: BIZ_A,
          label: 'Pending Webhook Line',
          virtualNumberE164: '+912067214929',
          provider: 'exotel',
          connectionState: 'not_connected',
          isActive: true,
          callsLast30Days: 0,
          createdAt: ts,
          updatedAt: ts,
        });
        await setDoc(doc(db, 'businesses', BIZ_A, 'automations', 'rule_draft_one_bad'), {
          id: 'rule_draft_one_bad',
          businessId: BIZ_A,
          name: 'Draft With 1 Unready Phone',
          isEnabled: false,
          triggerOutcomes: ['missed'],
          phoneConfigIds: fivePhoneIdsWithOneBad,
          templateId: 'tpl_approved',
          delaySeconds: 5,
          cooldownMinutes: 60,
          onlyOutsideBusinessHours: false,
          createdByUid: UID_MANAGER,
          createdAt: ts,
          updatedAt: ts,
        });
      });

      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      const managerDb = testEnv.authenticatedContext(UID_MANAGER).firestore();
      const outsiderDb = testEnv.authenticatedContext(UID_OUTSIDER).firestore();

      // Rejects duplicate dayOfWeek in 7-day businessHours update
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A), {
          businessHours: [
            ...SEVEN_DAY_HOURS.slice(0, 6),
            { dayOfWeek: 1, isOpen: true, openTime: '10:00', closeTime: '16:00' },
          ],
          updatedAt: serverTimestamp(),
        })
      );

      // Rejects invalid time format in 7-day businessHours update
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A), {
          businessHours: [
            ...SEVEN_DAY_HOURS.slice(0, 6),
            { dayOfWeek: 6, isOpen: true, openTime: '25:00', closeTime: '16:00' },
          ],
          updatedAt: serverTimestamp(),
        })
      );

      // Rejects immutable accountStatus modification
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A), {
          accountStatus: 'suspended',
          city: 'Nagpur',
          updatedAt: serverTimestamp(),
        })
      );

      // Rejects non-admin/non-owner and cross-tenant business profile updates
      await assertFails(
        updateDoc(doc(managerDb, 'businesses', BIZ_A), {
          city: 'Nagpur',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(outsiderDb, 'businesses', BIZ_A), {
          city: 'Nagpur',
          updatedAt: serverTimestamp(),
        })
      );

      // Rejects suspended business updates even by its owner
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_SUSPENDED), {
          city: 'Pune',
          updatedAt: serverTimestamp(),
        })
      );

      // Rejects enabling 5-phone automation when 1 of 5 phones is not webhook_configured
      await assertFails(
        updateDoc(doc(managerDb, 'businesses', BIZ_A, 'automations', 'rule_draft_one_bad'), {
          isEnabled: true,
          updatedAt: serverTimestamp(),
        })
      );
    });
  });

  describe('11. Stage 4.1 Real Team Management & Invitation Acceptance Suite', () => {
    it('allows owner and admin to view team & invitations, blocks manager/agent PII listing and management, and enforces cross-tenant denial', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      const adminDb = testEnv.authenticatedContext(UID_ADMIN).firestore();
      const managerDb = testEnv.authenticatedContext(UID_MANAGER).firestore();
      const agentDb = testEnv.authenticatedContext(UID_AGENT).firestore();
      const outsiderDb = testEnv.authenticatedContext(UID_OUTSIDER).firestore();

      // Owner and Admin can view team members and invitations
      await assertSucceeds(getDocs(collection(ownerDb, 'businesses', BIZ_A, 'members')));
      await assertSucceeds(getDocs(collection(ownerDb, 'businesses', BIZ_A, 'invitations')));
      await assertSucceeds(getDocs(collection(adminDb, 'businesses', BIZ_A, 'members')));
      await assertSucceeds(getDocs(collection(adminDb, 'businesses', BIZ_A, 'invitations')));

      // Manager and Agent can read their own member record, NOT list teammate PII or invitations
      await assertSucceeds(getDoc(doc(managerDb, 'businesses', BIZ_A, 'members', UID_MANAGER)));
      await assertSucceeds(getDoc(doc(agentDb, 'businesses', BIZ_A, 'members', UID_AGENT)));
      await assertFails(getDocs(collection(managerDb, 'businesses', BIZ_A, 'members')));
      await assertFails(getDocs(collection(managerDb, 'businesses', BIZ_A, 'invitations')));
      await assertFails(getDocs(collection(agentDb, 'businesses', BIZ_A, 'members')));
      await assertFails(getDocs(collection(agentDb, 'businesses', BIZ_A, 'invitations')));

      // Manager and Agent cannot invite or modify team members
      await assertFails(
        setDoc(doc(managerDb, 'businesses', BIZ_A, 'invitations', 'inv_mgr_denied'), {
          id: 'inv_mgr_denied',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'unauthorized@aaravdental.in',
          fullName: 'Denied Invite',
          role: 'agent',
          status: 'pending',
          invitedByUid: UID_MANAGER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(agentDb, 'businesses', BIZ_A, 'invitations', 'inv_agent_denied'), {
          id: 'inv_agent_denied',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'unauthorized2@aaravdental.in',
          fullName: 'Denied Agent Invite',
          role: 'agent',
          status: 'pending',
          invitedByUid: UID_AGENT,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Cross-tenant access to members and invitations is denied
      await assertFails(getDocs(collection(outsiderDb, 'businesses', BIZ_A, 'members')));
      await assertFails(getDoc(doc(outsiderDb, 'businesses', BIZ_A, 'members', UID_OWNER)));
      await assertFails(getDocs(collection(outsiderDb, 'businesses', BIZ_A, 'invitations')));
    });

    it('enforces invitation role restrictions, blocks duplicate invite overwrites, and limits admin invites to owner', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      const adminDb = testEnv.authenticatedContext(UID_ADMIN).firestore();

      // Owner can invite an Administrator
      await assertSucceeds(
        setDoc(doc(ownerDb, 'businesses', BIZ_A, 'invitations', 'inv_new_admin'), {
          id: 'inv_new_admin',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'coowner@aaravdental.in',
          fullName: 'Dr. Meera',
          role: 'admin',
          status: 'pending',
          invitedByUid: UID_OWNER,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Admin can invite a Manager or Agent, but CANNOT invite an Administrator
      await assertSucceeds(
        setDoc(doc(adminDb, 'businesses', BIZ_A, 'invitations', 'inv_new_mgr'), {
          id: 'inv_new_mgr',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'ops@aaravdental.in',
          fullName: 'Ananya Rao',
          role: 'manager',
          status: 'pending',
          invitedByUid: UID_ADMIN,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'businesses', BIZ_A, 'invitations', 'inv_admin_escalate'), {
          id: 'inv_admin_escalate',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'escalate@aaravdental.in',
          fullName: 'Escalated Admin',
          role: 'admin',
          status: 'pending',
          invitedByUid: UID_ADMIN,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Duplicate / overwrite of an existing pending invitation doc is rejected
      await assertFails(
        setDoc(doc(adminDb, 'businesses', BIZ_A, 'invitations', 'inv_priya'), {
          id: 'inv_priya',
          businessId: BIZ_A,
          businessName: 'Aarav Dental Studio',
          email: 'priya@aaravdental.in',
          fullName: 'Priya Deshpande',
          role: 'manager',
          status: 'pending',
          invitedByUid: UID_ADMIN,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    });

    it('blocks unverified or email-mismatched acceptance and role escalation, while allowing verified acceptance with atomic sync', async () => {
      // Unverified Priya cannot read or accept inv_priya
      const unverifiedPriyaDb = testEnv
        .authenticatedContext(UID_INVITED_EMAIL, {
          email: 'priya@aaravdental.in',
          email_verified: false,
        })
        .firestore();
      await assertFails(getDoc(doc(unverifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya')));

      const unverifiedBatch = writeBatch(unverifiedPriyaDb);
      unverifiedBatch.update(doc(unverifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya'), {
        status: 'accepted',
        acceptedByUid: UID_INVITED_EMAIL,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      unverifiedBatch.set(doc(unverifiedPriyaDb, 'businesses', BIZ_A, 'members', UID_INVITED_EMAIL), {
        uid: UID_INVITED_EMAIL,
        businessId: BIZ_A,
        email: 'priya@aaravdental.in',
        fullName: 'Priya Deshpande',
        role: 'manager',
        status: 'active',
        invitedByUid: UID_ADMIN,
        inviteId: 'inv_priya',
        invitedAt: Timestamp.now(),
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      unverifiedBatch.set(doc(unverifiedPriyaDb, 'users', UID_INVITED_EMAIL, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: 'Aarav Dental Studio',
        uid: UID_INVITED_EMAIL,
        role: 'manager',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(unverifiedBatch.commit());

      // Verified wrong email cannot read or accept inv_priya
      const wrongEmailDb = testEnv
        .authenticatedContext('uid_wrong_email', {
          email: 'wrong@aaravdental.in',
          email_verified: true,
        })
        .firestore();
      await assertFails(getDoc(doc(wrongEmailDb, 'businesses', BIZ_A, 'invitations', 'inv_priya')));

      // Verified Priya cannot escalate role from 'manager' to 'admin' during acceptance
      const verifiedPriyaDb = testEnv
        .authenticatedContext(UID_INVITED_EMAIL, {
          email: 'priya@aaravdental.in',
          email_verified: true,
        })
        .firestore();
      const inviteSnap = await assertSucceeds(
        getDoc(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya'))
      );
      const inviteData = inviteSnap.data()!;

      const escalateBatch = writeBatch(verifiedPriyaDb);
      escalateBatch.update(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya'), {
        status: 'accepted',
        acceptedByUid: UID_INVITED_EMAIL,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      escalateBatch.set(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'members', UID_INVITED_EMAIL), {
        uid: UID_INVITED_EMAIL,
        businessId: BIZ_A,
        email: 'priya@aaravdental.in',
        fullName: 'Priya Deshpande',
        role: 'admin',
        status: 'active',
        invitedByUid: inviteData.invitedByUid,
        inviteId: 'inv_priya',
        invitedAt: inviteData.createdAt,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      escalateBatch.set(doc(verifiedPriyaDb, 'users', UID_INVITED_EMAIL, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: inviteData.businessName,
        uid: UID_INVITED_EMAIL,
        role: 'admin',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertFails(escalateBatch.commit());

      // Verified Priya accepting with exact invite role and atomic sync succeeds
      const validBatch = writeBatch(verifiedPriyaDb);
      validBatch.update(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'invitations', 'inv_priya'), {
        status: 'accepted',
        acceptedByUid: UID_INVITED_EMAIL,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      validBatch.set(doc(verifiedPriyaDb, 'businesses', BIZ_A, 'members', UID_INVITED_EMAIL), {
        uid: UID_INVITED_EMAIL,
        businessId: BIZ_A,
        email: 'priya@aaravdental.in',
        fullName: 'Priya Deshpande',
        role: 'manager',
        status: 'active',
        invitedByUid: inviteData.invitedByUid,
        inviteId: 'inv_priya',
        invitedAt: inviteData.createdAt,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      validBatch.set(doc(verifiedPriyaDb, 'users', UID_INVITED_EMAIL, 'memberships', BIZ_A), {
        businessId: BIZ_A,
        businessName: inviteData.businessName,
        uid: UID_INVITED_EMAIL,
        role: 'manager',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(validBatch.commit());
    });

    it('protects business owner from removal/demotion and enforces atomic synchronization on role updates', async () => {
      const ownerDb = testEnv.authenticatedContext(UID_OWNER).firestore();
      const adminDb = testEnv.authenticatedContext(UID_ADMIN).firestore();

      // Admin cannot demote, suspend, or remove the business owner
      await assertFails(
        updateDoc(doc(adminDb, 'businesses', BIZ_A, 'members', UID_OWNER), {
          role: 'agent',
          updatedAt: serverTimestamp(),
        })
      );
      const removeOwnerBatch = writeBatch(adminDb);
      removeOwnerBatch.delete(doc(adminDb, 'businesses', BIZ_A, 'members', UID_OWNER));
      removeOwnerBatch.delete(doc(adminDb, 'users', UID_OWNER, 'memberships', BIZ_A));
      await assertFails(removeOwnerBatch.commit());

      // Admin cannot promote self or another member to admin
      await assertFails(
        updateDoc(doc(adminDb, 'businesses', BIZ_A, 'members', UID_AGENT), {
          role: 'admin',
          updatedAt: serverTimestamp(),
        })
      );

      // Non-atomic role update (missing user membership index sync) is rejected even for owner
      await assertFails(
        updateDoc(doc(ownerDb, 'businesses', BIZ_A, 'members', UID_AGENT), {
          role: 'manager',
          updatedAt: serverTimestamp(),
        })
      );

      // Atomic role update by owner succeeds and keeps both documents synchronized
      const syncRoleBatch = writeBatch(ownerDb);
      syncRoleBatch.update(doc(ownerDb, 'businesses', BIZ_A, 'members', UID_AGENT), {
        role: 'manager',
        updatedAt: serverTimestamp(),
      });
      syncRoleBatch.update(doc(ownerDb, 'users', UID_AGENT, 'memberships', BIZ_A), {
        role: 'manager',
        updatedAt: serverTimestamp(),
      });
      await assertSucceeds(syncRoleBatch.commit());
    });
  });
});
