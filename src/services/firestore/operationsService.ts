import {
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { CallOutcomeStatus } from '../../types/automation';
import type {
  AnalyticsPeriodDocument,
  AutomationRuleDocument,
  CallRecordDocument,
  ContactDocument,
  InvoiceDocument,
  PhoneNumberDocument,
  SubscriptionDocument,
  WhatsAppOptInRecordDocument,
  WhatsAppTemplateDocument,
} from '../../types/firestore';
import { handleFirestoreError, OperationType } from '../firebase';
import {
  assertValidFirestoreId,
  businessAnalyticsColRef,
  businessAutomationsColRef,
  businessCallsColRef,
  businessContactsColRef,
  businessInvoicesColRef,
  businessOptInRecordsColRef,
  businessPhoneNumbersColRef,
  businessSubscriptionsColRef,
  businessTemplatesColRef,
} from './paths';

// --- Phone Numbers ---

export async function listPhoneNumbers(
  businessId: string
): Promise<PhoneNumberDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/phoneNumbers`;
  try {
    const snap = await getDocs(businessPhoneNumbersColRef(safeBizId));
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export type SavePhoneNumberDraftInput = Pick<
  PhoneNumberDocument,
  'id' | 'label' | 'virtualNumberE164' | 'provider' | 'isActive' | 'assignedDesk'
>;

/**
 * Creates a draft virtual number (`connectionState: 'not_connected'`, `callsLast30Days: 0`)
 * or updates safe display settings (`label`, `assignedDesk`, `isActive`) without modifying
 * backend-managed provisioning, webhook, or connection fields.
 */
export async function savePhoneNumber(
  businessId: string,
  phone: SavePhoneNumberDraftInput,
  isNew: boolean
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safePhoneId = assertValidFirestoreId(phone.id, 'phoneId');
  const path = `businesses/${safeBizId}/phoneNumbers/${safePhoneId}`;

  try {
    const ref = doc(businessPhoneNumbersColRef(safeBizId), safePhoneId);
    const now = serverTimestamp();
    if (isNew) {
      await setDoc(ref, {
        id: safePhoneId,
        businessId: safeBizId,
        label: phone.label.trim(),
        virtualNumberE164: phone.virtualNumberE164.trim(),
        provider: phone.provider,
        isActive: phone.isActive,
        connectionState: 'not_connected',
        callsLast30Days: 0,
        assignedDesk: phone.assignedDesk.trim(),
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await updateDoc(ref, {
        label: phone.label.trim(),
        assignedDesk: phone.assignedDesk.trim(),
        isActive: phone.isActive,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- WhatsApp Templates ---

export async function listWhatsAppTemplates(
  businessId: string
): Promise<WhatsAppTemplateDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/templates`;
  try {
    const snap = await getDocs(businessTemplatesColRef(safeBizId));
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWhatsAppTemplate(
  businessId: string,
  template: Omit<
    WhatsAppTemplateDocument,
    'businessId' | 'approvalStatus' | 'createdAt' | 'updatedAt'
  >,
  isNew: boolean
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeTemplateId = assertValidFirestoreId(template.id, 'templateId');
  const path = `businesses/${safeBizId}/templates/${safeTemplateId}`;

  try {
    const ref = doc(businessTemplatesColRef(safeBizId), safeTemplateId);
    const now = serverTimestamp();
    if (isNew) {
      await setDoc(ref, {
        ...template,
        id: safeTemplateId,
        businessId: safeBizId,
        // Client-created templates always begin in 'draft'; only backend review approves/rejects.
        approvalStatus: 'draft',
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await updateDoc(ref, {
        name: template.name,
        language: template.language,
        category: template.category,
        ...(template.headerText !== undefined ? { headerText: template.headerText } : {}),
        bodyText: template.bodyText,
        ...(template.footerText !== undefined ? { footerText: template.footerText } : {}),
        ...(template.ctaButtonLabel !== undefined
          ? { ctaButtonLabel: template.ctaButtonLabel }
          : {}),
        ...(template.ctaButtonUrl !== undefined
          ? { ctaButtonUrl: template.ctaButtonUrl }
          : {}),
        variables: template.variables,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWhatsAppTemplate(
  businessId: string,
  templateId: string
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeTemplateId = assertValidFirestoreId(templateId, 'templateId');
  const path = `businesses/${safeBizId}/templates/${safeTemplateId}`;
  try {
    await deleteDoc(doc(businessTemplatesColRef(safeBizId), safeTemplateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Automations ---

export async function listAutomationRules(
  businessId: string
): Promise<AutomationRuleDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/automations`;
  try {
    const snap = await getDocs(businessAutomationsColRef(safeBizId));
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAutomationRule(
  businessId: string,
  rule: Omit<AutomationRuleDocument, 'businessId' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeRuleId = assertValidFirestoreId(rule.id, 'ruleId');
  const path = `businesses/${safeBizId}/automations/${safeRuleId}`;

  try {
    const ref = doc(businessAutomationsColRef(safeBizId), safeRuleId);
    const now = serverTimestamp();
    if (isNew) {
      await setDoc(ref, {
        ...rule,
        id: safeRuleId,
        businessId: safeBizId,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await updateDoc(ref, {
        name: rule.name,
        isEnabled: rule.isEnabled,
        triggerOutcomes: rule.triggerOutcomes,
        phoneConfigIds: rule.phoneConfigIds,
        templateId: rule.templateId,
        delaySeconds: rule.delaySeconds,
        cooldownMinutes: rule.cooldownMinutes,
        onlyOutsideBusinessHours: rule.onlyOutsideBusinessHours,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAutomationRule(
  businessId: string,
  ruleId: string
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeRuleId = assertValidFirestoreId(ruleId, 'ruleId');
  const path = `businesses/${safeBizId}/automations/${safeRuleId}`;
  try {
    await deleteDoc(doc(businessAutomationsColRef(safeBizId), safeRuleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Calls (Read-Only from Client; Ingested by Cloud Functions) ---

export async function listRecentCalls(
  businessId: string,
  options?: { outcome?: CallOutcomeStatus; maxRows?: number }
): Promise<CallRecordDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/calls`;
  try {
    const col = businessCallsColRef(safeBizId);
    const maxRows = options?.maxRows ?? 50;
    const q = options?.outcome
      ? query(
          col,
          where('outcome', '==', options.outcome),
          orderBy('startedAt', 'desc'),
          limit(maxRows)
        )
      : query(col, orderBy('startedAt', 'desc'), limit(maxRows));

    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Contacts & Verifiable WhatsApp Opt-In Evidence ---

export async function listContacts(
  businessId: string,
  maxRows = 100
): Promise<ContactDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/contacts`;
  try {
    const q = query(
      businessContactsColRef(safeBizId),
      orderBy('updatedAt', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listOptInRecords(
  businessId: string,
  maxRows = 100
): Promise<WhatsAppOptInRecordDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/optInRecords`;
  try {
    const q = query(
      businessOptInRecordsColRef(safeBizId),
      orderBy('verifiedAt', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export type SaveContactInput = Pick<
  ContactDocument,
  | 'id'
  | 'fullName'
  | 'phoneE164'
  | 'email'
  | 'city'
  | 'segment'
  | 'whatsappOptIn'
  | 'optInRecordId'
  | 'optInSource'
  | 'notes'
>;

export async function saveContact(
  businessId: string,
  contact: SaveContactInput,
  isNew: boolean
): Promise<void> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeContactId = assertValidFirestoreId(contact.id, 'contactId');
  const path = `businesses/${safeBizId}/contacts/${safeContactId}`;

  try {
    const ref = doc(businessContactsColRef(safeBizId), safeContactId);
    const now = serverTimestamp();
    if (isNew) {
      const hasEvidence = Boolean(contact.whatsappOptIn && contact.optInRecordId);
      await setDoc(ref, {
        id: safeContactId,
        businessId: safeBizId,
        fullName: contact.fullName.trim(),
        phoneE164: contact.phoneE164.trim(),
        ...(contact.email !== undefined ? { email: contact.email.trim().toLowerCase() } : {}),
        city: contact.city.trim(),
        segment: contact.segment.trim(),
        whatsappOptIn: hasEvidence,
        ...(hasEvidence && contact.optInRecordId
          ? {
              optInRecordId: assertValidFirestoreId(contact.optInRecordId, 'optInRecordId'),
              ...(contact.optInSource ? { optInSource: contact.optInSource } : {}),
              optInVerifiedAt: now,
            }
          : {}),
        totalCalls: 0,
        notes: contact.notes,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await updateDoc(ref, {
        fullName: contact.fullName.trim(),
        ...(contact.email !== undefined ? { email: contact.email.trim().toLowerCase() } : {}),
        city: contact.city.trim(),
        segment: contact.segment.trim(),
        whatsappOptIn: contact.whatsappOptIn,
        ...(contact.whatsappOptIn && contact.optInRecordId
          ? {
              optInRecordId: assertValidFirestoreId(contact.optInRecordId, 'optInRecordId'),
              ...(contact.optInSource ? { optInSource: contact.optInSource } : {}),
              optInVerifiedAt: now,
            }
          : {}),
        notes: contact.notes,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Analytics, Subscriptions & Invoices (Read-Only from Client) ---

export async function listAnalyticsPeriods(
  businessId: string,
  maxDays = 30
): Promise<AnalyticsPeriodDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/analytics`;
  try {
    const q = query(
      businessAnalyticsColRef(safeBizId),
      orderBy('isoDate', 'desc'),
      limit(maxDays)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data()).reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listSubscriptions(
  businessId: string
): Promise<SubscriptionDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/subscriptions`;
  try {
    const snap = await getDocs(businessSubscriptionsColRef(safeBizId));
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listInvoices(businessId: string): Promise<InvoiceDocument[]> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const path = `businesses/${safeBizId}/invoices`;
  try {
    const q = query(
      businessInvoicesColRef(safeBizId),
      orderBy('issuedDate', 'desc'),
      limit(24)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
