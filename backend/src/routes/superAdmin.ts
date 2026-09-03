import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthedRequest, attachAdmin, requireRole } from "../middleware/auth";
import { getCurrentEvent, updateEvent, updateTicketPrice, updateMaxTickets, setRegistrationOpen } from "../services/eventService";
import { getAllSettings, setManySettings } from "../services/settingsService";
import { listAdmins, createAdmin, setAdminActive, updateAdminProfile, resetAdminPassword } from "../services/adminManagementService";
import { listScanners, createScanner, updateScanner } from "../services/scannerService";
import { listAuditLogs } from "../services/auditService";
import { getDashboardStats } from "../services/reportService";
import { emergencyManualCheckIn } from "../services/checkInService";
import { scheduleContent, rulesContent, faqContent, highlightsContent } from "../services/contentService";
import {
  updateEventSchema,
  updateTicketPriceSchema,
  updateMaxTicketsSchema,
  setRegistrationOpenSchema,
  settingsPatchSchema,
  createAdminSchema,
  updateAdminSchema,
  createScannerSchema,
  updateScannerSchema,
  scheduleItemSchema,
  ruleItemSchema,
  faqItemSchema,
  highlightItemSchema,
  reorderSchema,
  emergencyCheckInSchema,
} from "../validators/schemas";

const router = Router();
router.use(attachAdmin, requireRole("SUPER_ADMIN"));

router.get(
  "/dashboard",
  asyncHandler(async (_req, res) => {
    const event = await getCurrentEvent();
    const stats = await getDashboardStats(event.eventId);
    res.json({ event, stats });
  })
);

// ---------- Event settings ----------
router.get(
  "/event",
  asyncHandler(async (_req, res) => {
    res.json({ event: await getCurrentEvent() });
  })
);

router.patch(
  "/event",
  asyncHandler(async (req: AuthedRequest, res) => {
    const patch = updateEventSchema.parse(req.body);
    const event = await updateEvent(patch, req.admin!);
    res.json({ event });
  })
);

router.patch(
  "/event/price",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { ticketPricePaise } = updateTicketPriceSchema.parse(req.body);
    const event = await updateTicketPrice(ticketPricePaise, req.admin!);
    res.json({ event });
  })
);

router.patch(
  "/event/max-tickets",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { maxTickets } = updateMaxTicketsSchema.parse(req.body);
    const event = await updateMaxTickets(maxTickets, req.admin!);
    res.json({ event });
  })
);

router.patch(
  "/event/registration-open",
  asyncHandler(async (req: AuthedRequest, res) => {
    const { open } = setRegistrationOpenSchema.parse(req.body);
    const event = await setRegistrationOpen(open, req.admin!);
    res.json({ event });
  })
);

// ---------- Settings (payment config + website content) ----------
router.get(
  "/settings",
  asyncHandler(async (_req, res) => {
    res.json({ settings: await getAllSettings() });
  })
);

router.patch(
  "/settings",
  asyncHandler(async (req: AuthedRequest, res) => {
    const patch = settingsPatchSchema.parse(req.body);
    await setManySettings(patch, req.admin!);
    res.json({ settings: await getAllSettings() });
  })
);

// alias: payment-settings and website endpoints both write into the same
// generic key/value SETTINGS table, namespaced by key prefix.
router.get(
  "/payment-settings",
  asyncHandler(async (_req, res) => {
    const all = await getAllSettings();
    const paymentKeys = Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith("payment.")));
    res.json({ settings: paymentKeys });
  })
);
router.patch(
  "/payment-settings",
  asyncHandler(async (req: AuthedRequest, res) => {
    const patch = settingsPatchSchema.parse(req.body);
    await setManySettings(patch, req.admin!);
    res.json({ ok: true });
  })
);

router.get(
  "/website",
  asyncHandler(async (_req, res) => {
    const all = await getAllSettings();
    const websiteKeys = Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith("website.")));
    res.json({ settings: websiteKeys });
  })
);
router.patch(
  "/website",
  asyncHandler(async (req: AuthedRequest, res) => {
    const patch = settingsPatchSchema.parse(req.body);
    await setManySettings(patch, req.admin!);
    res.json({ ok: true });
  })
);

// ---------- Schedule / Rules / FAQ / Highlights CMS ----------
function contentRoutes(basePath: string, content: any, itemSchema: any) {
  router.get(
    `${basePath}`,
    asyncHandler(async (_req, res) => {
      const event = await getCurrentEvent();
      res.json({ items: await content.list(event.eventId) });
    })
  );
  router.post(
    `${basePath}`,
    asyncHandler(async (req: AuthedRequest, res) => {
      const event = await getCurrentEvent();
      const data = itemSchema.parse(req.body);
      const item = await content.create({ ...data, eventId: event.eventId } as any, req.admin!);
      res.status(201).json({ item });
    })
  );
  router.patch(
    `${basePath}/:id`,
    asyncHandler(async (req: AuthedRequest, res) => {
      const data = itemSchema.partial().parse(req.body);
      const item = await content.patch(req.params.id, data as any, req.admin!);
      res.json({ item });
    })
  );
  router.delete(
    `${basePath}/:id`,
    asyncHandler(async (req: AuthedRequest, res) => {
      await content.remove(req.params.id, req.admin!);
      res.json({ ok: true });
    })
  );
  router.post(
    `${basePath}/reorder`,
    asyncHandler(async (req: AuthedRequest, res) => {
      const { orderedIds } = reorderSchema.parse(req.body);
      const items = await content.reorder(orderedIds, req.admin!);
      res.json({ items });
    })
  );
}

contentRoutes("/schedule", scheduleContent, scheduleItemSchema);
contentRoutes("/rules", rulesContent, ruleItemSchema);
contentRoutes("/faq", faqContent, faqItemSchema);
contentRoutes("/highlights", highlightsContent, highlightItemSchema);

// ---------- Admin account management ----------
router.get(
  "/admins",
  asyncHandler(async (_req, res) => {
    res.json({ admins: await listAdmins() });
  })
);
router.post(
  "/admins",
  asyncHandler(async (req: AuthedRequest, res) => {
    const input = createAdminSchema.parse(req.body);
    const result = await createAdmin(input, req.admin!);
    res.status(201).json(result);
  })
);
router.patch(
  "/admins/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const patch = updateAdminSchema.parse(req.body);
    if (typeof patch.active === "boolean") {
      const admin = await setAdminActive(req.params.id, patch.active, req.admin!);
      return res.json({ admin });
    }
    const admin = await updateAdminProfile(req.params.id, patch, req.admin!);
    res.json({ admin });
  })
);
router.post(
  "/admins/:id/reset-password",
  asyncHandler(async (req: AuthedRequest, res) => {
    const result = await resetAdminPassword(req.params.id, req.admin!);
    res.json(result);
  })
);

// ---------- Scanner management ----------
router.get(
  "/scanners",
  asyncHandler(async (_req, res) => {
    res.json({ scanners: await listScanners() });
  })
);
router.post(
  "/scanners",
  asyncHandler(async (req: AuthedRequest, res) => {
    const input = createScannerSchema.parse(req.body);
    const scanner = await createScanner(input, req.admin!);
    res.status(201).json({ scanner });
  })
);
router.patch(
  "/scanners/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const patch = updateScannerSchema.parse(req.body);
    const scanner = await updateScanner(req.params.id, patch, req.admin!);
    res.json({ scanner });
  })
);

// ---------- Audit logs ----------
router.get(
  "/audit-logs",
  asyncHandler(async (_req, res) => {
    res.json({ logs: await listAuditLogs() });
  })
);

// ---------- Emergency override ----------
router.post(
  "/emergency-actions",
  asyncHandler(async (req: AuthedRequest, res) => {
    const input = emergencyCheckInSchema.parse(req.body);
    const ticket = await emergencyManualCheckIn(input.ticketId, input.gateName, input.reason, req.admin!);
    res.json({ ticket });
  })
);

export default router;
