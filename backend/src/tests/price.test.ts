import { describe, it, expect, beforeAll } from "vitest";
import { registerAttendee } from "../services/registrationService";
import { submitPayment } from "../services/paymentService";
import { approvePayment } from "../services/paymentApprovalService";
import { updateTicketPrice } from "../services/eventService";
import { Tables } from "../repositories/tables";
import { generateId } from "../utils/crypto";
import { EventRecord } from "../types/domain";

const actor = { adminId: "test-admin", role: "SUPER_ADMIN" };

async function seedEvent(): Promise<EventRecord> {
  const now = new Date().toISOString();
  const event: EventRecord = {
    eventId: generateId("evt"),
    name: "Price Test Event",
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

describe("historical price retention", () => {
  beforeAll(async () => {
    await seedEvent();
  });

  it("existing approved tickets keep their original amount after a price change", async () => {
    const reg = await registerAttendee({
      fullName: "Old Price Buyer",
      collegeId: "PRICE-1",
      department: "CS",
      year: "1",
      phone: "9000000001",
      email: "price1@test.com",
    });
    await submitPayment({
      registrationNumber: reg.registrationNumber,
      paymentReference: "UTR-PRICE-1",
      amountPaid: 250,
      paymentDate: "2026-09-01",
    });
    const payment = await Tables.payments.findOne((p) => p.paymentReference === "UTR-PRICE-1");
    const { ticket: oldTicket } = await approvePayment(payment!.paymentId, actor);
    expect(oldTicket.amountPaidPaise).toBe(25000);

    const updatedEvent = await updateTicketPrice(30000, actor);
    expect(updatedEvent.ticketPricePaise).toBe(30000);

    const reloadedTicket = await Tables.tickets.findOne((t) => t.ticketId === oldTicket.ticketId);
    expect(reloadedTicket?.amountPaidPaise).toBe(25000);

    const reg2 = await registerAttendee({
      fullName: "New Price Buyer",
      collegeId: "PRICE-2",
      department: "CS",
      year: "1",
      phone: "9000000002",
      email: "price2@test.com",
    });
    await submitPayment({
      registrationNumber: reg2.registrationNumber,
      paymentReference: "UTR-PRICE-2",
      amountPaid: 300,
      paymentDate: "2026-09-02",
    });
    const payment2 = await Tables.payments.findOne((p) => p.paymentReference === "UTR-PRICE-2");
    expect(payment2?.amountExpectedPaise).toBe(30000);
    const { ticket: newTicket } = await approvePayment(payment2!.paymentId, actor);
    expect(newTicket.amountPaidPaise).toBe(30000);

    const reloadedAgain = await Tables.tickets.findOne((t) => t.ticketId === oldTicket.ticketId);
    expect(reloadedAgain?.amountPaidPaise).toBe(25000);
  });
});
