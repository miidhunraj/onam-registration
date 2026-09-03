import { describe, it, expect, beforeAll } from "vitest";
import { registerAttendee } from "../services/registrationService";
import { updateMaxTickets, setRegistrationOpen } from "../services/eventService";
import { Tables } from "../repositories/tables";
import { generateId } from "../utils/crypto";
import { EventRecord } from "../types/domain";

const actor = { adminId: "test-admin", role: "SUPER_ADMIN" };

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
    maxTickets: 10,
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

// getCurrentEvent() always resolves to the first non-CLOSED event, so this
// suite seeds exactly one event and mutates its settings (via the real
// eventService functions) rather than inserting additional events.
describe("registrationService", () => {
  beforeAll(async () => {
    await seedEvent();
  });

  it("registers a new attendee successfully", async () => {
    const result = await registerAttendee({
      fullName: "Test Student",
      collegeId: "CS001",
      department: "CS",
      year: "1",
      phone: "9000000001",
      email: "s1@test.com",
    });
    expect(result.registrationNumber).toMatch(/^TST-R/);
    expect(result.statusToken.length).toBeGreaterThan(20);
  });

  it("rejects a duplicate registration for the same event + collegeId", async () => {
    await registerAttendee({
      fullName: "Dup Student",
      collegeId: "CS-DUP",
      department: "CS",
      year: "1",
      phone: "9000000002",
      email: "dup1@test.com",
    });
    await expect(
      registerAttendee({
        fullName: "Dup Student Again",
        collegeId: "CS-DUP",
        department: "CS",
        year: "1",
        phone: "9000000003",
        email: "dup2@test.com",
      })
    ).rejects.toThrow(/already registered/i);
  });

  it("rejects registration once capacity is reached", async () => {
    // Two registrations already exist from the tests above; cap at 2.
    await updateMaxTickets(2, actor);

    await expect(
      registerAttendee({
        fullName: "Should Bounce",
        collegeId: "CAP-1",
        department: "CS",
        year: "1",
        phone: "9000000004",
        email: "cap1@test.com",
      })
    ).rejects.toThrow(/sold out/i);
  });

  it("rejects registration when registration is closed", async () => {
    await updateMaxTickets(1000, actor); // lift the cap again
    await setRegistrationOpen(false, actor);

    await expect(
      registerAttendee({
        fullName: "Should Not Register",
        collegeId: "CLOSED-1",
        department: "CS",
        year: "1",
        phone: "9000000005",
        email: "closed1@test.com",
      })
    ).rejects.toThrow(/closed/i);

    await setRegistrationOpen(true, actor);
  });

  it("never exceeds capacity under concurrent registration attempts", async () => {
    await updateMaxTickets(600, actor);
    const before = await Tables.registrations.list();
    const alreadyActive = before.filter((r) => r.status !== "REJECTED" && r.status !== "CANCELLED").length;
    const slotsLeft = 600 - alreadyActive;
    const attempts = slotsLeft + 5; // deliberately over-request

    const results = await Promise.allSettled(
      Array.from({ length: attempts }).map((_, i) =>
        registerAttendee({
          fullName: `Bulk ${i}`,
          collegeId: `BULK-${i}`,
          department: "CS",
          year: "1",
          phone: "9000000000",
          email: `bulk${i}@test.com`,
        })
      )
    );

    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;

    expect(succeeded).toBe(slotsLeft);
    expect(failed).toBe(5);

    const after = await Tables.registrations.list();
    const activeAfter = after.filter((r) => r.status !== "REJECTED" && r.status !== "CANCELLED").length;
    expect(activeAfter).toBeLessThanOrEqual(600);
  });
});
