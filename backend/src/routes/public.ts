import { Router } from "express";
import multer from "multer";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { getCurrentEvent, getPublicEventView } from "../services/eventService";
import { registerAttendee, getRegistrationByStatusToken } from "../services/registrationService";
import { submitPayment } from "../services/paymentService";
import { buildStatusView, buildPublicTicketView, renderTicketQrDataUrl } from "../services/ticketService";
import { Tables } from "../repositories/tables";
import { storePaymentProof } from "../services/fileStorageService";
import { getAllSettings } from "../services/settingsService";
import { scheduleContent, rulesContent, faqContent, highlightsContent } from "../services/contentService";
import { registerSchema, submitPaymentSchema } from "../validators/schemas";
import { env } from "../config/env";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.UPLOAD_MAX_BYTES } });

router.get(
  "/health",
  asyncHandler(async (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  })
);

router.get(
  "/events/current",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const registrations = await Tables.registrations.findMany(
      (r) => r.eventId === event.eventId && r.status !== "REJECTED" && r.status !== "CANCELLED"
    );
    const soldOut = registrations.length >= event.maxTickets;
    res.json({
      event: await getPublicEventView(event),
      registrationStatus: !event.registrationOpen ? "CLOSED" : soldOut ? "SOLD_OUT" : "OPEN",
      remainingCapacity: Math.max(0, event.maxTickets - registrations.length),
    });
  })
);

router.get(
  "/events/current/content",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const [settings, schedule, rules, faq, highlights] = await Promise.all([
      getAllSettings(),
      scheduleContent.list(event.eventId),
      rulesContent.list(event.eventId),
      faqContent.list(event.eventId),
      highlightsContent.list(event.eventId),
    ]);
    res.json({ settings, schedule, rules, faq, highlights });
  })
);

router.post(
  "/registrations",
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body);
    const result = await registerAttendee(input);
    res.status(201).json(result);
  })
);

router.post(
  "/payments/submit",
  upload.single("proof"),
  asyncHandler(async (req, res) => {
    const input = submitPaymentSchema.parse({
      ...req.body,
      amountPaid: Number(req.body.amountPaid),
    });
    let proofReference: string | undefined;
    if (req.file) {
      try {
        const stored = await storePaymentProof({
          buffer: req.file.buffer,
          mimetype: req.file.mimetype,
          originalname: req.file.originalname,
        });
        proofReference = stored.proofReference;
      } catch (e) {
        throw new AppError(e instanceof Error ? e.message : "Could not process the uploaded file.", 400);
      }
    }
    const payment = await submitPayment({ ...input, proofReference });
    res.status(201).json({
      status: payment.status,
      message: "Payment details submitted. Your payment is now under review.",
    });
  })
);

router.get(
  "/status/:secureToken",
  asyncHandler(async (req, res) => {
    const registration = await getRegistrationByStatusToken(req.params.secureToken);
    if (!registration) throw new AppError("Status link not found or invalid.", 404);
    const view = await buildStatusView(registration);
    res.json(view);
  })
);

router.get(
  "/tickets/:id",
  asyncHandler(async (req, res) => {
    const ticket = await Tables.tickets.findOne((t) => t.ticketId === req.params.id);
    if (!ticket) throw new AppError("Ticket not found.", 404);
    const view = await buildPublicTicketView(ticket);
    const qrDataUrl = ticket.status === "CANCELLED" ? null : await renderTicketQrDataUrl(ticket);
    res.json({ ...view, qrDataUrl });
  })
);

export default router;
