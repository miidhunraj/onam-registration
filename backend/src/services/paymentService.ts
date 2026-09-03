import { Tables } from "../repositories/tables";
import { PaymentRecord } from "../types/domain";
import { AppError } from "../middleware/errorHandler";
import { generateId } from "../utils/crypto";
import { getCurrentEvent } from "./eventService";
import { getRegistrationByNumber } from "./registrationService";

export interface SubmitPaymentInput {
  registrationNumber: string;
  paymentReference: string;
  amountPaid: number; // rupees, as entered by the student (informational only)
  paymentDate: string;
  proofReference?: string;
}

/**
 * Records a student's claim of external payment. This NEVER marks the
 * payment as verified — only an authorized ADMIN/SUPER_ADMIN action does
 * that (see paymentApprovalService). The "expected amount" always comes
 * from the backend's current event configuration, never from the client.
 */
export async function submitPayment(input: SubmitPaymentInput): Promise<PaymentRecord> {
  const registration = await getRegistrationByNumber(input.registrationNumber);
  if (!registration) {
    throw new AppError("Registration not found. Please check your registration number.", 404);
  }
  if (registration.status === "CANCELLED" || registration.status === "REJECTED") {
    throw new AppError("This registration is not eligible for payment submission.", 409);
  }
  if (registration.status === "APPROVED") {
    throw new AppError("Payment for this registration has already been approved.", 409);
  }

  const event = await getCurrentEvent();
  if (registration.eventId !== event.eventId) {
    throw new AppError("This registration does not belong to the active event.", 409);
  }

  // Prevent duplicate payment references being submitted more than once
  // for this event (best-effort — a human still verifies manually).
  const existingPayments = await Tables.payments.list();
  const duplicateRef = existingPayments.find(
    (p) =>
      p.eventId === event.eventId &&
      p.paymentReference.trim().toLowerCase() === input.paymentReference.trim().toLowerCase() &&
      p.status !== "REJECTED"
  );
  if (duplicateRef) {
    throw new AppError("This payment reference has already been submitted.", 409);
  }

  const existingForReg = existingPayments.find(
    (p) => p.registrationId === registration.registrationId && p.status !== "REJECTED"
  );
  if (existingForReg) {
    throw new AppError("A payment for this registration is already under review.", 409);
  }

  const now = new Date().toISOString();
  const payment: PaymentRecord = {
    paymentId: generateId("pay"),
    registrationId: registration.registrationId,
    eventId: event.eventId,
    amountExpectedPaise: event.ticketPricePaise, // backend-determined, never from client
    amountPaidPaise: Math.round(input.amountPaid * 100),
    paymentReference: input.paymentReference,
    paymentDate: input.paymentDate,
    proofReference: input.proofReference ?? "",
    status: "UNDER_REVIEW",
    submittedAt: now,
    verifiedAt: "",
    verifiedBy: "",
    rejectionReason: "",
    createdAt: now,
    updatedAt: now,
  };
  await Tables.payments.insert(payment);

  await Tables.registrations.update(
    (r) => r.registrationId === registration.registrationId,
    { status: "PAYMENT_UNDER_REVIEW", updatedAt: now }
  );

  return payment;
}

export async function getPaymentStatusEndpointSafe(registrationId: string) {
  return Tables.payments.findOne(
    (p) => p.registrationId === registrationId && p.status !== "REJECTED"
  );
}
