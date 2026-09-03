import { Tables } from "../repositories/tables";
import { CheckInResult, TicketRecord } from "../types/domain";
import { generateId, sha256 } from "../utils/crypto";
import { withLock } from "../locks/mutex";
import { recordAudit } from "./auditService";
import { getCurrentEvent } from "./eventService";

export interface ScanOutcome {
  result: CheckInResult;
  ticket?: TicketRecord;
  attendeeName?: string;
  previousCheckIn?: { at: string; gate: string };
}

/**
 * Validates a scanned QR credential and, if valid, performs an atomic
 * one-time check-in.
 *
 * The whole "look up ticket by credential hash -> check status -> mark
 * CHECKED_IN" sequence runs inside a single event-scoped lock so two
 * scanners hitting this at the same instant for the same ticket cannot both
 * receive VALID. The second one always sees the just-written CHECKED_IN
 * state and returns ALREADY_USED.
 */
export async function validateAndCheckIn(
  rawCredential: string,
  scannerId: string,
  gateName: string,
  actor: { adminId: string; role: string }
): Promise<ScanOutcome> {
  const event = await getCurrentEvent();
  const credentialHash = sha256(rawCredential);

  return withLock(`checkin:${event.eventId}`, async () => {
    const ticket = await Tables.tickets.findOne((t) => t.qrCredentialHash === credentialHash);

    if (!ticket) {
      await logScan(null, scannerId, gateName, "NOT_FOUND");
      return { result: "NOT_FOUND" as CheckInResult };
    }

    if (ticket.eventId !== event.eventId) {
      await logScan(ticket.ticketId, scannerId, gateName, "WRONG_EVENT");
      return { result: "WRONG_EVENT" as CheckInResult, ticket };
    }

    if (ticket.status === "CANCELLED") {
      await logScan(ticket.ticketId, scannerId, gateName, "CANCELLED");
      return { result: "CANCELLED" as CheckInResult, ticket };
    }
    if (ticket.status === "REFUNDED") {
      await logScan(ticket.ticketId, scannerId, gateName, "REFUNDED");
      return { result: "REFUNDED" as CheckInResult, ticket };
    }
    if (ticket.status === "EXPIRED") {
      await logScan(ticket.ticketId, scannerId, gateName, "EXPIRED");
      return { result: "EXPIRED" as CheckInResult, ticket };
    }
    if (ticket.status === "CHECKED_IN") {
      await logScan(ticket.ticketId, scannerId, gateName, "ALREADY_USED");
      return {
        result: "ALREADY_USED" as CheckInResult,
        ticket,
        previousCheckIn: { at: ticket.checkedInAt, gate: ticket.checkedInGate },
      };
    }

    // ticket.status === "ISSUED" -> valid, mark checked in atomically
    const now = new Date().toISOString();
    const updated = await Tables.tickets.update(
      (t) => t.ticketId === ticket.ticketId,
      { status: "CHECKED_IN", checkedInAt: now, checkedInGate: gateName, updatedAt: now }
    );

    const attendee = await Tables.attendees.findOne((a) => a.attendeeId === ticket.attendeeId);

    await logScan(ticket.ticketId, scannerId, gateName, "VALID", actor.adminId);
    await recordAudit({
      adminId: actor.adminId,
      role: actor.role,
      action: "CHECK_IN",
      entityType: "TICKET",
      entityId: ticket.ticketId,
      newValue: { status: "CHECKED_IN", gate: gateName },
    });

    return { result: "VALID" as CheckInResult, ticket: updated!, attendeeName: attendee?.fullName };
  });
}

async function logScan(
  ticketId: string | null,
  scannerId: string,
  gateName: string,
  result: CheckInResult,
  adminId = ""
) {
  await Tables.checkins.insert({
    checkInId: generateId("chk"),
    ticketId: ticketId ?? "",
    scannerId,
    adminId,
    gateName,
    result,
    scannedAt: new Date().toISOString(),
  });
}

export async function cancelTicket(
  ticketId: string,
  actor: { adminId: string; role: string }
): Promise<TicketRecord> {
  const now = new Date().toISOString();
  const ticket = await Tables.tickets.update(
    (t) => t.ticketId === ticketId,
    { status: "CANCELLED", updatedAt: now }
  );
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "TICKET_CANCELLED",
    entityType: "TICKET",
    entityId: ticketId,
    newValue: { status: "CANCELLED" },
  });
  return ticket!;
}

/**
 * SUPER_ADMIN emergency override. Deliberately separate from the normal
 * scan path, heavier on required inputs, and always audited.
 */
export async function emergencyManualCheckIn(
  ticketId: string,
  gateName: string,
  reason: string,
  actor: { adminId: string; role: string }
): Promise<TicketRecord> {
  const event = await getCurrentEvent();
  return withLock(`checkin:${event.eventId}`, async () => {
    const now = new Date().toISOString();
    const updated = await Tables.tickets.update(
      (t) => t.ticketId === ticketId,
      { status: "CHECKED_IN", checkedInAt: now, checkedInGate: gateName, updatedAt: now }
    );
    await recordAudit({
      adminId: actor.adminId,
      role: actor.role,
      action: "EMERGENCY_CHECKIN",
      entityType: "TICKET",
      entityId: ticketId,
      newValue: { status: "CHECKED_IN", gate: gateName, reason },
    });
    return updated!;
  });
}
