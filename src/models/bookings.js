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
    throw new Error("Invalid sort field.");
  }

  const sortDirection = order === "asc" ? 1 : -1;

  const query = {};

  // Restrict regular users to their own bookings.
  if (filters.email) {
    query["passengers.email"] = filters.email;
  }

  // Filter by ticket class.
  if (filters.ticketClass) {
    query.ticketClass = filters.ticketClass;
  }

  // Filter by booking creation date.
  if (filters.startDate || filters.endDate) {
    query.createdAt = {};

    if (filters.startDate) {
      query.createdAt.$gte = new Date(
        `${filters.startDate}T00:00:00.000Z`
      );
    }

    if (filters.endDate) {
      const endExclusive = new Date(
        `${filters.endDate}T00:00:00.000Z`
      );

      endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);

      query.createdAt.$lt = endExclusive;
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

const getBookingsByEmail = (email) => {
  return Booking.find({
    "passengers.email": email,
  }).lean();
};

const updateBookingById = (bookingId, updates, email) => {
  const filter = {
    id: bookingId,
  };

  // Restrict non-admin users to bookings containing their email.
  if (email) {
    filter["passengers.email"] = email;
  }

  return Booking.findOneAndUpdate(
    filter,
    {
      $set: updates,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).lean();
};

const deleteBookingById = (bookingId, email) => {
  const filter = {
    id: bookingId,
  };

  if (email) {
    filter["passengers.email"] = email;
  }

  return Booking.findOneAndDelete(filter).lean();
};

export {
  getBookingsByEmail,
  updateBookingById,
  deleteBookingById,
};
