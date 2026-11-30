import {
  collection,
  doc,
  type CollectionReference,
  type DocumentReference,
} from 'firebase/firestore';
import { FIRESTORE_COLLECTIONS } from '../../config/firebase';
import type {
  AnalyticsPeriodDocument,
  AutomationRuleDocument,
  BusinessDocument,
  BusinessInvitationDocument,
  BusinessMembershipDocument,
  CallRecordDocument,
  ContactDocument,
  InvoiceDocument,
  PhoneNumberDocument,
  SubscriptionDocument,
  UserBusinessMembershipDocument,
  UserDocument,
  WhatsAppOptInRecordDocument,
  WhatsAppTemplateDocument,
} from '../../types/firestore';
import { db } from '../firebase';

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function assertValidFirestoreId(id: string, fieldName = 'documentId'): string {
  const trimmed = id.trim();
  if (!VALID_ID_PATTERN.test(trimmed)) {
    throw new Error(
      `[CALLFLOW Firestore] Invalid ${fieldName}: "${id}". IDs must be 1–128 alphanumeric, underscore, or hyphen characters.`
    );
  }
  return trimmed;
}

export function userDocRef(uid: string): DocumentReference<UserDocument> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  return doc(db, FIRESTORE_COLLECTIONS.users, safeUid) as DocumentReference<UserDocument>;
}

export function userMembershipsColRef(
  uid: string
): CollectionReference<UserBusinessMembershipDocument> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.users,
    safeUid,
    FIRESTORE_COLLECTIONS.userMemberships
  ) as CollectionReference<UserBusinessMembershipDocument>;
}

export function userMembershipDocRef(
  uid: string,
  businessId: string
): DocumentReference<UserBusinessMembershipDocument> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return doc(
    db,
    FIRESTORE_COLLECTIONS.users,
    safeUid,
    FIRESTORE_COLLECTIONS.userMemberships,
    safeBizId
  ) as DocumentReference<UserBusinessMembershipDocument>;
}

export function businessDocRef(businessId: string): DocumentReference<BusinessDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return doc(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId
  ) as DocumentReference<BusinessDocument>;
}

export function businessMembersColRef(
  businessId: string
): CollectionReference<BusinessMembershipDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.members
  ) as CollectionReference<BusinessMembershipDocument>;
}

export function businessMemberDocRef(
  businessId: string,
  memberUid: string
): DocumentReference<BusinessMembershipDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeUid = assertValidFirestoreId(memberUid, 'memberUid');
  return doc(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.members,
    safeUid
  ) as DocumentReference<BusinessMembershipDocument>;
}

export function businessInvitationsColRef(
  businessId: string
): CollectionReference<BusinessInvitationDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.invitations
  ) as CollectionReference<BusinessInvitationDocument>;
}

export function businessInvitationDocRef(
  businessId: string,
  inviteId: string
): DocumentReference<BusinessInvitationDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeInviteId = assertValidFirestoreId(inviteId, 'inviteId');
  return doc(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.invitations,
    safeInviteId
  ) as DocumentReference<BusinessInvitationDocument>;
}

export function businessPhoneNumbersColRef(
  businessId: string
): CollectionReference<PhoneNumberDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.phoneNumbers
  ) as CollectionReference<PhoneNumberDocument>;
}

export function businessTemplatesColRef(
  businessId: string
): CollectionReference<WhatsAppTemplateDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.templates
  ) as CollectionReference<WhatsAppTemplateDocument>;
}

export function businessAutomationsColRef(
  businessId: string
): CollectionReference<AutomationRuleDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.automations
  ) as CollectionReference<AutomationRuleDocument>;
}

export function businessCallsColRef(
  businessId: string
): CollectionReference<CallRecordDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.calls
  ) as CollectionReference<CallRecordDocument>;
}

export function businessContactsColRef(
  businessId: string
): CollectionReference<ContactDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.contacts
  ) as CollectionReference<ContactDocument>;
}

export function businessOptInRecordsColRef(
  businessId: string
): CollectionReference<WhatsAppOptInRecordDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.optInRecords
  ) as CollectionReference<WhatsAppOptInRecordDocument>;
}

export function businessOptInRecordDocRef(
  businessId: string,
  optInId: string
): DocumentReference<WhatsAppOptInRecordDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  const safeOptInId = assertValidFirestoreId(optInId, 'optInId');
  return doc(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.optInRecords,
    safeOptInId
  ) as DocumentReference<WhatsAppOptInRecordDocument>;
}

export function businessAnalyticsColRef(
  businessId: string
): CollectionReference<AnalyticsPeriodDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.analytics
  ) as CollectionReference<AnalyticsPeriodDocument>;
}

export function businessSubscriptionsColRef(
  businessId: string
): CollectionReference<SubscriptionDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.subscriptions
  ) as CollectionReference<SubscriptionDocument>;
}

export function businessInvoicesColRef(
  businessId: string
): CollectionReference<InvoiceDocument> {
  const safeBizId = assertValidFirestoreId(businessId, 'businessId');
  return collection(
    db,
    FIRESTORE_COLLECTIONS.businesses,
    safeBizId,
    FIRESTORE_COLLECTIONS.invoices
  ) as CollectionReference<InvoiceDocument>;
}
