import { Router, Response } from "express";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { AuthedRequest, attachAdmin, requireRole } from "../middleware/auth";
import { Tables } from "../repositories/tables";
import { getCurrentEvent } from "../services/eventService";
import { getDashboardStats, exportRegistrationsCsv, exportPaymentsCsv, exportTicketsCsv, exportCheckInsCsv } from "../services/reportService";
import { approvePayment, rejectPayment } from "../services/paymentApprovalService";
import { ensureStatusToken } from "../services/registrationService";
import { env } from "../config/env";
import { validateAndCheckIn, cancelTicket } from "../services/checkInService";
import { listAssignedScanners, touchScannerHeartbeat } from "../services/scannerService";
import { readPaymentProof } from "../services/fileStorageService";
import { rejectPaymentSchema, scannerValidateSchema, cancelTicketSchema } from "../validators/schemas";

const router = Router();
router.use(attachAdmin, requireRole("ADMIN", "SUPER_ADMIN"));

router.get(
  "/dashboard",
  asyncHandler(async (_req: AuthedRequest, res: Response) => {
    const event = await getCurrentEvent();
    const stats = await getDashboardStats(event.eventId);
    res.json({ event: { name: event.name, ticketPricePaise: event.ticketPricePaise, maxTickets: event.maxTickets }, stats });
  })
);

router.get(
  "/registrations",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const [registrations, attendees] = await Promise.all([
      Tables.registrations.findMany((r) => r.eventId === event.eventId),
      Tables.attendees.list(),
    ]);
    const rows = registrations.map((r) => ({
      ...r,
      attendee: attendees.find((a) => a.attendeeId === r.attendeeId) ?? null,
    }));
    res.json({ registrations: rows });
  })
);

router.post(
  "/registrations/:id/status-link",
  asyncHandler(async (req, res) => {
    const registration = await Tables.registrations.findOne((r) => r.registrationId === req.params.id);
    if (!registration) throw new AppError("Registration not found.", 404);
    const event = await getCurrentEvent();
    if (registration.eventId !== event.eventId) throw new AppError("Registration does not belong to the active event.", 409);

    const token = await ensureStatusToken(registration);
    const baseUrl = env.FRONTEND_URL.replace(/\/$/, "");
    res.json({ statusUrl: `${baseUrl}/status/${encodeURIComponent(token)}` });
  })
);

router.get(
  "/payments",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const [payments, registrations, attendees] = await Promise.all([
      Tables.payments.findMany((p) => p.eventId === event.eventId),
      Tables.registrations.list(),
      Tables.attendees.list(),
    ]);
    const rows = payments.map((p) => {
      const reg = registrations.find((r) => r.registrationId === p.registrationId);
      const attendee = reg ? attendees.find((a) => a.attendeeId === reg.attendeeId) : undefined;
      return {
        ...p,
        registrationNumber: reg?.registrationNumber ?? "",
        attendeeName: attendee?.fullName ?? "",
        collegeId: attendee?.collegeId ?? "",
        phone: attendee?.phone ?? "",
      };
    });
    res.json({ payments: rows });
  })
);

router.get(
  "/payments/:id/proof",
  asyncHandler(async (req, res) => {
    const payment = await Tables.payments.findOne((p) => p.paymentId === req.params.id);
    if (!payment || !payment.proofReference) throw new AppError("Proof not found.", 404);
    const buffer = await readPaymentProof(payment.proofReference);
    if (!buffer) throw new AppError("Proof not found.", 404);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", "inline");
    res.send(buffer);
  })
);

router.post(
  "/payments/:id/approve",
  asyncHandler(async (req: AuthedRequest, res) => {
    const result = await approvePayment(req.params.id, req.admin!);
    const { qrCredential, ...safeTicket } = result.ticket;
    res.json({
      payment: result.payment,
      ticket: safeTicket,
      alreadyProcessed: result.alreadyProcessed,
    });
  })
);

router.post(
  "/payments/:id/reject",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { reason } = rejectPaymentSchema.parse(req.body);
    const payment = await rejectPayment(req.params.id, reason, req.admin!);
    res.json({ payment });
  })
);

router.get(
  "/tickets",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const [tickets, registrations, attendees] = await Promise.all([
      Tables.tickets.findMany((t) => t.eventId === event.eventId),
      Tables.registrations.list(),
      Tables.attendees.list(),
    ]);
    const rows = tickets.map((t) => {
      const reg = registrations.find((r) => r.registrationId === t.registrationId);
      const attendee = attendees.find((a) => a.attendeeId === t.attendeeId);
      const { qrCredential, ...safe } = t;
      return {
        ...safe,
        registrationNumber: reg?.registrationNumber ?? "",
        attendeeName: attendee?.fullName ?? "",
      };
    });
    res.json({ tickets: rows });
  })
);

router.post(
  "/tickets/:id/cancel",
  asyncHandler(async (req: AuthedRequest, res) => {
    cancelTicketSchema.parse(req.body ?? {});
    const ticket = await cancelTicket(req.params.id, req.admin!);
    res.json({ ticket });
  })
);

router.get(
  "/checkins",
  asyncHandler(async (_req, res) => {
    const checkins = await Tables.checkins.list();
    res.json({ checkins: checkins.sort((a, b) => (a.scannedAt < b.scannedAt ? 1 : -1)) });
  })
);

router.get(
  "/scanners/assigned",
  asyncHandler(async (req: AuthedRequest, res) => {
    const scanners = await listAssignedScanners(req.admin!.adminId);
    res.json({ scanners });
  })
);

router.get(
  "/scanner/status",
  asyncHandler(async (_req, res) => {
    res.json({ server: "ONLINE", time: new Date().toISOString() });
  })
);

router.post(
  "/scanner/retry",
  asyncHandler(async (req, res) => {
    if (req.body?.scannerId) await touchScannerHeartbeat(req.body.scannerId);
    res.json({ server: "ONLINE" });
  })
);

router.post(
  "/scanner/validate",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { credential, scannerId, gateName } = scannerValidateSchema.parse(req.body);
    const outcome = await validateAndCheckIn(credential, scannerId, gateName, req.admin!);
    res.json(sanitizeScanOutcome(outcome));
  })
);

// Alias matching the master-prompt spec's separate validate/check-in split;
// functionally the same atomic operation since validation IS the check-in.
router.post(
  "/scanner/check-in",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { credential, scannerId, gateName } = scannerValidateSchema.parse(req.body);
    const outcome = await validateAndCheckIn(credential, scannerId, gateName, req.admin!);
    res.json(sanitizeScanOutcome(outcome));
  })
);

function sanitizeScanOutcome(outcome: Awaited<ReturnType<typeof validateAndCheckIn>>) {
  if (!outcome.ticket) return outcome;
  const { qrCredential, ...safeTicket } = outcome.ticket;
  return { ...outcome, ticket: safeTicket };
}

router.get(
  "/reports/registrations.csv",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const csv = await exportRegistrationsCsv(event.eventId);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=registrations.csv");
    res.send(csv);
  })
);

router.get(
  "/reports/payments.csv",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const csv = await exportPaymentsCsv(event.eventId);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=payments.csv");
    res.send(csv);
  })
);

router.get(
  "/reports/tickets.csv",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const csv = await exportTicketsCsv(event.eventId);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=tickets.csv");
    res.send(csv);
  })
);

router.get(
  "/reports/checkins.csv",
  asyncHandler(async (_req, res) => {
    const csv = await exportCheckInsCsv();
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=checkins.csv");
    res.send(csv);
  })
);

export default router;
