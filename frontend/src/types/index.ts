export type Role = "SUPER_ADMIN" | "ADMIN";

export interface PublicEvent {
  eventId: string;
  name: string;
  description: string;
  tagline: string;
  venue: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  ticketPricePaise: number;
  currency: string;
  registrationOpen: boolean;
  collegeName: string;
  logoUrl: string;
  contactEmail: string;
  contactPhone: string;
}

export type RegistrationStatusView = "OPEN" | "CLOSED" | "SOLD_OUT";

export interface EventContent {
  settings: Record<string, string>;
  schedule: { scheduleId: string; time: string; title: string; description: string; sortOrder: number }[];
  rules: { ruleId: string; title: string; content: string; sortOrder: number }[];
  faq: { faqId: string; question: string; answer: string; sortOrder: number }[];
  highlights: { highlightId: string; title: string; description: string; sortOrder: number }[];
}

export type StatusPageState =
  | "REGISTRATION_RECEIVED"
  | "PAYMENT_PENDING"
  | "PAYMENT_SUBMITTED"
  | "PAYMENT_UNDER_REVIEW"
  | "PAYMENT_APPROVED"
  | "TICKET_READY"
  | "REJECTED"
  | "CANCELLED";

export interface StatusView {
  registrationNumber: string;
  state: StatusPageState;
  attendeeName: string;
  paymentStatus: string;
  rejectionReason?: string;
  ticketId?: string;
}

export interface TicketView {
  ticketNumber: string;
  status: string;
  attendeeName: string;
  collegeId: string;
  department: string;
  year: string;
  amountPaidPaise: number;
  issuedAt: string;
  event: {
    name: string;
    venue: string;
    eventDate: string;
    startTime: string;
    collegeName: string;
    logoUrl: string;
  } | null;
  qrDataUrl: string | null;
}

export interface AdminSession {
  adminId: string;
  name: string;
  email: string;
  role: Role;
}

export function formatPaise(paise: number, currency = "INR"): string {
  const rupees = paise / 100;
  if (currency === "INR") {
    return `₹${rupees.toLocaleString("en-IN")}`;
  }
  return `${currency} ${rupees.toLocaleString()}`;
}
