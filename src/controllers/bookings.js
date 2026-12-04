import {
    getAllBookings as findAllBookings,
    createBooking
} from "../models/bookings.js";

import { getDb } from '../db/connect.js'; 

import { generateBookingCode } from '../includes/helpers.js';
import { getPaginatedBookings } from "../models/bookings.js";


const getAllBookings = async (req, res) => {

    try {
        const Allbookings = await findAllBookings();
        return res.status(200).json(Allbookings);
    } catch (error) {
        console.log("Error fetching bookings:", error);

        return res.status(500).json(
            { message: "Unable to fetch bookings" }
        );
    }
};



const processBookingRequest = async (req, res) => {
  try {
    let passengers = req.body.passengers || [];

    // Normalize passengers in case the form submits an object.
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
    const { scheduleId } = req.params;

    const db = getDb();
    const schedule = await db.collection('schedules').findOne({ id: Number(scheduleId) });
    const trip = await db.collection('trips').findOne({ id: schedule.tripId });
    const ticketClasses = await db.collection('ticketClasses').find({}).toArray();
    const ticketOptions = ticketClasses.map((ticketClass) => ({
        class: ticketClass.class,
        name: ticketClass.name,
        price: trip.distance * ticketClass.pricePerKm,
        amenities: ticketClass.amenities,
        description: ticketClass.description
    }));
    const tripDistance = trip.distance

    res.render('trips/book', {
        title: 'Book Trip',
        schedule,
        ticketOptions,
        tripDistance
    });
};


export async function getPaginatedBookingsController(req, res) {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    const sort = req.query.sort || "createdAt";
    const order = req.query.order || "desc";

    const ticketClass = req.query.ticketClass?.trim() || "";
    const startDate = req.query.startDate || "";
    const endDate = req.query.endDate || "";

    // Validate pagination.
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

    // Validate sorting.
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

    // Validate date format.
    const isValidDate = (date) => {
      if (!date) return true;

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
      }

      const parsed = new Date(`${date}T00:00:00.000Z`);

      return !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date;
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

    const result = await getPaginatedBookings({
      page,
      limit,
      sort,
      order,
      filters: {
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
  return res.render("bookings", {
    title: "Bookings Administration",
    filters: {
      page: req.query.page || "1",
      limit: req.query.limit || "10",
      ticketClass: req.query.ticketClass || "",
      startDate: req.query.startDate || "",
      endDate: req.query.endDate || "",
    },
  });
}



export {
    getAllBookings,
    processBookingRequest,
    bookingPage
}


