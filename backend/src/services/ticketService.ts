import QRCode from "qrcode";
import { Tables } from "../repositories/tables";
import { RegistrationRecord, TicketRecord } from "../types/domain";

export type StatusPageState =
  | "REGISTRATION_RECEIVED"
  | "PAYMENT_PENDING"
  | "PAYMENT_SUBMITTED"
  | "PAYMENT_UNDER_REVIEW"
  | "PAYMENT_APPROVED"
  | "TICKET_READY"
  | "REJECTED"
  | "CANCELLED";

function mapStatus(registration: RegistrationRecord): StatusPageState {
  switch (registration.status) {
    case "REGISTERED":
      return "REGISTRATION_RECEIVED";
    case "PAYMENT_PENDING":
      return "PAYMENT_PENDING";
    case "PAYMENT_SUBMITTED":
      return "PAYMENT_SUBMITTED";
    case "PAYMENT_UNDER_REVIEW":
      return "PAYMENT_UNDER_REVIEW";
    case "PAYMENT_VERIFIED":
      return "PAYMENT_APPROVED";
    case "APPROVED":
      return "TICKET_READY";
    case "REJECTED":
      return "REJECTED";
    case "CANCELLED":
      return "CANCELLED";
    default:
      return "REGISTRATION_RECEIVED";
  }
}

export async function buildStatusView(registration: RegistrationRecord) {
  const [attendee, payment, ticket] = await Promise.all([
    Tables.attendees.findOne((a) => a.attendeeId === registration.attendeeId),
    Tables.payments.findOne(
      (p) => p.registrationId === registration.registrationId && p.status !== "REJECTED"
    ),
    Tables.tickets.findOne((t) => t.registrationId === registration.registrationId),
  ]);

  return {
    registrationNumber: registration.registrationNumber,
    state: mapStatus(registration),
    attendeeName: attendee?.fullName ?? "",
    paymentStatus: payment?.status ?? "NOT_SUBMITTED",
    rejectionReason: payment?.status === "REJECTED" ? payment.rejectionReason : undefined,
    ticketId: ticket?.ticketId,
  };
}

/**
 * Public ticket view — deliberately excludes anything sensitive: no admin
 * info, no payment proof reference, no QR credential hash, no internal IDs
 * beyond the public ticketId (itself an unpredictable generated id, not a
 * sequential number).
 */
export async function buildPublicTicketView(ticket: TicketRecord) {
  const [attendee, event] = await Promise.all([
    Tables.attendees.findOne((a) => a.attendeeId === ticket.attendeeId),
    Tables.events.findOne((e) => e.eventId === ticket.eventId),
  ]);

  return {
    ticketNumber: ticket.ticketNumber,
    status: ticket.status,
    attendeeName: attendee?.fullName ?? "",
    collegeId: attendee?.collegeId ?? "",
    department: attendee?.department ?? "",
    year: attendee?.year ?? "",
    amountPaidPaise: ticket.amountPaidPaise,
    issuedAt: ticket.issuedAt,
    event: event
      ? {
          name: event.name,
          venue: event.venue,
          eventDate: event.eventDate,
          startTime: event.startTime,
          collegeName: event.collegeName,
          logoUrl: event.logoUrl,
        }
      : null,
  };
}

/**
 * Renders a QR PNG (data URL) for a ticket. Uses the raw credential stored
 * server-side (never returned in list/admin JSON views) so the ticket owner
 * can re-open their ticket at any time and still see a working QR, while
 * scanning/validation always goes through the hash-based lookup.
 */
export async function renderTicketQrDataUrl(ticket: TicketRecord): Promise<string> {
  return renderQrDataUrl(ticket.qrCredential);
}

async function renderQrDataUrl(rawCredential: string): Promise<string> {
  return QRCode.toDataURL(rawCredential, { errorCorrectionLevel: "M", margin: 1, width: 320 });
}
