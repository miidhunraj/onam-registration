import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  collegeId: z.string().trim().min(1).max(50),
  department: z.string().trim().min(1).max(100),
  year: z.string().trim().min(1).max(20),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/, "Enter a valid phone number."),
  email: z.string().trim().email(),
});

export const submitPaymentSchema = z.object({
  registrationNumber: z.string().trim().min(4).max(40),
  paymentReference: z.string().trim().min(3).max(100),
  amountPaid: z.number().positive().max(100000),
  paymentDate: z.string().trim().min(4).max(40),
  proofReference: z.string().trim().max(300).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

export const approvePaymentParamsSchema = z.object({
  id: z.string().min(1),
});

export const rejectPaymentSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export const scannerValidateSchema = z.object({
  credential: z.string().trim().min(10).max(200),
  scannerId: z.string().trim().min(1),
  gateName: z.string().trim().min(1).max(100),
});

export const createAdminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  role: z.enum(["ADMIN", "SUPER_ADMIN"]),
  password: z.string().min(1).max(200).optional(),
});

export const updateAdminSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().optional(),
  active: z.boolean().optional(),
});

export const createScannerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  gateName: z.string().trim().min(1).max(100),
  deviceIdentifier: z.string().trim().min(1).max(100),
  assignedAdminId: z.string().trim().optional(),
});

export const updateScannerSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  gateName: z.string().trim().min(1).max(100).optional(),
  deviceIdentifier: z.string().trim().min(1).max(100).optional(),
  active: z.boolean().optional(),
  assignedAdminId: z.string().trim().optional(),
});

export const updateEventSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(5000).optional(),
  tagline: z.string().trim().max(200).optional(),
  venue: z.string().trim().max(200).optional(),
  eventDate: z.string().trim().max(40).optional(),
  startTime: z.string().trim().max(20).optional(),
  endTime: z.string().trim().max(20).optional(),
  collegeName: z.string().trim().max(150).optional(),
  contactEmail: z.string().trim().email().optional(),
  contactPhone: z.string().trim().max(20).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED"]).optional(),
});

export const updateTicketPriceSchema = z.object({
  ticketPricePaise: z.number().int().positive(),
});

export const updateMaxTicketsSchema = z.object({
  maxTickets: z.number().int().positive(),
});

export const setRegistrationOpenSchema = z.object({
  open: z.boolean(),
});

export const settingsPatchSchema = z.record(z.string().max(10000));

export const scheduleItemSchema = z.object({
  time: z.string().trim().max(40),
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(1000),
  sortOrder: z.number().int().nonnegative().default(0),
});

export const ruleItemSchema = z.object({
  title: z.string().trim().min(1).max(150),
  content: z.string().trim().max(2000),
  sortOrder: z.number().int().nonnegative().default(0),
});

export const faqItemSchema = z.object({
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().max(2000),
  sortOrder: z.number().int().nonnegative().default(0),
});

export const highlightItemSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(1000),
  sortOrder: z.number().int().nonnegative().default(0),
});

export const reorderSchema = z.object({
  orderedIds: z.array(z.string()).min(1),
});

export const emergencyCheckInSchema = z.object({
  ticketId: z.string().min(1),
  gateName: z.string().trim().min(1).max(100),
  reason: z.string().trim().min(5).max(300),
  confirm: z.literal(true),
});

export const cancelTicketSchema = z.object({
  reason: z.string().trim().min(3).max(300).optional(),
});