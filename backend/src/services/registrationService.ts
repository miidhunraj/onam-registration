import { Tables } from "../repositories/tables";
import { AttendeeRecord, RegistrationRecord } from "../types/domain";
import { AppError } from "../middleware/errorHandler";
import { generateId, generateRegistrationNumber, generateSecureCredential, sha256, encryptStatusToken, decryptStatusToken } from "../utils/crypto";
import { withLock } from "../locks/mutex";
import { getCurrentEvent } from "./eventService";

export interface RegisterInput {
  fullName: string;
  collegeId: string;
  department: string;
  year: string;
  phone: string;
  email: string;
}

export interface RegisterResult {
  registrationNumber: string;
  statusToken: string; // returned ONCE to the student; only its hash is stored
}

/**
 * Registration + capacity enforcement is serialized through a single
 * capacity lock per event, so two simultaneous requests near the capacity
 * boundary cannot both succeed and exceed maxTickets. This substitutes for
 * the row-level locking a relational database would give us for free.
 */
export async function registerAttendee(input: RegisterInput): Promise<RegisterResult> {
  const event = await getCurrentEvent();

  if (!event.registrationOpen) {
    throw new AppError("Registration is currently closed.", 409);
  }

  return withLock(`capacity:${event.eventId}`, async () => {
    // Re-check inside the lock so the decision is based on fresh data.
    const [registrations, event2] = await Promise.all([
      Tables.registrations.list(),
      getCurrentEvent(),
    ]);

    const activeCount = registrations.filter(
      (r) => r.eventId === event2.eventId && r.status !== "REJECTED" && r.status !== "CANCELLED"
    ).length;

    if (activeCount >= event2.maxTickets) {
      throw new AppError("Tickets are sold out.", 409);
    }

    // Event-specific duplicate detection: same collegeId + event already
    // has an active (non-rejected/cancelled) registration.
    const attendees = await Tables.attendees.list();
    const existingAttendee = attendees.find(
      (a) => a.collegeId.trim().toLowerCase() === input.collegeId.trim().toLowerCase()
    );
    if (existingAttendee) {
      const dup = registrations.find(
        (r) =>
          r.eventId === event2.eventId &&
          r.attendeeId === existingAttendee.attendeeId &&
          r.status !== "REJECTED" &&
          r.status !== "CANCELLED"
      );
      if (dup) {
        throw new AppError("This College ID has already registered for this event.", 409);
      }
    }

    const now = new Date().toISOString();
    const attendee: AttendeeRecord = existingAttendee ?? {
      attendeeId: generateId("att"),
      fullName: input.fullName,
      collegeId: input.collegeId,
      department: input.department,
      year: input.year,
      phone: input.phone,
      email: input.email,
      createdAt: now,
      updatedAt: now,
    };
    if (!existingAttendee) {
      await Tables.attendees.insert(attendee);
    }

    const statusToken = generateSecureCredential(24);
    const registration: RegistrationRecord = {
      registrationId: generateId("reg"),
      registrationNumber: generateRegistrationNumber(event2.ticketPrefix || "ONAM26"),
      eventId: event2.eventId,
      attendeeId: attendee.attendeeId,
      status: "PAYMENT_PENDING",
      secureStatusTokenHash: sha256(statusToken),
      secureStatusTokenEncrypted: encryptStatusToken(statusToken),
      createdAt: now,
      updatedAt: now,
    };
    await Tables.registrations.insert(registration);

    return { registrationNumber: registration.registrationNumber, statusToken };
  });
}

export async function ensureStatusToken(registration: RegistrationRecord): Promise<string> {
  const existing = registration.secureStatusTokenEncrypted
    ? decryptStatusToken(registration.secureStatusTokenEncrypted)
    : null;

  if (existing && sha256(existing) === registration.secureStatusTokenHash) {
    return existing;
  }

  // Existing registrations created before token recovery was added have only
  // the hash. Rotate their status token so an authorized admin can recover it.
  const token = generateSecureCredential(24);
  await Tables.registrations.update(
    (r) => r.registrationId === registration.registrationId,
    {
      secureStatusTokenHash: sha256(token),
      secureStatusTokenEncrypted: encryptStatusToken(token),
      updatedAt: new Date().toISOString(),
    }
  );
  return token;
}

export async function getRegistrationByStatusToken(token: string): Promise<RegistrationRecord | undefined> {
  const hash = sha256(token);
  return Tables.registrations.findOne((r) => r.secureStatusTokenHash === hash);
}

export async function getRegistrationByNumber(regNumber: string): Promise<RegistrationRecord | undefined> {
  return Tables.registrations.findOne((r) => r.registrationNumber === regNumber);
}
