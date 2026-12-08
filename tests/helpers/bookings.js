import Booking from "../../src/models/schemas/bookings.js";

export async function createTestBooking({
  id = "TEST-BOOKING-001",
  email = "customer@test.com",
  ticketClass = "standard",
  createdAt = "2026-01-10T10:00:00.000Z"
} = {}) {
  return Booking.create({
    id,
    createdAt: new Date(createdAt),
    scheduleId: "1",
    tripId: "alpine-panorama",
    ticketClass,
    selectedDay: "monday",
    passengers: [
      {
        firstName: "Test",
        lastName: "Passenger",
        email,
        phone: "08012345678"
      }
    ]
  });
}