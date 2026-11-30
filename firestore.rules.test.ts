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
    8080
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

      // Allowed: link valid backend-verified optInRecord matching contact phoneE164, and later opt out
      await assertSucceeds(
        updateDoc(doc(agentDb, 'businesses', BIZ_A, 'contacts', 'cnt_rajesh'), {
          whatsappOptIn: true,
          optInRecordId: 'optin_valid_rajesh',
          optInSource: 'whatsapp_inbound_keyword',
          optInVerifiedAt: serverTimestamp(),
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
    it('enforces atomic batch creation of business + owner member + user membership index and validates businessHours', async () => {
      const userDb = testEnv.authenticatedContext('uid_new_founder').firestore();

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
      // 1) UID-targeted invited user accepts without role escalation
      const invitedUidDb = testEnv.authenticatedContext(UID_INVITED_UID).firestore();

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

      // Valid atomic acceptance succeeds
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
});
