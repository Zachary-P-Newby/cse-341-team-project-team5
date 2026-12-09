import { describe, expect, test } from "vitest";
import request from "supertest";

import app from "../app.js";

import Booking from "../src/models/schemas/bookings.js";

import {
  authenticatedCookie,
  adminUser,
  customerUser
} from "./helpers/auth.js";

import { createTestBooking } from "./helpers/bookings.js";


describe("Booking write API tests", () => {

  test("administrator can create a booking", async () => {
    const cookie = await authenticatedCookie(adminUser);

    const bookingData = {
      scheduleId: 1,
      tripId: "alpine-panorama",
      ticketClass: "standard",
      selectedDay: "monday",
      passengers: [
        {
          firstName: "John",
          lastName: "Tester",
          email: "john@test.com",
          phone: "08012345678"
        }
      ]
    };

    const response = await request(app)
      .post("/api/bookings")
      .set("Cookie", cookie)
      .send(bookingData);

    expect(response.status).toBe(201);

    expect(response.body.id).toBeDefined();

    expect(response.body.ticketClass).toBe("standard");

    const savedBooking = await Booking.findOne({
      id: response.body.id
    });

    expect(savedBooking).not.toBeNull();

    expect(savedBooking.tripId).toBe("alpine-panorama");
  }, 30000);


  test("rejects booking creation without authentication", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .send({
        scheduleId: 1,
        tripId: "alpine-panorama",
        ticketClass: "standard",
        passengers: [
          {
            email: "customer@test.com"
          }
        ]
      });

    expect(response.status).toBe(401);
  });


  test("rejects booking creation with invalid trip data", async () => {
    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .post("/api/bookings")
      .set("Cookie", cookie)
      .send({
        scheduleId: 999,
        tripId: "invalid-trip",
        ticketClass: "standard",
        passengers: [
          {
            email: "customer@test.com"
          }
        ]
      });

    expect(response.status).toBe(400);
  });


  test("administrator can update a booking", async () => {
    await createTestBooking({
      id: "UPDATE-BOOKING"
    });

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .put("/api/bookings/UPDATE-BOOKING")
      .set("Cookie", cookie)
      .send({
        passengers: [
          {
            firstName: "Updated",
            lastName: "Passenger",
            email: "customer@test.com",
            phone: "08099999999"
          }
        ]
      });

    expect(response.status).toBe(200);

    expect(response.body.passengers[0].firstName).toBe("Updated");

    const savedBooking = await Booking.findOne({
      id: "UPDATE-BOOKING"
    });

    expect(savedBooking.passengers[0].firstName).toBe("Updated");
  }, 30000);


  test("standard user cannot update another user's booking", async () => {
    await createTestBooking({
      id: "OTHER-USER-UPDATE",
      email: "another@test.com"
    });

    const cookie = await authenticatedCookie(customerUser);

    const response = await request(app)
      .put("/api/bookings/OTHER-USER-UPDATE")
      .set("Cookie", cookie)
      .send({
        passengers: [
          {
            firstName: "Unauthorized",
            lastName: "Change",
            email: "another@test.com",
            phone: "08011111111"
          }
        ]
      });

    expect(response.status).toBe(404);

    const savedBooking = await Booking.findOne({
      id: "OTHER-USER-UPDATE"
    });

    expect(savedBooking.passengers[0].firstName).toBe("Test");
  });


  test("administrator can delete a booking", async () => {
    await createTestBooking({
      id: "DELETE-BOOKING"
    });

    const cookie = await authenticatedCookie(adminUser);

    const response = await request(app)
      .delete("/api/bookings/DELETE-BOOKING")
      .set("Cookie", cookie);

    expect(response.status).toBe(204);

    const deletedBooking = await Booking.findOne({
      id: "DELETE-BOOKING"
    });

    expect(deletedBooking).toBeNull();
  });


  test("standard user cannot delete another user's booking", async () => {
    await createTestBooking({
      id: "PRIVATE-DELETE",
      email: "another@test.com"
    });

    const cookie = await authenticatedCookie(customerUser);

    const response = await request(app)
      .delete("/api/bookings/PRIVATE-DELETE")
      .set("Cookie", cookie);

    expect(response.status).toBe(404);

    const savedBooking = await Booking.findOne({
      id: "PRIVATE-DELETE"
    });

    expect(savedBooking).not.toBeNull();
  });

});