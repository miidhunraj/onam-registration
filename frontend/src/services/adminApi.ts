import { api } from "../api/client";

export interface DashboardStats {
  totalRegistrations: number;
  paymentSubmitted: number;
  paymentUnderReview: number;
  paymentVerified: number;
  paymentRejected: number;
  approved: number;
  ticketsIssued: number;
  checkedIn: number;
  grossVerifiedCollectionPaise: number;
  recentCheckIns: { ticketId: string; gateName: string; scannedAt: string; result: string }[];
}

export async function fetchAdminDashboard(): Promise<{
  event: { name: string; ticketPricePaise: number; maxTickets: number };
  stats: DashboardStats;
}> {
  return api.get("/admin/dashboard");
}

export interface PaymentRow {
  paymentId: string;
  registrationId: string;
  registrationNumber: string;
  attendeeName: string;
  collegeId: string;
  phone: string;
  amountExpectedPaise: number;
  amountPaidPaise: number;
  paymentReference: string;
  paymentDate: string;
  proofReference: string;
  status: string;
  submittedAt: string;
}

export async function fetchAdminPayments(): Promise<{ payments: PaymentRow[] }> {
  return api.get("/admin/payments");
}

export async function approvePayment(paymentId: string) {
  return api.post(`/admin/payments/${paymentId}/approve`);
}

export async function rejectPayment(paymentId: string, reason: string) {
  return api.post(`/admin/payments/${paymentId}/reject`, { reason });
}

export interface RegistrationRow {
  registrationId: string;
  registrationNumber: string;
  status: string;
  createdAt: string;
  attendee: { fullName: string; collegeId: string; department: string; year: string; phone: string; email: string } | null;
}

export async function fetchAdminRegistrations(): Promise<{ registrations: RegistrationRow[] }> {
  return api.get("/admin/registrations");
}

export async function getAdminStatusLink(registrationId: string): Promise<{ statusUrl: string }> {
  return api.post(`/admin/registrations/${encodeURIComponent(registrationId)}/status-link`);
}

export interface TicketRow {
  ticketId: string;
  ticketNumber: string;
  registrationNumber: string;
  attendeeName: string;
  amountPaidPaise: number;
  status: string;
  issuedAt: string;
  checkedInAt: string;
  checkedInGate: string;
}

export async function fetchAdminTickets(): Promise<{ tickets: TicketRow[] }> {
  return api.get("/admin/tickets");
}

export async function cancelTicket(ticketId: string, reason?: string) {
  return api.post(`/admin/tickets/${ticketId}/cancel`, reason ? { reason } : {});
}

export interface CheckInRow {
  checkInId: string;
  ticketId: string;
  scannerId: string;
  gateName: string;
  result: string;
  scannedAt: string;
}

export async function fetchAdminCheckIns(): Promise<{ checkins: CheckInRow[] }> {
  return api.get("/admin/checkins");
}

export interface AssignedScanner {
  scannerId: string;
  name: string;
  gateName: string;
  active: boolean;
}

export async function fetchAssignedScanners(): Promise<{ scanners: AssignedScanner[] }> {
  return api.get("/admin/scanners/assigned");
}

export interface ScanOutcome {
  result: string;
  ticket?: {
    ticketId: string;
    ticketNumber: string;
    checkedInAt?: string;
    checkedInGate?: string;
  };
  attendeeName?: string;
  previousCheckIn?: { at: string; gate: string };
}

export async function scanCredential(credential: string, scannerId: string, gateName: string): Promise<ScanOutcome> {
  return api.post("/admin/scanner/validate", { credential, scannerId, gateName });
}

export function reportCsvUrl(report: "registrations" | "payments" | "tickets" | "checkins"): string {
  const base = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";
  return `${base}/admin/reports/${report}.csv`;
}

export function paymentProofUrl(paymentId: string): string {
  const base = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";
  return `${base}/admin/payments/${paymentId}/proof`;
}
