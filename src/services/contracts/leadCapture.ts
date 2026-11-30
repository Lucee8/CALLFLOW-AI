export interface DemoRequestInput {
  fullName: string;
  businessName: string;
  workEmail: string;
  phoneNumber: string;
  monthlyCallVolume: 'under_500' | '500_to_2500' | '2500_to_10000' | 'above_10000';
  selectedPlan?: string;
}

export interface ValidationErrors {
  fullName?: string;
  businessName?: string;
  workEmail?: string;
  phoneNumber?: string;
}

const INDIAN_MOBILE_REGEX = /^(?:\+91[\s-]?)?[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateDemoRequest(input: DemoRequestInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name.';
  }

  if (!input.businessName.trim() || input.businessName.trim().length < 2) {
    errors.businessName = 'Enter your registered business or clinic name.';
  }

  if (!EMAIL_REGEX.test(input.workEmail.trim())) {
    errors.workEmail = 'Enter a valid work email address.';
  }

  const normalizedPhone = input.phoneNumber.replace(/\s+/g, '');
  if (!INDIAN_MOBILE_REGEX.test(normalizedPhone)) {
    errors.phoneNumber = 'Enter a valid 10-digit Indian mobile number (with or without +91).';
  }

  return errors;
}

export function formatIndianPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const localTen = digits.length > 10 ? digits.slice(-10) : digits;
  if (localTen.length !== 10) return phone;
  return `+91 ${localTen.slice(0, 5)} ${localTen.slice(5)}`;
}
