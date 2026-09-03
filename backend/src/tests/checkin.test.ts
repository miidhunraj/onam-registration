import { describe, it, expect, beforeAll } from "vitest";
import { registerAttendee } from "../services/registrationService";
import { submitPayment } from "../services/paymentService";
import { approvePayment } from "../services/paymentApprovalService";
import { validateAndCheckIn, cancelTicket } from "../services/checkInService";
import { Tables } from "../repositories/tables";
import { generateId, generateSecureCredential } from "../utils/crypto";
import { EventRecord } from "../types/domain";

const actor = { adminId: "test-admin", role: "ADMIN" };
let eventId: string;
let otherEventId: string;

async function seedEvent(name: string): Promise<EventRecord> {
  const now = new Date().toISOString();
  const event: EventRecord = {
    eventId: generateId("evt"),
    name,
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

async function issueTicket(collegeId: string) {
  const reg = await registerAttendee({
    fullName: `Student ${collegeId}`,
    collegeId,
    department: "CS",
    year: "1",
    phone: "9000000001",
    email: `${collegeId}@test.com`,
  });
  await submitPayment({
    registrationNumber: reg.registrationNumber,
    paymentReference: `UTR-${collegeId}`,
    amountPaid: 250,
    paymentDate: "2026-09-01",
  });
  const payment = await Tables.payments.findOne((p) => p.paymentReference === `UTR-${collegeId}`);
  const result = await approvePayment(payment!.paymentId, actor);
  return { ticket: result.ticket, qrCredential: result.qrCredential };
}

describe("check-in / QR validation", () => {
  beforeAll(async () => {
    // getCurrentEvent() picks the first non-CLOSED event, so the "current"
    // event under test is the first one seeded here.
    const evt = await seedEvent("Checkin Test Event");
    eventId = evt.eventId;
    const other = await seedEvent("Some Other Event");
    otherEventId = other.eventId;
  });

  it("first scan is VALID and marks the ticket CHECKED_IN", async () => {
    const { qrCredential } = await issueTicket("CHK-1");
    const outcome = await validateAndCheckIn(qrCredential, "scn-1", "Main Gate", actor);
    expect(outcome.result).toBe("VALID");
    expect(outcome.ticket?.status).toBe("CHECKED_IN");
  });

  it("second scan of the same QR is ALREADY_USED, never VALID again", async () => {
    const { qrCredential } = await issueTicket("CHK-2");
    const first = await validateAndCheckIn(qrCredential, "scn-1", "Main Gate", actor);
    expect(first.result).toBe("VALID");
    const second = await validateAndCheckIn(qrCredential, "scn-2", "Gate 2", actor);
    expect(second.result).toBe("ALREADY_USED");
    expect(second.previousCheckIn?.gate).toBe("Main Gate");
  });

  it("two simultaneous scans of the same ticket never both return VALID", async () => {
    const { qrCredential } = await issueTicket("CHK-3");
    const [a, b] = await Promise.all([
      validateAndCheckIn(qrCredential, "scn-A", "Gate A", actor),
      validateAndCheckIn(qrCredential, "scn-B", "Gate B", actor),
    ]);
    const results = [a.result, b.result].sort();
    expect(results).toEqual(["ALREADY_USED", "VALID"]);
  });

  it("a fabricated/random credential returns NOT_FOUND, not VALID", async () => {
    const fake = generateSecureCredential(32);
    const outcome = await validateAndCheckIn(fake, "scn-1", "Main Gate", actor);
    expect(outcome.result).toBe("NOT_FOUND");
  });

  it("a cancelled ticket fails scanning", async () => {
    const { ticket, qrCredential } = await issueTicket("CHK-4");
    await cancelTicket(ticket.ticketId, actor);
    const outcome = await validateAndCheckIn(qrCredential, "scn-1", "Main Gate", actor);
    expect(outcome.result).toBe("CANCELLED");
  });

  it("a ticket from a different event returns WRONG_EVENT", async () => {
    // Issue a ticket, then manually reassign it to the "other" event to
    // simulate a QR minted for a different event being scanned here.
    const { ticket, qrCredential } = await issueTicket("CHK-5");
    await Tables.tickets.update((t) => t.ticketId === ticket.ticketId, { eventId: otherEventId });
    const outcome = await validateAndCheckIn(qrCredential, "scn-1", "Main Gate", actor);
    expect(outcome.result).toBe("WRONG_EVENT");
  });
});
