import { Tables } from "../repositories/tables";
import { PaymentRecord, TicketRecord } from "../types/domain";
import { AppError } from "../middleware/errorHandler";
import { generateId, generateSecureCredential, generateTicketNumber, sha256 } from "../utils/crypto";
import { withLock } from "../locks/mutex";
import { recordAudit } from "./auditService";
import { getCurrentEvent } from "./eventService";

export interface ApproveResult {
  payment: PaymentRecord;
  ticket: TicketRecord;
  qrCredential: string; // raw credential, returned once for QR rendering
  alreadyProcessed: boolean;
}

/**
 * Approves a payment and auto-generates a ticket + QR credential.
 *
 * Idempotency: locked per-payment so a double-click or a retried request
 * after a timeout can never create two tickets. If a ticket already exists
 * for this payment/registration, the existing ticket is returned instead of
 * creating a new one — this is what makes POST /approve safe to retry.
 */
export async function approvePayment(
  paymentId: string,
  actor: { adminId: string; role: string }
): Promise<ApproveResult> {
  return withLock(`approve:${paymentId}`, async () => {
    const payment = await Tables.payments.findOne((p) => p.paymentId === paymentId);
    if (!payment) throw new AppError("Payment not found.", 404);

    // Idempotency check FIRST: if already verified, return existing ticket
    // rather than erroring, so retried requests behave safely.
    if (payment.status === "VERIFIED") {
      const existingTicket = await Tables.tickets.findOne(
        (t) => t.registrationId === payment.registrationId
      );
      if (existingTicket) {
        return { payment, ticket: existingTicket, qrCredential: "", alreadyProcessed: true };
      }
      // Verified but no ticket somehow — fall through and generate one.
    }

    if (payment.status === "REJECTED") {
      throw new AppError("This payment was already rejected and cannot be approved.", 409);
    }

    const registration = await Tables.registrations.findOne(
      (r) => r.registrationId === payment.registrationId
    );
    if (!registration) throw new AppError("Associated registration not found.", 404);
    if (registration.status === "APPROVED") {
      const existingTicket = await Tables.tickets.findOne(
        (t) => t.registrationId === registration.registrationId
      );
      if (existingTicket) {
        return { payment, ticket: existingTicket, qrCredential: "", alreadyProcessed: true };
      }
    }

    const event = await getCurrentEvent();
    if (payment.eventId !== event.eventId) {
      throw new AppError("Payment does not belong to the active event.", 409);
    }

    const now = new Date().toISOString();

    const verifiedPayment = await Tables.payments.update(
      (p) => p.paymentId === paymentId,
      {
        status: "VERIFIED",
        verifiedAt: now,
        verifiedBy: actor.adminId,
        updatedAt: now,
      }
    );

    await Tables.registrations.update(
      (r) => r.registrationId === registration.registrationId,
      { status: "APPROVED", updatedAt: now }
    );

    const qrCredential = generateSecureCredential(32);
    const ticket: TicketRecord = {
      ticketId: generateId("tkt"),
      ticketNumber: generateTicketNumber(event.ticketPrefix || "ONAM26"),
      registrationId: registration.registrationId,
      attendeeId: registration.attendeeId,
      eventId: event.eventId,
      amountPaidPaise: payment.amountPaidPaise, // historical, immutable snapshot
      status: "ISSUED",
      qrCredential,
      qrCredentialHash: sha256(qrCredential),
      issuedAt: now,
      checkedInAt: "",
      checkedInGate: "",
      createdAt: now,
      updatedAt: now,
    };
    await Tables.tickets.insert(ticket);

    await recordAudit({
      adminId: actor.adminId,
      role: actor.role,
      action: "PAYMENT_APPROVED",
      entityType: "PAYMENT",
      entityId: paymentId,
      newValue: { status: "VERIFIED" },
    });
    await recordAudit({
      adminId: actor.adminId,
      role: actor.role,
      action: "TICKET_GENERATED",
      entityType: "TICKET",
      entityId: ticket.ticketId,
      newValue: { ticketNumber: ticket.ticketNumber },
    });

    return { payment: verifiedPayment!, ticket, qrCredential, alreadyProcessed: false };
  });
}

export async function rejectPayment(
  paymentId: string,
  reason: string,
  actor: { adminId: string; role: string }
): Promise<PaymentRecord> {
  if (!reason || !reason.trim()) {
    throw new AppError("A rejection reason is required.", 400);
  }
  return withLock(`approve:${paymentId}`, async () => {
    const payment = await Tables.payments.findOne((p) => p.paymentId === paymentId);
    if (!payment) throw new AppError("Payment not found.", 404);
    if (payment.status === "VERIFIED") {
      throw new AppError("This payment was already verified and cannot be rejected.", 409);
    }
    const now = new Date().toISOString();
    const updated = await Tables.payments.update(
      (p) => p.paymentId === paymentId,
      { status: "REJECTED", rejectionReason: reason, updatedAt: now }
    );
    await Tables.registrations.update(
      (r) => r.registrationId === payment.registrationId,
      { status: "REJECTED", updatedAt: now }
    );
    await recordAudit({
      adminId: actor.adminId,
      role: actor.role,
      action: "PAYMENT_REJECTED",
      entityType: "PAYMENT",
      entityId: paymentId,
      newValue: { status: "REJECTED", reason },
    });
    return updated!;
  });
}
