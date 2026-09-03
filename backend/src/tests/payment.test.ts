import { describe, it, expect, beforeAll } from "vitest";
import { registerAttendee } from "../services/registrationService";
import { submitPayment } from "../services/paymentService";
import { approvePayment, rejectPayment } from "../services/paymentApprovalService";
import { Tables } from "../repositories/tables";
import { generateId } from "../utils/crypto";
import { EventRecord } from "../types/domain";

const actor = { adminId: "test-admin", role: "ADMIN" };

async function seedEvent(): Promise<EventRecord> {
  const now = new Date().toISOString();
  const event: EventRecord = {
    eventId: generateId("evt"),
    name: "Test Onam",
    description: "d",
    tagline: "t",
    venue: "v",
    eventDate: "2026-09-15",
    startTime: "10:00",
    endTime: "18:00",
    ticketPricePaise: 25000,
    currency: "INR",
    maxTickets: 600,
    registrationOpen: true,
    status: "PUBLISHED",
    collegeName: "College",
    logoUrl: "",
    contactEmail: "a@b.com",
    contactPhone: "123",
    ticketPrefix: "TST",
    createdAt: now,
    updatedAt: now,
  };
  await Tables.events.insert(event);
  return event;
}

async function makeRegistration(collegeId: string) {
  return registerAttendee({
    fullName: `Student ${collegeId}`,
    collegeId,
    department: "CS",
    year: "1",
    phone: "9000000001",
    email: `${collegeId}@test.com`,
  });
}

describe("payment workflow", () => {
  beforeAll(async () => {
    await seedEvent();
  });

  it("submits a payment and puts it under review, never auto-verified", async () => {
    const reg = await makeRegistration("PAY-1");
    const payment = await submitPayment({
      registrationNumber: reg.registrationNumber,
      paymentReference: "UTR-PAY-1",
      amountPaid: 250,
      paymentDate: "2026-09-01",
    });
    expect(payment.status).toBe("UNDER_REVIEW");
    expect(payment.amountExpectedPaise).toBe(25000);
  });

  it("rejects a duplicate payment reference for the same event", async () => {
    const reg = await makeRegistration("PAY-2");
    await submitPayment({
      registrationNumber: reg.registrationNumber,
      paymentReference: "UTR-DUP",
      amountPaid: 250,
      paymentDate: "2026-09-01",
    });
    const reg2 = await makeRegistration("PAY-3");
    await expect(
      submitPayment({
        registrationNumber: reg2.registrationNumber,
        paymentReference: "UTR-DUP",
        amountPaid: 250,
        paymentDate: "2026-09-01",
      })
    ).rejects.toThrow(/already been submitted/i);
  });

  it("approving a payment generates exactly one ticket, and is idempotent on retry", async () => {
    const reg = await makeRegistration("PAY-4");
    await submitPayment({
      registrationNumber: reg.registrationNumber,
      paymentReference: "UTR-APPROVE-1",
      amountPaid: 250,
      paymentDate: "2026-09-01",
    });
    const payment = await Tables.payments.findOne((p) => p.paymentReference === "UTR-APPROVE-1");
    expect(payment).toBeDefined();

    const first = await approvePayment(payment!.paymentId, actor);
    expect(first.alreadyProcessed).toBe(false);
    expect(first.ticket.status).toBe("ISSUED");

    const second = await approvePayment(payment!.paymentId, actor);
    expect(second.alreadyProcessed).toBe(true);
    expect(second.ticket.ticketId).toBe(first.ticket.ticketId);

    const forThisReg = await Tables.tickets.findMany((t) => t.ticketId === first.ticket.ticketId);
    expect(forThisReg).toHaveLength(1);
  });

  it("concurrent double-click approval never creates two tickets", async () => {
    const reg = await makeRegistration("PAY-5");
    await submitPayment({
      registrationNumber: reg.registrationNumber,
      paymentReference: "UTR-RACE-1",
      amountPaid: 250,
      paymentDate: "2026-09-01",
    });
    const payment = await Tables.payments.findOne((p) => p.paymentReference === "UTR-RACE-1");

    const [a, b] = await Promise.all([
      approvePayment(payment!.paymentId, actor),
      approvePayment(payment!.paymentId, actor),
    ]);
    expect(a.ticket.ticketId).toBe(b.ticket.ticketId);

    const allTicketsForReg = (await Tables.tickets.list()).filter(
      (t) => t.registrationId === payment!.registrationId
    );
    expect(allTicketsForReg).toHaveLength(1);
  });

  it("rejecting a payment requires a reason and does not generate a ticket", async () => {
    const reg = await makeRegistration("PAY-6");
    await submitPayment({
      registrationNumber: reg.registrationNumber,
      paymentReference: "UTR-REJECT-1",
      amountPaid: 250,
      paymentDate: "2026-09-01",
    });
    const payment = await Tables.payments.findOne((p) => p.paymentReference === "UTR-REJECT-1");

    await expect(rejectPayment(payment!.paymentId, "", actor)).rejects.toThrow(/reason is required/i);

    const rejected = await rejectPayment(payment!.paymentId, "Payment not received", actor);
    expect(rejected.status).toBe("REJECTED");

    const tickets = await Tables.tickets.findMany((t) => t.registrationId === payment!.registrationId);
    expect(tickets).toHaveLength(0);
  });

  it("cannot approve a payment that was already rejected", async () => {
    const reg = await makeRegistration("PAY-7");
    await submitPayment({
      registrationNumber: reg.registrationNumber,
      paymentReference: "UTR-REJECT-2",
      amountPaid: 250,
      paymentDate: "2026-09-01",
    });
    const payment = await Tables.payments.findOne((p) => p.paymentReference === "UTR-REJECT-2");
    await rejectPayment(payment!.paymentId, "Duplicate payment", actor);
    await expect(approvePayment(payment!.paymentId, actor)).rejects.toThrow(/already rejected/i);
  });
});
