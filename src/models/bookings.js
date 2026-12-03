import booking from "./schemas/bookings.js";

const createBooking = (book) => { 
    return booking.create(book);
}

const getAllBookings = () => {
    return booking.find().lean();
}

const getBookingsByEmail = (email) => {
    return booking.find({'passengers.email': email});
}

const getBookingById = (bookingId) => {
    
    return booking.findOne({id:bookingId}).lean();
}

const updateBookingById = (bookingId, updates, email) => {
   // Find the booking using its custom ID
    const filter = { id: bookingId };

    // Restrict regular users to bookings containing their email
    if (email) {
        filter['passengers.email'] = email;
    }

    // Update the booking and return the updated document
    return booking.findOneAndUpdate(
        filter,
        { $set: updates },
        {
            returnDocument: 'after',
            runValidators: true
        }
    ).lean();
};

const deleteBookingById = (bookingId, email) => {
    const filter = { id: bookingId };

    if (email) {
        filter['passengers.email'] = email;
    }

    return booking.findOneAndDelete(filter).lean();
};

export { 
    createBooking,
    getAllBookings,
    getBookingsByEmail,
    getBookingById,
    updateBookingById,
    deleteBookingById
 }