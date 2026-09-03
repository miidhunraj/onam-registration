import { api } from "../api/client";
import { PublicEvent, RegistrationStatusView, EventContent } from "../types";

export async function fetchCurrentEvent(): Promise<{
  event: PublicEvent;
  registrationStatus: RegistrationStatusView;
  remainingCapacity: number;
}> {
  return api.get("/events/current");
}

export async function fetchEventContent(): Promise<EventContent> {
  return api.get("/events/current/content");
}
