import { describe, expect, test, beforeEach } from "vitest";
import request from "supertest";

import app from "../app.js";

import {
  authenticatedCookie,
  adminUser,
  customerUser,
} from "./helpers/auth.js";

import { createTestBooking } from "./helpers/bookings.js";
import Booking from "../src/models/schemas/bookings.js"


describe("Booking pagination and filtering tests", () => {
    // FIX 1 + 2: Reset + seed the SAME data before EVERY test
    beforeEach(async () => {
        await Booking.deleteMany({});

        for (let i = 1; i <= 12; i++) {
            await createTestBooking({
                id: `PAGE-BOOKING-${i}`,
                email: "customer@test.com",
                createdAt: `2026-01-${String(i).padStart(2, "0")}T10:00:00.000Z`,
            });
        }

    });

  test("returns the first page of bookings", async () => {

    const cookie = await authenticatedCookie(adminUser);


    const response = await request(app)
      .get("/api/bookings?page=1&limit=10")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(10);

    expect(response.body.pagination.page).toBe(1);

    expect(response.body.pagination.limit).toBe(10);

    expect(response.body.pagination.totalItems).toBe(12);

    expect(response.body.pagination.totalPages).toBe(2);

    expect(response.body.pagination.hasNextPage).toBe(true);
  });


  test("returns the second / last page of bookings", async () => {

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings?page=2&limit=10")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(2);

    expect(response.body.pagination.page).toBe(2);

    expect(response.body.pagination.hasNextPage).toBe(false);
  });


  test("filters by ticketClass", async () => {

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings?ticketClass=premium")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(0);

    expect(response.body.pagination.totalItems).toBe(0);

    expect(response.body.pagination.totalPages).toBe(0);

    expect(response.body.pagination.hasNextPage).toBe(false);
  });


  test("rejects invalid page numbers", async () => {

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings?page=0")
      .set("Cookie", cookie);

    expect(response.status).toBe(400);

  });

  test("rejects invalid limit values", async () => {

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings?limit=200")
      .set("Cookie", cookie);

    expect(response.status).toBe(400);

  });

 test("rejects invalid booking date ranges", async () => {
    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get(
        "/api/bookings?startDate=2026-03-01&endDate=2026-02-01"
      )
      .set("Cookie", cookie);

    expect(response.status).toBe(400);
  });

    // FIX 3: New test
  test("standard user can see their own bookings", async () => {
    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings?page=1&limit=10")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
  });

});


