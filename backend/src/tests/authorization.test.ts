import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { Tables } from "../repositories/tables";
import { generateId } from "../utils/crypto";
import { hashPassword } from "../auth/authService";
import { EventRecord } from "../types/domain";

const app = createApp();

async function seedEvent(): Promise<EventRecord> {
  const now = new Date().toISOString();
  const event: EventRecord = {
    eventId: generateId("evt"),
    name: "Auth Test Event",
    description: "d",
    tagline: "t",
    venue: "v",
    eventDate: "2026-09-15",
    startTime: "10:00",
    endTime: "18:00",
    ticketPricePaise: 25000,
    currency: "INR",
    maxTickets: 600,
    registrationOpen: true,
    status: "PUBLISHED",
    collegeName: "College",
    logoUrl: "",
    contactEmail: "a@b.com",
    contactPhone: "123",
    ticketPrefix: "TST",
    createdAt: now,
    updatedAt: now,
  };
  await Tables.events.insert(event);
  return event;
}

async function seedAdmin(role: "ADMIN" | "SUPER_ADMIN", email: string) {
  const now = new Date().toISOString();
  await Tables.admins.insert({
    adminId: generateId("adm"),
    name: `${role} test`,
    email,
    passwordHash: await hashPassword("Password123!"),
    role,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
}

async function loginCookie(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: "Password123!" });
  const cookie = res.headers["set-cookie"];
  if (!cookie) throw new Error(`Login failed for ${email}: ${JSON.stringify(res.body)}`);
  return Array.isArray(cookie) ? cookie[0] : cookie;
}

describe("role-based authorization", () => {
  let adminCookie: string;
  let superAdminCookie: string;

  beforeAll(async () => {
    await seedEvent();
    await seedAdmin("ADMIN", "route-admin@test.com");
    await seedAdmin("SUPER_ADMIN", "route-superadmin@test.com");
    adminCookie = await loginCookie("route-admin@test.com");
    superAdminCookie = await loginCookie("route-superadmin@test.com");
  });

  it("rejects unauthenticated access to admin endpoints", async () => {
    const res = await request(app).get("/api/admin/dashboard");
    expect(res.status).toBe(401);
  });

  it("rejects unauthenticated access to super-admin endpoints", async () => {
    const res = await request(app).get("/api/super-admin/dashboard");
    expect(res.status).toBe(401);
  });

  it("allows ADMIN to access operational endpoints", async () => {
    const res = await request(app).get("/api/admin/dashboard").set("Cookie", adminCookie);
    expect(res.status).toBe(200);
  });

  it("allows SUPER_ADMIN to access operational endpoints too", async () => {
    const res = await request(app).get("/api/admin/dashboard").set("Cookie", superAdminCookie);
    expect(res.status).toBe(200);
  });

  it("forbids ADMIN from changing ticket price", async () => {
    const res = await request(app)
      .patch("/api/super-admin/event/price")
      .set("Cookie", adminCookie)
      .send({ ticketPricePaise: 30000 });
    expect(res.status).toBe(403);
  });

  it("allows SUPER_ADMIN to change ticket price", async () => {
    const res = await request(app)
      .patch("/api/super-admin/event/price")
      .set("Cookie", superAdminCookie)
      .send({ ticketPricePaise: 30000 });
    expect(res.status).toBe(200);
    expect(res.body.event.ticketPricePaise).toBe(30000);
  });

  it("forbids ADMIN from managing admin accounts", async () => {
    const res = await request(app).get("/api/super-admin/admins").set("Cookie", adminCookie);
    expect(res.status).toBe(403);
  });

  it("forbids ADMIN from managing scanners", async () => {
    const res = await request(app)
      .post("/api/super-admin/scanners")
      .set("Cookie", adminCookie)
      .send({ name: "S", gateName: "G", deviceIdentifier: "d1" });
    expect(res.status).toBe(403);
  });

  it("forbids ADMIN from editing website content", async () => {
    const res = await request(app)
      .patch("/api/super-admin/website")
      .set("Cookie", adminCookie)
      .send({ "website.hero.heading": "Hacked" });
    expect(res.status).toBe(403);
  });

  it("a modified/forged role claim in the request body has no effect", async () => {
    // Attempt to smuggle a role via the body - the server must ignore it
    // entirely since role comes only from the authenticated session.
    const res = await request(app)
      .patch("/api/super-admin/event/price")
      .set("Cookie", adminCookie)
      .send({ ticketPricePaise: 1, role: "SUPER_ADMIN" });
    expect(res.status).toBe(403);
  });
});
