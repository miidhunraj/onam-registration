// Central domain types for the Onam registration platform.
// These mirror the Google Sheets tab schemas 1:1 so the repository layer
// can serialize/deserialize rows without ambiguity.

export type Role = "SUPER_ADMIN" | "ADMIN";

export type RegistrationStatus =
  | "REGISTERED"
  | "PAYMENT_PENDING"
  | "PAYMENT_SUBMITTED"
  | "PAYMENT_UNDER_REVIEW"
  | "PAYMENT_VERIFIED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export type PaymentStatus =
  | "NOT_SUBMITTED"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "VERIFIED"
  | "REJECTED";

export type TicketStatus =
  | "ISSUED"
  | "CHECKED_IN"
  | "CANCELLED"
  | "REFUNDED"
  | "EXPIRED";

export type CheckInResult =
  | "VALID"
  | "ALREADY_USED"
  | "INVALID"
  | "CANCELLED"
  | "REFUNDED"
  | "EXPIRED"
  | "PAYMENT_NOT_APPROVED"
  | "WRONG_EVENT"
  | "NOT_FOUND"
  | "NETWORK_ERROR";

export interface EventRecord {
  eventId: string;
  name: string;
  description: string;
  tagline: string;
  venue: string;
  eventDate: string; // ISO date
  startTime: string;
  endTime: string;
  ticketPricePaise: number;
  currency: string;
  maxTickets: number;
  registrationOpen: boolean;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  collegeName: string;
  logoUrl: string;
  contactEmail: string;
  contactPhone: string;
  ticketPrefix: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendeeRecord {
  attendeeId: string;
  fullName: string;
  collegeId: string;
  department: string;
  year: string;
  phone: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegistrationRecord {
  registrationId: string;
  registrationNumber: string;
  eventId: string;
  attendeeId: string;
  status: RegistrationStatus;
  secureStatusTokenHash: string;
  /** Encrypted status token for authorized admin link recovery; never expose directly. */
  secureStatusTokenEncrypted?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  paymentId: string;
  registrationId: string;
  eventId: string;
  amountExpectedPaise: number;
  amountPaidPaise: number;
  paymentReference: string;
  paymentDate: string;
  proofReference: string;
  status: PaymentStatus;
  submittedAt: string;
  verifiedAt: string;
  verifiedBy: string;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketRecord {
  ticketId: string;
  ticketNumber: string;
  registrationId: string;
  attendeeId: string;
  eventId: string;
  amountPaidPaise: number;
  status: TicketStatus;
  qrCredential: string; // opaque secret, needed to re-render the owner's QR image; never exposed in list/admin views
  qrCredentialHash: string; // used for scan-time lookup/verification
  issuedAt: string;
  checkedInAt: string;
  checkedInGate: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRecord {
  adminId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScannerRecord {
  scannerId: string;
  name: string;
  gateName: string;
  deviceIdentifier: string;
  active: boolean;
  assignedAdminId: string;
  lastSeenAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CheckInRecord {
  checkInId: string;
  ticketId: string;
  scannerId: string;
  adminId: string;
  gateName: string;
  result: CheckInResult;
  scannedAt: string;
}

export interface AuditLogRecord {
  auditId: string;
  adminId: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValue: string;
  newValue: string;
  metadata: string;
  createdAt: string;
}

export interface ScheduleRecord {
  scheduleId: string;
  eventId: string;
  time: string;
  title: string;
  description: string;
  sortOrder: number;
}

export interface RuleRecord {
  ruleId: string;
  eventId: string;
  title: string;
  content: string;
  sortOrder: number;
}

export interface FaqRecord {
  faqId: string;
  eventId: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export interface HighlightRecord {
  highlightId: string;
  eventId: string;
  title: string;
  description: string;
  sortOrder: number;
}

export interface SettingRecord {
  key: string;
  value: string;
  updatedBy: string;
  updatedAt: string;
}

export const SETTINGS_KEYS = {
  UPI_ID: "payment.upiId",
  PAYMENT_QR_URL: "payment.qrImageUrl",
  PAYMENT_INSTRUCTIONS: "payment.instructions",
  PAYMENT_DEADLINE: "payment.deadline",
  PAYMENT_NOTES: "payment.notes",
  HERO_HEADING: "website.hero.heading",
  HERO_SUBHEADING: "website.hero.subheading",
  HERO_DESCRIPTION: "website.hero.description",
  ABOUT_SECTION: "website.about",
  FOOTER_TEXT: "website.footer",
  SOCIAL_LINKS: "website.socialLinks",
  ANNOUNCEMENTS: "website.announcements",
} as const;
