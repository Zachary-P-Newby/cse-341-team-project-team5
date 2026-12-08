
import {
  getAllBookings as findAllBookings,
  getBookingsByEmail as findBookingsByEmail,
  getBookingById,
  createBooking,
  updateBookingById as findAndUpdateBooking,
  deleteBookingById as removeBookingById,
  getPaginatedBookings,
} from "../models/bookings.js";

import { getDb } from "../db/connect.js";
import { generateBookingCode } from "../includes/helpers.js";

const getAllBookings = async (req, res) => {
  try {
    let bookings;

    if (req.user?.role === "admin") {
      bookings = await findAllBookings();
    } else {
      bookings = req.user?.email
        ? await findBookingsByEmail(req.user.email)
        : [];
    }

    return res.status(200).json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);

    return res.status(500).json({
      message: "Unable to fetch bookings.",
    });
  }
};

const showAllBookings = async (req, res) => {
  const filters = {
    page: req.query.page || "1",
    limit: req.query.limit || "10",
    ticketClass: req.query.ticketClass || "",
    startDate: req.query.startDate || "",
    endDate: req.query.endDate || "",
  };

  return res.render("bookings", {
    title: "Bookings Administration",
    filters,
  });
};

const updateBooking = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        message: "Booking update data is required.",
      });
    }

    const isAdmin = req.user?.role === "admin";
    const email = isAdmin ? undefined : req.user?.email;

    if (!isAdmin && !email) {
      return res.status(403).json({
        message: "Booking ownership could not be verified.",
      });
    }

    const updatedBooking = await findAndUpdateBooking(
      req.params.bookingId,
      req.body,
      email
    );

    if (!updatedBooking) {
      return res.status(404).json({
        message: "Booking not found or not accessible to this user.",
      });
    }

    return res.status(200).json(updatedBooking);
  } catch (error) {
    console.error("Error updating booking:", error);

    return res.status(500).json({
      message: "Unable to update booking.",
    });
  }
};

const deleteBooking = async (req, res) => {
  try {
    const isAdmin = req.user?.role === "admin";
    const email = isAdmin ? undefined : req.user?.email;

    if (!isAdmin && !email) {
      return res.status(403).json({
        message: "Booking ownership could not be verified.",
      });
    }

    const deletedBooking = await removeBookingById(
      req.params.bookingId,
      email
    );

    if (!deletedBooking) {
      return res.status(404).json({
        message: "Booking not found or not accessible to this user.",
      });
    }

    return res.status(204).end();
  } catch (error) {
    console.error("Error deleting booking:", error);

    return res.status(500).json({
      message: "Unable to delete booking.",
    });
  }
};

const processBookingRequest = async (req, res) => {
  try {
    let passengers = req.body.passengers || [];

    if (!Array.isArray(passengers)) {
      passengers = Object.values(passengers);
    }

    const booking = {
      id: generateBookingCode(),
      createdAt: new Date(),
      scheduleId: req.body.scheduleId,
      tripId: req.body.tripId,
      ticketClass: req.body.ticketClass,
      selectedDay: req.body.selectedDay,
      passengers,
    };

    const createdBooking = await createBooking(booking);

    return res.redirect(
      `/trips/confirmation/${createdBooking.id}`
    );
  } catch (error) {
    console.error("Error processing booking:", error);

    return res.status(500).send(
      "Unable to process booking request."
    );
  }
};

const bookingPage = async (req, res) => {
  try {
    const { scheduleId } = req.params;

    const db = getDb();

    const schedule = await db.collection("schedules").findOne({
      id: Number(scheduleId),
    });

    if (!schedule) {
      return res.status(404).send("Schedule not found.");
    }

    const trip = await db.collection("trips").findOne({
      id: schedule.tripId,
    });

    if (!trip) {
      return res.status(404).send("Trip not found.");
    }

    const ticketClasses = await db
      .collection("ticketClasses")
      .find({})
      .toArray();

    const ticketOptions = ticketClasses.map((ticketClass) => ({
      class: ticketClass.class,
      name: ticketClass.name,
      price: trip.distance * ticketClass.pricePerKm,
      amenities: ticketClass.amenities,
      description: ticketClass.description,
    }));

    return res.render("trips/book", {
      title: "Book Trip",
      schedule,
      ticketOptions,
      tripDistance: trip.distance,
    });
  } catch (error) {
    console.error("Error loading booking page:", error);

    return res.status(500).send("Unable to load booking page.");
  }
};

export async function getPaginatedBookingsController(req, res) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    const sort = req.query.sort || "createdAt";
    const order = req.query.order || "desc";

    const ticketClass =
      typeof req.query.ticketClass === "string"
        ? req.query.ticketClass.trim()
        : "";

    const startDate =
      typeof req.query.startDate === "string"
        ? req.query.startDate
        : "";

    const endDate =
      typeof req.query.endDate === "string"
        ? req.query.endDate
        : "";

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        message: "Page must be a positive integer.",
      });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({
        message: "Limit must be between 1 and 100.",
      });
    }

    if (!["createdAt", "id"].includes(sort)) {
      return res.status(400).json({
        message: "Invalid sort field.",
      });
    }

    if (!["asc", "desc"].includes(order)) {
      return res.status(400).json({
        message: "Order must be asc or desc.",
      });
    }

    const isValidDate = (date) => {
      if (!date) {
        return true;
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
      }

      const parsed = new Date(`${date}T00:00:00.000Z`);

      return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
      );
    };

    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return res.status(400).json({
        message: "Dates must be valid dates in YYYY-MM-DD format.",
      });
    }

    if (startDate && endDate && startDate > endDate) {
      return res.status(400).json({
        message: "Start date cannot be after end date.",
      });
    }

    const isAdmin = req.user?.role === "admin";
    const email = isAdmin ? "" : req.user?.email;

    if (!isAdmin && !email) {
      return res.status(403).json({
        message: "Booking ownership could not be verified.",
      });
    }

    const result = await getPaginatedBookings({
      page,
      limit,
      sort,
      order,
      filters: {
        email,
        ticketClass,
        startDate,
        endDate,
      },
    });

    return res.status(200).json({
      data: result.data,
      query: {
        ticketClass,
        startDate,
        endDate,
        sort,
        order,
      },
      pagination: {
        page,
        limit,
        totalItems: result.totalItems,
        totalPages: result.totalPages,
        hasNextPage: page < result.totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error retrieving filtered bookings:", error);

    return res.status(500).json({
      message: "Unable to retrieve bookings.",
    });
  }
}

export function bookingsAdminPage(req, res) {
  const filters = {
    page: req.query.page || "1",
    limit: req.query.limit || "10",
    ticketClass: req.query.ticketClass || "",
    startDate: req.query.startDate || "",
    endDate: req.query.endDate || "",
  };

  return res.render("bookings", {
    title: "Bookings Administration",
    filters,
  });
}

export async function getBookingByIdController(req, res) {
  try {
    const booking = await getBookingById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found."
      });
    }

    const isAdmin = req.user?.role === "admin";
    const email = req.user?.email;

    const ownsBooking = booking.passengers?.some(
      passenger => passenger.email === email
    );

    if (!isAdmin && !ownsBooking) {
      return res.status(404).json({
        message: "Booking not found or not accessible to this user."
      });
    }

    return res.status(200).json(booking);

  } catch (error) {
    console.error("Error retrieving booking:", error);

    return res.status(500).json({
      message: "Unable to retrieve booking."
    });
  }
}


export async function createBookingController(req, res) {
  try {
    const {
      scheduleId,
      tripId,
      ticketClass,
      selectedDay,
      passengers
    } = req.body;

    if (
      !scheduleId ||
      !tripId ||
      !ticketClass ||
      !Array.isArray(passengers) ||
      passengers.length === 0
    ) {
      return res.status(400).json({
        message: "Valid booking information is required."
      });
    }

    const db = getDb();

    const schedule = await db.collection("schedules").findOne({
      id: Number(scheduleId),
      tripId
    });

    const trip = await db.collection("trips").findOne({
      id: tripId
    });

    const validTicketClass = await db.collection("ticketClasses").findOne({
      class: ticketClass
    });

    if (!schedule || !trip || !validTicketClass) {
      return res.status(400).json({
        message: "Invalid trip, schedule or ticket class."
      });
    }

    const isAdmin = req.user?.role === "admin";
    const email = req.user?.email;

    if (!isAdmin && !email) {
      return res.status(403).json({
        message: "Booking ownership could not be verified."
      });
    }

    if (!isAdmin && !passengers.some(
      passenger => passenger.email === email
    )) {
      return res.status(403).json({
        message: "You can only create bookings for yourself."
      });
    }

    const booking = await createBooking({
      id: generateBookingCode(),
      createdAt: new Date(),
      scheduleId: String(scheduleId),
      tripId,
      ticketClass,
      selectedDay,
      passengers
    });

    return res.status(201).json(booking);

  } catch (error) {
    console.error("Error creating booking:", error);

    return res.status(500).json({
      message: "Unable to create booking."
    });
  }
}



export {
  getAllBookings,
  processBookingRequest,
  bookingPage,
  showAllBookings,
  updateBooking,
  deleteBooking,
};