
import Booking from "./schemas/bookings.js";

export async function createBooking(book) {
  return Booking.create(book);
}

export async function getAllBookings() {
  return Booking.find({}).lean();
}

export async function getBookingById(bookingId) {
  return Booking.findOne({ id: bookingId }).lean();
}

export async function getPaginatedBookings({
  page = 1,
  limit = 10,
  sort = "createdAt",
  order = "desc",
  filters = {},
}) {
  const skip = (page - 1) * limit;

  const allowedSortFields = ["createdAt", "id"];

  if (!allowedSortFields.includes(sort)) {
    throw new Error("Invalid sort field");
  }

  const sortDirection = order === "asc" ? 1 : -1;

  const query = {};

  // Filter by ticket class.
  if (filters.ticketClass) {
    query.ticketClass = filters.ticketClass;
  }

  // Filter by booking date range.
  if (filters.startDate || filters.endDate) {
    query.createdAt = {};

    if (filters.startDate) {
      const start = new Date(`${filters.startDate}T00:00:00.000Z`);
      query.createdAt.$gte = start;
    }

    if (filters.endDate) {
      const end = new Date(`${filters.endDate}T23:59:59.999Z`);
      query.createdAt.$lte = end;
    }
  }

  const [data, totalItems] = await Promise.all([
    Booking.find(query)
      .sort({ [sort]: sortDirection })
      .skip(skip)
      .limit(limit)
      .lean(),

    Booking.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    data,
    totalItems,
    totalPages,
  };
}
