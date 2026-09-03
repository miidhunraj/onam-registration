import { Tables } from "../repositories/tables";
import { generateId } from "./crypto";
import { hashPassword } from "../auth/authService";
import { EventRecord } from "../types/domain";
import { SETTINGS_KEYS } from "../types/domain";

async function seed() {
  const now = new Date().toISOString();

  const existingEvents = await Tables.events.list();
  let eventId = existingEvents[0]?.eventId;
  if (!eventId) {
    const event: EventRecord = {
      eventId: generateId("evt"),
      name: "ONAM 2026",
      description:
        "Join us for a vibrant celebration of Kerala's harvest festival — traditional games, a grand feast (Onam Sadya), music, and dance.",
      tagline: "A Grand Onam Celebration",
      venue: "College Main Auditorium & Grounds",
      eventDate: "2026-09-15",
      startTime: "10:00",
      endTime: "18:00",
      ticketPricePaise: 25000,
      currency: "INR",
      maxTickets: 600,
      registrationOpen: true,
      status: "PUBLISHED",
      collegeName: "Your College Name",
      logoUrl: "",
      contactEmail: "onam2026@college.edu",
      contactPhone: "+91 90000 00000",
      ticketPrefix: "ONAM26",
      createdAt: now,
      updatedAt: now,
    };
    await Tables.events.insert(event);
    eventId = event.eventId;
    console.log("Created event:", event.name);
  } else {
    console.log("Event already exists, skipping.");
  }

  const existingAdmins = await Tables.admins.list();
  if (!existingAdmins.find((a) => a.role === "SUPER_ADMIN")) {
    await Tables.admins.insert({
      adminId: generateId("adm"),
      name: "Super Admin (DEV)",
      email: "superadmin@onam.dev",
      passwordHash: await hashPassword("ChangeMe123!"),
      role: "SUPER_ADMIN",
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    console.log("Created SUPER_ADMIN: superadmin@onam.dev / ChangeMe123! (DEVELOPMENT ONLY)");
  }
  if (!existingAdmins.find((a) => a.email === "admin@onam.dev")) {
    await Tables.admins.insert({
      adminId: generateId("adm"),
      name: "Event Admin (DEV)",
      email: "admin@onam.dev",
      passwordHash: await hashPassword("ChangeMe123!"),
      role: "ADMIN",
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    console.log("Created ADMIN: admin@onam.dev / ChangeMe123! (DEVELOPMENT ONLY)");
  }

  const existingScanners = await Tables.scanners.list();
  if (existingScanners.length === 0) {
    await Tables.scanners.insert({
      scannerId: generateId("scn"),
      name: "Scanner 1",
      gateName: "Main Gate",
      deviceIdentifier: "dev-device-1",
      active: true,
      assignedAdminId: "",
      lastSeenAt: "",
      createdAt: now,
      updatedAt: now,
    });
    console.log("Created default scanner: Scanner 1 / Main Gate");
  }

  const existingSettings = await Tables.settings.list();
  if (existingSettings.length === 0) {
    const defaults: Record<string, string> = {
      [SETTINGS_KEYS.UPI_ID]: "organizer@upi",
      [SETTINGS_KEYS.PAYMENT_QR_URL]: "",
      [SETTINGS_KEYS.PAYMENT_INSTRUCTIONS]:
        "Pay the exact amount via UPI to the ID above, then submit your UTR/reference number here.",
      [SETTINGS_KEYS.PAYMENT_DEADLINE]: "2026-09-10",
      [SETTINGS_KEYS.PAYMENT_NOTES]: "Payments are verified manually within 24-48 hours.",
      [SETTINGS_KEYS.HERO_HEADING]: "ONAM 2026",
      [SETTINGS_KEYS.HERO_SUBHEADING]: "A Grand Onam Celebration",
      [SETTINGS_KEYS.HERO_DESCRIPTION]: "Games, Sadya, music and dance — one unforgettable day.",
      [SETTINGS_KEYS.ABOUT_SECTION]:
        "Onam is Kerala's harvest festival. Join us for a full day of cultural events, games, and a traditional feast.",
      [SETTINGS_KEYS.FOOTER_TEXT]: "© 2026 Your College Name. All rights reserved.",
      [SETTINGS_KEYS.SOCIAL_LINKS]: JSON.stringify({ instagram: "", facebook: "" }),
      [SETTINGS_KEYS.ANNOUNCEMENTS]: "",
    };
    for (const [key, value] of Object.entries(defaults)) {
      await Tables.settings.insert({ key, value, updatedBy: "seed", updatedAt: now });
    }
    console.log("Seeded default settings.");
  }

  const existingSchedule = await Tables.schedule.list();
  if (existingSchedule.length === 0 && eventId) {
    const items = [
      { time: "10:00 AM", title: "Inauguration", description: "Traditional lighting of the lamp." },
      { time: "11:00 AM", title: "Pookalam Competition", description: "Flower rangoli competition." },
      { time: "1:00 PM", title: "Onam Sadya", description: "Traditional feast served on banana leaf." },
      { time: "3:00 PM", title: "Cultural Programs", description: "Dance and music performances." },
      { time: "5:00 PM", title: "Tug of War & Games", description: "Traditional Onam games." },
    ];
    for (let i = 0; i < items.length; i++) {
      await Tables.schedule.insert({
        scheduleId: generateId("sch"),
        eventId,
        ...items[i],
        sortOrder: i,
      });
    }
    console.log("Seeded demo schedule.");
  }

  const existingRules = await Tables.rules.list();
  if (existingRules.length === 0 && eventId) {
    const items = [
      { title: "Entry Pass Required", content: "Carry your digital entry pass (QR code) for scanning at the gate." },
      { title: "One Entry Per Ticket", content: "Each QR code grants entry exactly once." },
      { title: "College ID", content: "Please carry your college ID card for verification." },
    ];
    for (let i = 0; i < items.length; i++) {
      await Tables.rules.insert({ ruleId: generateId("rul"), eventId, ...items[i], sortOrder: i });
    }
    console.log("Seeded demo rules.");
  }

  const existingFaq = await Tables.faq.list();
  if (existingFaq.length === 0 && eventId) {
    const items = [
      { question: "How do I pay?", answer: "Register first, then pay via UPI using the instructions shown, and submit your reference number." },
      { question: "When will my ticket be ready?", answer: "After an admin manually verifies your payment, usually within 24-48 hours." },
      { question: "Can I get a refund?", answer: "Contact the organizers directly using the contact details on the event page." },
    ];
    for (let i = 0; i < items.length; i++) {
      await Tables.faq.insert({ faqId: generateId("faq"), eventId, ...items[i], sortOrder: i });
    }
    console.log("Seeded demo FAQ.");
  }

  console.log("\nSeed complete.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
