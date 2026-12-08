import { describe, expect, test } from "vitest";
import request from "supertest";

import app from "../app.js";

import {
  authenticatedCookie,
  adminUser,
  customerUser
} from "./helpers/auth.js";

import { createTestBooking } from "./helpers/bookings.js";


describe("Booking read API tests", () => {

  test("rejects requests without authentication", async () => {
    const response = await request(app)
      .get("/api/bookings");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
      "Authentication required"
    );
  });


  test("administrator can retrieve all bookings", async () => {
    await createTestBooking({
      id: "ADMIN-BOOKING-1",
      email: "first@test.com"
    });

    await createTestBooking({
      id: "ADMIN-BOOKING-2",
      email: "second@test.com"
    });

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(2);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "ADMIN-BOOKING-1"
        }),
        expect.objectContaining({
          id: "ADMIN-BOOKING-2"
        })
      ])
    );
  });


  test("standard user only receives their own bookings", async () => {
    await createTestBooking({
      id: "OWN-BOOKING",
      email: customerUser.email
    });

    await createTestBooking({
      id: "OTHER-BOOKING",
      email: "another@test.com"
    });

    const cookie = await authenticatedCookie(customerUser);

    const response = await request(app)
      .get("/api/bookings")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].id).toBe("OWN-BOOKING");
  });


  test("administrator can retrieve one booking", async () => {
    await createTestBooking({
      id: "SINGLE-BOOKING"
    });

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings/SINGLE-BOOKING")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    expect(response.body.id).toBe("SINGLE-BOOKING");

    expect(response.body.ticketClass).toBe("standard");
  });


  test("standard user cannot retrieve another user's booking", async () => {
    await createTestBooking({
      id: "PRIVATE-BOOKING",
      email: "other@test.com"
    });

    const cookie = await authenticatedCookie(customerUser);

    const response = await request(app)
      .get("/api/bookings/PRIVATE-BOOKING")
      .set("Cookie", cookie);

    expect(response.status).toBe(404);
  });


  test("returns 404 for a nonexistent booking", async () => {
    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .get("/api/bookings/DOES-NOT-EXIST")
      .set("Cookie", cookie);

    expect(response.status).toBe(404);
  });

});