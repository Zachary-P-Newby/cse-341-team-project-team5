import { getBookingById } from '../models/bookings.js';

export default async (req, res) => {
    const { bookingId } = req.params;

    const confirmation = await getBookingById(bookingId);

    res.render('trips/confirm', {
        title: 'Trip Confirmation',
        confirmation
    });
};