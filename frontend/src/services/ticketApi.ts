import { api } from "../api/client";
import { StatusView, TicketView } from "../types";

export async function fetchStatus(secureToken: string): Promise<StatusView> {
  return api.get(`/status/${encodeURIComponent(secureToken)}`);
}

export async function fetchTicket(ticketId: string): Promise<TicketView> {
  return api.get(`/tickets/${encodeURIComponent(ticketId)}`);
}
