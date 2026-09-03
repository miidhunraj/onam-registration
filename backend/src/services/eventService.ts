import { Tables } from "../repositories/tables";
import { EventRecord } from "../types/domain";
import { AppError } from "../middleware/errorHandler";
import { recordAudit } from "./auditService";

/** There is currently one active event per deployment (ONAM 2026). */
export async function getCurrentEvent(): Promise<EventRecord> {
  const events = await Tables.events.list();
  const current = events.find((e) => e.status !== "CLOSED") ?? events[0];
  if (!current) throw new AppError("No event configured.", 500);
  return current;
}

export async function getPublicEventView(event: EventRecord) {
  return {
    eventId: event.eventId,
    name: event.name,
    description: event.description,
    tagline: event.tagline,
    venue: event.venue,
    eventDate: event.eventDate,
    startTime: event.startTime,
    endTime: event.endTime,
    ticketPricePaise: event.ticketPricePaise,
    currency: event.currency,
    registrationOpen: event.registrationOpen,
    collegeName: event.collegeName,
    logoUrl: event.logoUrl,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
  };
}

export async function updateEvent(
  patch: Partial<EventRecord>,
  actor: { adminId: string; role: string }
): Promise<EventRecord> {
  const current = await getCurrentEvent();
  // Protect fields that have dedicated, more controlled update paths.
  const { eventId, createdAt, ...safePatch } = patch;
  const updated = await Tables.events.update(
    (e) => e.eventId === current.eventId,
    { ...safePatch, updatedAt: new Date().toISOString() }
  );
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "EVENT_UPDATED",
    entityType: "EVENT",
    entityId: current.eventId,
    previousValue: current,
    newValue: updated,
  });
  return updated!;
}

/** Ticket price changes are audited distinctly per spec (PRICE_CHANGED). */
export async function updateTicketPrice(
  newPricePaise: number,
  actor: { adminId: string; role: string }
): Promise<EventRecord> {
  if (!Number.isInteger(newPricePaise) || newPricePaise <= 0) {
    throw new AppError("Ticket price must be a positive integer (paise).", 400);
  }
  const current = await getCurrentEvent();
  const oldPricePaise = current.ticketPricePaise;
  const updated = await Tables.events.update(
    (e) => e.eventId === current.eventId,
    { ticketPricePaise: newPricePaise, updatedAt: new Date().toISOString() }
  );
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "PRICE_CHANGED",
    entityType: "EVENT",
    entityId: current.eventId,
    previousValue: { ticketPricePaise: oldPricePaise },
    newValue: { ticketPricePaise: newPricePaise },
  });
  return updated!;
}

export async function setRegistrationOpen(
  open: boolean,
  actor: { adminId: string; role: string }
): Promise<EventRecord> {
  const current = await getCurrentEvent();
  const updated = await Tables.events.update(
    (e) => e.eventId === current.eventId,
    { registrationOpen: open, updatedAt: new Date().toISOString() }
  );
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: open ? "REGISTRATION_OPENED" : "REGISTRATION_CLOSED",
    entityType: "EVENT",
    entityId: current.eventId,
    previousValue: { registrationOpen: current.registrationOpen },
    newValue: { registrationOpen: open },
  });
  return updated!;
}

export async function updateMaxTickets(
  maxTickets: number,
  actor: { adminId: string; role: string }
): Promise<EventRecord> {
  if (!Number.isInteger(maxTickets) || maxTickets <= 0) {
    throw new AppError("Maximum tickets must be a positive integer.", 400);
  }
  const current = await getCurrentEvent();
  const updated = await Tables.events.update(
    (e) => e.eventId === current.eventId,
    { maxTickets, updatedAt: new Date().toISOString() }
  );
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "MAX_TICKETS_CHANGED",
    entityType: "EVENT",
    entityId: current.eventId,
    previousValue: { maxTickets: current.maxTickets },
    newValue: { maxTickets },
  });
  return updated!;
}
