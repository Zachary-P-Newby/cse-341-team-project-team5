import { describe, expect, test } from "vitest";
import request from "supertest";

import app from "../app.js";

import {
  authenticatedCookie,
  adminUser
} from "./helpers/auth.js";

import { createTestBooking } from "./helpers/bookings.js";


describe("Booking pagination and filtering tests", () => {

  test("returns the first page of bookings", async () => {
    for (let i = 1; i <= 12; i++) {
      await createTestBooking({
        id: `PAGE-BOOKING-${i}`,
        email: "customer@test.com",
        createdAt: `2026-01-${String(i).padStart(2, "0")}T10:00:00.000Z`
      });
    }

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

    expect(response.body.pagination.hasPreviousPage).toBe(false);
  });


  test("returns the second page of bookings", async () => {
    for (let i = 1; i <= 12; i++) {
      await createTestBooking({
        id: `SECOND-PAGE-${i}`,
        email: "customer@test.com",
        createdAt: `2026-02-${String(i).padStart(2, "0")}T10:00:00.000Z`
      });
    }

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings?page=2&limit=10")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(2);

    expect(response.body.pagination.page).toBe(2);

    expect(response.body.pagination.totalItems).toBe(12);

    expect(response.body.pagination.hasNextPage).toBe(false);

    expect(response.body.pagination.hasPreviousPage).toBe(true);
  });


  test("filters bookings by ticket class", async () => {
    await createTestBooking({
      id: "STANDARD-BOOKING",
      ticketClass: "standard"
    });

    await createTestBooking({
      id: "PREMIUM-BOOKING",
      ticketClass: "premium"
    });

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings?ticketClass=premium")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].id).toBe("PREMIUM-BOOKING");

    expect(response.body.query.ticketClass).toBe("premium");
  });


  test("filters bookings by date range", async () => {
    await createTestBooking({
      id: "JANUARY-BOOKING",
      createdAt: "2026-01-10T10:00:00.000Z"
    });

    await createTestBooking({
      id: "FEBRUARY-BOOKING",
      createdAt: "2026-02-10T10:00:00.000Z"
    });

    await createTestBooking({
      id: "MARCH-BOOKING",
      createdAt: "2026-03-10T10:00:00.000Z"
    });

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get(
        "/api/bookings?startDate=2026-02-01&endDate=2026-02-28"
      )
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].id).toBe("FEBRUARY-BOOKING");

    expect(response.body.query.startDate).toBe("2026-02-01");

    expect(response.body.query.endDate).toBe("2026-02-28");
  });


  test("returns empty results when no bookings match", async () => {
    await createTestBooking({
      id: "EXISTING-BOOKING",
      ticketClass: "standard"
    });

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

});