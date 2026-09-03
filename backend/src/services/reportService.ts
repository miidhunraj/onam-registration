import { Tables } from "../repositories/tables";

export async function getDashboardStats(eventId: string) {
  const [registrations, payments, tickets, checkins] = await Promise.all([
    Tables.registrations.findMany((r) => r.eventId === eventId),
    Tables.payments.findMany((p) => p.eventId === eventId),
    Tables.tickets.findMany((t) => t.eventId === eventId),
    Tables.checkins.list(),
  ]);

  const grossVerifiedCollectionPaise = payments
    .filter((p) => p.status === "VERIFIED")
    .reduce((sum, p) => sum + p.amountPaidPaise, 0); // NEVER ticketCount * currentPrice

  return {
    totalRegistrations: registrations.length,
    paymentSubmitted: payments.filter((p) => p.status === "SUBMITTED" || p.status === "UNDER_REVIEW").length,
    paymentUnderReview: payments.filter((p) => p.status === "UNDER_REVIEW").length,
    paymentVerified: payments.filter((p) => p.status === "VERIFIED").length,
    paymentRejected: payments.filter((p) => p.status === "REJECTED").length,
    approved: registrations.filter((r) => r.status === "APPROVED").length,
    ticketsIssued: tickets.filter((t) => t.status === "ISSUED" || t.status === "CHECKED_IN").length,
    checkedIn: tickets.filter((t) => t.status === "CHECKED_IN").length,
    grossVerifiedCollectionPaise,
    recentCheckIns: checkins
      .filter((c) => c.result === "VALID")
      .sort((a, b) => (a.scannedAt < b.scannedAt ? 1 : -1))
      .slice(0, 10),
  };
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(","));
  }
  return lines.join("\n");
}

export async function exportRegistrationsCsv(eventId: string): Promise<string> {
  const [registrations, attendees] = await Promise.all([
    Tables.registrations.findMany((r) => r.eventId === eventId),
    Tables.attendees.list(),
  ]);
  const rows = registrations.map((r) => {
    const a = attendees.find((x) => x.attendeeId === r.attendeeId);
    return {
      registrationNumber: r.registrationNumber,
      status: r.status,
      fullName: a?.fullName ?? "",
      collegeId: a?.collegeId ?? "",
      department: a?.department ?? "",
      year: a?.year ?? "",
      phone: a?.phone ?? "",
      email: a?.email ?? "",
      createdAt: r.createdAt,
    };
  });
  return toCsv(rows);
}

export async function exportPaymentsCsv(eventId: string): Promise<string> {
  const payments = await Tables.payments.findMany((p) => p.eventId === eventId);
  return toCsv(
    payments.map((p) => ({
      paymentId: p.paymentId,
      registrationId: p.registrationId,
      amountExpectedPaise: p.amountExpectedPaise,
      amountPaidPaise: p.amountPaidPaise,
      paymentReference: p.paymentReference,
      status: p.status,
      submittedAt: p.submittedAt,
      verifiedAt: p.verifiedAt,
      verifiedBy: p.verifiedBy,
      rejectionReason: p.rejectionReason,
    }))
  );
}

export async function exportTicketsCsv(eventId: string): Promise<string> {
  const tickets = await Tables.tickets.findMany((t) => t.eventId === eventId);
  return toCsv(
    tickets.map((t) => ({
      ticketNumber: t.ticketNumber,
      registrationId: t.registrationId,
      amountPaidPaise: t.amountPaidPaise,
      status: t.status,
      issuedAt: t.issuedAt,
      checkedInAt: t.checkedInAt,
      checkedInGate: t.checkedInGate,
    }))
  );
}

export async function exportCheckInsCsv(): Promise<string> {
  const checkins = await Tables.checkins.list();
  return toCsv(checkins as unknown as Record<string, unknown>[]);
}
